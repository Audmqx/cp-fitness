<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Rien ne se perd et rien ne se montre par erreur : versions, brouillon, modèles, séances reliées. */
class ProgramSafetyTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'motdepasse-de-test']);
        $id = $this->asCoach('POST', '/clients', ['name' => 'Client Test', 'email' => 'client@example.com', 'age' => 30])->assertOk()->json('client.id');
        $this->client = Client::findOrFail($id);
    }

    private function asCoach(string $method, string $uri, array $data = [], ?Coach $coach = null): TestResponse
    {
        Sanctum::actingAs($coach ?? $this->coach, ['coach']);

        return $this->json($method, '/api/coach'.$uri, $data);
    }

    private function asClient(string $method, string $uri, array $data = []): TestResponse
    {
        Sanctum::actingAs($this->client->fresh(), ['client']);

        return $this->json($method, '/api/client'.$uri, $data);
    }

    private function consent(bool $granted): void
    {
        $this->asClient('POST', '/health-consent', ['granted' => $granted, 'textVersion' => HealthConsent::TEXT_VERSION])->assertOk();
    }

    private function url(string $end = ''): string
    {
        return '/clients/'.$this->client->id.$end;
    }

    private function program(array $changes = []): array
    {
        return [...$this->asCoach('GET', $this->url())->json('program'), ...$changes];
    }

    private function workout(string $label): array
    {
        return ['id' => 'A', 'label' => $label, 'subtitle' => '', 'blocks' => []];
    }

    public function test_an_old_screen_cannot_overwrite_a_newer_save(): void
    {
        $opened = $this->asCoach('GET', $this->url())->assertOk()->json('revision');

        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [$this->workout('Première')], 'revision' => $opened]))
            ->assertOk()->assertJsonPath('revision', $opened + 1);
        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [$this->workout('Seconde')], 'revision' => $opened]))
            ->assertConflict()
            ->assertJsonPath('current.program.sessions.0.label', 'Première')
            ->assertJsonPath('current.revision', $opened + 1);
        $this->asCoach('GET', $this->url())->assertJsonPath('program.sessions.0.label', 'Première');

        // Page ouverte avant la mise à jour du site : elle n'envoie pas de version.
        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [$this->workout('Ancienne page')]]))->assertOk();
        $this->assertArrayNotHasKey('revision', $this->client->program()->first()->data);
    }

    public function test_an_old_library_screen_cannot_overwrite_a_newer_one(): void
    {
        $library = ['exercises' => [['name' => 'Squat']], 'foods' => []];

        $this->asCoach('GET', '/library')->assertOk()->assertJsonPath('revision', 0);
        $this->asCoach('PUT', '/library', [...$library, 'revision' => 0])->assertOk()->assertJsonPath('revision', 1);
        $this->asCoach('PUT', '/library', ['exercises' => [], 'foods' => [], 'revision' => 0])->assertConflict()->assertJsonPath('current.exercises.0.name', 'Squat');
        $this->asCoach('PUT', '/library', $library)->assertOk();
    }

    public function test_client_keeps_the_previous_version_until_publication(): void
    {
        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [$this->workout('Visible')]]))->assertOk()->assertJsonPath('clientVersion', null);

        $draft = $this->program(['sessions' => [$this->workout('En préparation')], 'draft' => true]);
        $draft['objectives']['primary'] = 'Courir 10 km';
        $this->asCoach('PUT', $this->url('/program'), $draft)->assertOk()
            ->assertJsonPath('sessions.0.label', 'En préparation')
            ->assertJsonPath('clientVersion.sessions.0.label', 'Visible');

        $this->asClient('GET', '/program')->assertJsonPath('sessions.0.label', 'Visible');
        // Le bilan n'attend pas la publication.
        $this->assertSame('Courir 10 km', $this->client->program()->first()->data['objectives']['primary']);

        $this->asCoach('PUT', $this->url('/program'), $this->program())->assertConflict();
        $this->asCoach('PUT', $this->url('/program'), $this->program(['revision' => 2]))->assertOk()->assertJsonPath('clientVersion', null);
        $this->asClient('GET', '/program')->assertJsonPath('sessions.0.label', 'En préparation');
    }

    public function test_coach_can_go_back_to_the_client_version(): void
    {
        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [$this->workout('Visible')]]))->assertOk();
        $this->asCoach('PUT', $this->url('/program'), $this->program(['sessions' => [], 'draft' => true]))->assertOk();

        $this->asCoach('DELETE', $this->url('/draft?revision=1'))->assertConflict()->assertJsonPath('current.revision', 2);
        $this->asCoach('DELETE', $this->url('/draft?revision=2'))->assertOk()
            ->assertJsonPath('program.sessions.0.label', 'Visible')
            ->assertJsonPath('clientVersion', null)
            ->assertJsonPath('revision', 3);

        $other = Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'motdepasse-de-test']);
        $this->asCoach('DELETE', $this->url('/draft'), [], $other)->assertNotFound();
    }

    public function test_withdrawing_health_consent_also_cleans_the_draft(): void
    {
        $this->consent(true);
        $program = $this->program(['draft' => true]);
        $program['nutrition']['exampleDay'] = 'masse';
        $program['nutrition']['exampleDayNeeds'] = ['kcal' => 2500, 'protein' => 130, 'weightKg' => 75];
        $this->asCoach('PUT', $this->url('/program'), $program)->assertOk();
        $this->assertSame(2500, $this->client->program()->first()->draft['nutrition']['exampleDayNeeds']['kcal']);

        $this->consent(false);

        $nutrition = $this->client->program()->first()->draft['nutrition'];
        $this->assertNull($nutrition['exampleDayNeeds']);
        $this->assertNull($nutrition['exampleDay']);
    }

    public function test_an_open_screen_cannot_bring_back_erased_health_data(): void
    {
        $this->consent(true);
        $opened = $this->asCoach('GET', $this->url())->json();
        $program = [...$opened['program'], 'revision' => $opened['revision']];
        $program['healthAnamnesis']['injuries'] = 'entorse de test';

        $this->consent(false);
        $this->asCoach('PUT', $this->url('/program'), $program)->assertConflict();
        // Même si l'accord est redonné entre-temps.
        $this->consent(true);
        $this->asCoach('PUT', $this->url('/program'), $program)->assertConflict();
        $this->assertSame('', $this->client->program()->first()->data['healthAnamnesis']['injuries'] ?? '');
    }

    public function test_changing_the_email_cancels_the_old_invitation(): void
    {
        $token = $this->client->invite_token;
        $this->asCoach('PUT', $this->url(), ['phone' => '0600000000'])->assertOk();
        $this->assertSame($token, $this->client->fresh()->invite_token);

        $this->asCoach('PUT', $this->url(), ['email' => 'nouvelle@example.com'])->assertOk();
        $this->postJson('/api/client/activate', ['token' => $token, 'password' => 'motdepasse-de-test'])->assertStatus(422);

        $link = $this->asCoach('POST', $this->url('/invite/resend'))->assertOk()->json('inviteLink');
        $this->postJson('/api/client/activate', ['token' => basename($link), 'password' => 'motdepasse-de-test'])->assertOk();
    }

    public function test_a_finished_session_keeps_its_id_and_what_was_planned(): void
    {
        $planned = [['exercise' => 'Squat', 'sets' => '3', 'reps' => '8–10', 'load' => '60', 'rir' => '2']];
        $log = ['clientUuid' => 'seance-1', 'performedAt' => '2027-01-04T10:00:00Z', 'sessionId' => 's-abc', 'sessionLabel' => 'Bas du corps', 'planned' => $planned, 'sets' => []];

        $this->asClient('POST', '/workout-logs/sync', ['logs' => [$log]])->assertOk();
        $this->asClient('GET', '/program')->assertJsonPath('recentSessions.0.sessionId', 's-abc');
        $this->asCoach('GET', $this->url('/workout-logs'))->assertJsonPath('data.0.planned', $planned);

        // Les notes du coach ne sont pas recopiées dans l'historique.
        $log['planned'][0]['note'] = 'Genou';
        $this->asClient('POST', '/workout-logs/sync', ['logs' => [[...$log, 'clientUuid' => 'seance-2']]])->assertStatus(422);
    }

    public function test_pain_is_unknown_without_an_answer_or_an_agreement(): void
    {
        $send = fn (string $uuid, array $more) => $this->asClient('POST', '/workout-logs/sync', ['logs' => [
            ['clientUuid' => $uuid, 'performedAt' => '2027-01-04T10:00:00Z', 'sets' => [], ...$more],
        ]])->assertOk();

        $send('sans-accord', ['painPresent' => false]);
        $this->consent(true);
        $send('sans-reponse', []);
        $send('non', ['painPresent' => false]);
        $send('oui', ['painPresent' => true]);

        $this->assertSame(
            ['sans-accord' => null, 'sans-reponse' => null, 'non' => false, 'oui' => true],
            $this->client->workoutSessionLogs()->orderBy('id')->get()->pluck('pain_present', 'client_uuid')->all(),
        );
    }

    public function test_templates_belong_to_their_coach(): void
    {
        $template = ['name' => 'Débutant', 'description' => '', 'level' => 'Débutant', 'sessions' => [$this->workout('Corps entier')], 'phases' => [], 'weeklySchedule' => []];

        $created = $this->asCoach('POST', '/templates', $template)->assertOk()->assertJsonPath('sessions.0.label', 'Corps entier');
        $url = '/templates/'.$created->json('id');
        $this->asCoach('PUT', $url, [...$template, 'name' => 'Débutant 2', 'revision' => 1])->assertOk()->assertJsonPath('revision', 2);
        $this->asCoach('PUT', $url, [...$template, 'revision' => 1])->assertConflict()->assertJsonPath('current.name', 'Débutant 2');
        $this->asCoach('GET', '/templates')->assertJsonCount(1);
        $this->asCoach('POST', '/templates', [...$template, 'name' => ''])->assertJsonValidationErrors('name');

        $other = Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'motdepasse-de-test']);
        $this->asCoach('GET', '/templates', [], $other)->assertJsonCount(0);
        $this->asCoach('DELETE', $url, [], $other)->assertNotFound();
        $this->asCoach('DELETE', $url)->assertNoContent();
    }
}
