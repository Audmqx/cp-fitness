<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Services\DailyCleanup;
use App\Services\ProgramDefaults;
use App\Services\Retention;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Fin d'accompagnement, effacement promis dans la politique de confidentialité, et questionnaire de santé. */
class RetentionTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
        Storage::fake('photos');
        $this->travelTo('2027-01-10 10:00:00');
        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $this->client = $this->newClient();
    }

    private function newClient(?int $age = 30, bool $consent = true): Client
    {
        $client = $this->coach->clients()->create(['name' => 'Client Test', 'age' => $age, 'status' => 'active', 'weight_kg' => 70]);
        $client->program()->create(['data' => [
            ...ProgramDefaults::emptyData(),
            'sessions' => [['id' => 's1', 'label' => 'Séance A', 'blocks' => []]],
            'painPoints' => [['zone' => 'genou']],
        ]]);
        if ($consent) {
            $client->healthConsents()->create(['granted' => true, 'text_version' => HealthConsent::TEXT_VERSION]);
        }

        return $client;
    }

    private function asClient(string $method, string $path, array $data = [])
    {
        Sanctum::actingAs($this->client->fresh(), ['client']);

        return $this->json($method, '/api/client'.$path, $data);
    }

    private function asCoach(string $method, string $path = '', array $data = [])
    {
        Sanctum::actingAs($this->coach, ['coach']);

        return $this->json($method, "/api/coach/clients/{$this->client->id}{$path}", $data);
    }

    private function actingAsCoachTodo(): array
    {
        Sanctum::actingAs($this->coach, ['coach']);

        return $this->getJson('/api/coach/todo')->json();
    }

    private function end(string $date, bool $noFollowUp = false)
    {
        return $this->asCoach('PUT', '', ['coachingEndedOn' => $date, 'noFollowUp' => $noFollowUp]);
    }

    /** Une page publique demandée ce jour-là suffit à lancer le ménage. */
    private function visitOn(string $date): void
    {
        $this->travelTo("$date 12:00:00");
        $this->get('/up')->assertOk();
    }

    public function test_health_goes_after_three_months_and_the_account_after_a_year(): void
    {
        $this->client->messages()->create(['from_coach' => false, 'kind' => 'question', 'body' => 'genou']);
        $this->client->createToken('client', ['client']);
        $this->end('2027-01-10')->assertOk()->assertJson(['coachingEndedOn' => '2027-01-10', 'noFollowUp' => false]);

        $this->visitOn('2027-04-10');
        $this->assertSame('genou', $this->client->program()->first()->data['painPoints'][0]['zone']);

        $this->visitOn('2027-04-12');
        $client = $this->client->fresh();
        $program = $client->program;
        $this->assertSame([], $program->data['painPoints']);
        $this->assertNull($client->weight_kg);
        $this->assertSame(0, $client->messages()->count());
        $this->assertCount(1, $program->data['sessions']);

        // Le ménage repasse chaque jour : rien ne bouge s'il n'y a rien à effacer.
        $this->visitOn('2027-04-14');
        $this->assertSame($program->revision, $client->program()->first()->revision);
        $this->assertEquals($client->updated_at, $client->fresh()->updated_at);

        $this->visitOn('2028-01-10');
        $this->assertNotNull($client->fresh());
        $this->visitOn('2028-01-12');
        $this->assertNull($client->fresh());
        $this->assertDatabaseCount('client_programs', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_an_assessment_without_follow_up_goes_entirely_after_three_months(): void
    {
        $other = $this->newClient();
        $this->end('2027-01-08', true)->assertOk()->assertJson(['noFollowUp' => true]);
        $this->visitOn('2027-04-08');
        $this->assertNotNull($this->client->fresh());
        $this->visitOn('2027-04-10');
        $this->assertNull($this->client->fresh());
        $this->assertNotNull($other->fresh());
    }

    public function test_a_typing_mistake_never_erases_at_once_and_resuming_stops_everything(): void
    {
        $this->end('2026-01-10')->assertUnprocessable();
        $this->end('2029-01-10')->assertUnprocessable();
        $this->asCoach('PUT', '', ['coachingEndedOn' => '2027-01-08'])->assertUnprocessable();
        $this->asCoach('PUT', '', ['noFollowUp' => true])->assertUnprocessable();

        $oldest = now()->subDays(Retention::OLDEST_END_DAYS)->toDateString();
        $this->end($oldest, true)->assertOk();
        $this->visitOn('2027-01-15');
        $this->assertNotNull($this->client->fresh());

        $this->asCoach('PUT', '', ['coachingEndedOn' => null, 'noFollowUp' => false])->assertOk()->assertJson(['coachingEndedOn' => null, 'noFollowUp' => false]);
        $this->visitOn('2029-01-15');
        $this->assertSame('genou', $this->client->program()->first()->data['painPoints'][0]['zone']);
    }

    public function test_messages_close_on_the_end_date_and_the_program_stays_readable(): void
    {
        $this->end('2027-01-12')->assertOk();
        $this->asClient('GET', '/messages')->assertJson(['closed' => null]);
        $this->travelTo('2027-01-12 10:00:00');
        $this->asClient('GET', '/messages')->assertJson(['closed' => 'ended']);
        $this->asClient('GET', '/program')->assertOk()->assertJsonCount(1, 'sessions');
    }

    public function test_forgotten_assessments_are_shown_to_the_coach(): void
    {
        $this->client->program->update(['data' => ProgramDefaults::emptyData()]);
        $this->client->update(['status' => 'invited']);
        $types = fn () => collect($this->getJson('/api/coach/todo')->json())->pluck('type')->all();
        Sanctum::actingAs($this->coach, ['coach']);
        $this->travelTo('2027-03-01 10:00:00');
        $this->assertSame([], $types());
        $this->travelTo('2027-03-20 10:00:00');
        $this->assertSame(['forgotten'], $types());
        // Invité jamais venu, avec des séances déjà publiées : rappelé aussi.
        $this->client->program->update(['data' => [...ProgramDefaults::emptyData(), 'sessions' => [['id' => 's1']]]]);
        $this->assertSame(['forgotten'], $types());
        // Actif, une vieille séance, plus rien de publié.
        $this->client->program->update(['data' => ProgramDefaults::emptyData()]);
        $this->client->update(['status' => 'active']);
        $this->client->workoutSessionLogs()->create(['client_uuid' => 'a', 'performed_at' => '2027-01-11 10:00:00', 'sets' => [], 'created_at' => now()]);
        $this->assertSame(['forgotten'], $types());
        $this->end('2027-01-12', true)->assertOk();
        $this->assertSame([], $types());
    }

    public function test_old_database_copies_are_removed(): void
    {
        $folder = storage_path('backups');
        File::ensureDirectoryExists($folder);
        foreach (['test-old' => 31, 'test-new' => 29] as $name => $days) {
            File::put("$folder/$name", 'x');
            touch("$folder/$name", now()->subDays($days)->getTimestamp());
        }
        try {
            DailyCleanup::run();
            $this->assertFileDoesNotExist("$folder/test-old");
            $this->assertFileExists("$folder/test-new");
        } finally {
            File::delete(["$folder/test-old", "$folder/test-new"]);
        }
    }

    public function test_health_check_keeps_only_the_result(): void
    {
        $this->asClient('GET', '/health-consent')->assertJson(['check' => 'todo', 'checkedOn' => null]);
        $this->asCoach('PUT', '', ['healthCheck' => 'seen'])->assertJson(['healthConsent' => ['check' => 'todo']]);
        $this->asClient('POST', '/health-check', ['result' => 'seen'])->assertUnprocessable();
        $this->asClient('POST', '/health-check', ['result' => 'medical'])->assertOk()->assertJson(['check' => 'medical', 'checkedOn' => '2027-01-10']);
        $this->assertSame(['medical'], collect($this->actingAsCoachTodo())->pluck('type')->all());
        // Répondre de nouveau ne fait pas disparaître l'avis médical demandé.
        $this->asClient('POST', '/health-check', ['result' => 'clear'])->assertConflict()->assertJson(['check' => 'medical']);
        $this->asCoach('PUT', '', ['healthCheck' => 'seen'])->assertJson(['healthConsent' => ['check' => 'seen']]);
        $this->asCoach('PUT', '', ['healthCheck' => null])->assertJson(['healthConsent' => ['check' => 'todo']]);

        $this->asClient('POST', '/health-check', ['result' => 'clear'])->assertJson(['check' => 'clear']);
        $this->travelTo('2028-01-11 10:00:00');
        $this->asClient('GET', '/health-consent')->assertJson(['check' => 'todo']);
    }

    public function test_health_check_needs_an_adult_with_consent_and_is_erased_with_the_rest(): void
    {
        $this->asClient('POST', '/health-check', ['result' => 'medical'])->assertOk();
        $this->asClient('POST', '/health-consent', ['granted' => false, 'textVersion' => HealthConsent::TEXT_VERSION])->assertJson(['check' => null]);
        $this->assertNull($this->client->fresh()->health_check);
        $this->asClient('POST', '/health-check', ['result' => 'clear'])->assertConflict();

        // Âge corrigé en mineur : le résultat disparaît.
        $corrected = $this->client;
        $corrected->forceFill(['health_check' => 'clear', 'health_checked_on' => now()])->save();
        $this->asCoach('PUT', '', ['age' => 16, 'parentalConsent' => true])->assertOk();
        $this->assertNull($corrected->fresh()->health_check);

        $this->client = $this->newClient(16);
        $this->asClient('POST', '/health-check', ['result' => 'clear'])->assertConflict()->assertJson(['check' => null]);
        $this->client = $this->newClient(30, false);
        $this->asClient('POST', '/health-check', ['result' => 'clear'])->assertConflict();
        $this->assertNull($this->client->fresh()->health_check);
    }
}
