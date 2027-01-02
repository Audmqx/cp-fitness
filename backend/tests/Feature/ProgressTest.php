<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Services\ProgramDefaults;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Courbes remplies par les séances et poids noté à un seul endroit. */
class ProgressTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();

        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $this->client = $this->coach->clients()->create(['name' => 'Client Test', 'status' => 'active', 'age' => 30, 'weight_kg' => 80]);
        $this->client->program()->create(['data' => ProgramDefaults::emptyData()]);
    }

    private function consent(): void
    {
        $this->client->healthConsents()->create(['granted' => true, 'text_version' => HealthConsent::TEXT_VERSION]);
    }

    private function train(int $daysAgo, array $loads): void
    {
        $this->client->workoutSessionLogs()->create([
            'client_uuid' => (string) Str::uuid(),
            'performed_at' => now()->subDays($daysAgo),
            'sets' => array_map(fn ($sets) => array_map(fn ($load) => ['load' => $load, 'reps' => '10', 'note' => ''], $sets), $loads),
        ]);
    }

    private function save(array $records, int $revision)
    {
        Sanctum::actingAs($this->coach, ['coach']);
        $program = ProgramDefaults::emptyData();
        $program['measureLog'] = [
            'metrics' => [['id' => 'weight', 'label' => 'Poids', 'unit' => 'kg', 'group' => 'body'], ['id' => 'energy', 'label' => 'Énergie', 'unit' => 'sur 10', 'group' => 'feeling']],
            'records' => $records,
        ];

        return $this->putJson("/api/coach/clients/{$this->client->id}/program", [...$program, 'revision' => $revision])->assertOk();
    }

    public function test_session_loads_follow_the_heaviest_set_of_each_session(): void
    {
        $this->train(9, ['A1 Squat' => ['20', '22,5 kg'], 'Pompes' => ['', ''], 'Planche' => ['léger']]);
        $this->train(2, ['A1 Squat' => ['25', '24'], 'C1 Squat' => ['15'], 'B1 Fente' => ['10'], 'B2 Fente' => ['12'], 'Pompes' => ['0'], 'Rowing' => ['30']]);

        Sanctum::actingAs($this->coach, ['coach']);
        $lines = $this->getJson("/api/coach/clients/{$this->client->id}/session-loads")->assertOk()->json();

        // Un exercice fait une seule fois, ou sans charge en kilos, n'a pas de courbe.
        $this->assertSame(['Squat'], array_column($lines, 'label'));
        $this->assertEquals([22.5, 25], array_column($lines[0]['points'], 'value'));

        Sanctum::actingAs($this->client, ['client']);
        $this->assertSame($lines, $this->getJson('/api/client/program')->assertOk()->json('sessionLoads'));
    }

    public function test_session_loads_stay_with_their_coach(): void
    {
        Sanctum::actingAs(Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'x']), ['coach']);

        $this->getJson("/api/coach/clients/{$this->client->id}/session-loads")->assertNotFound();
    }

    public function test_a_new_weight_record_updates_the_profile(): void
    {
        $this->consent();
        $records = [['date' => '2027-01-02', 'values' => ['weight' => 78.5, 'energy' => 7]], ['date' => '2026-12-01', 'values' => ['weight' => 82]]];
        $revision = $this->save($records, 0)->assertJsonPath('weightKg', 78.5)->json('revision');

        // Poids corrigé ensuite dans le profil : un autre enregistrement ne l'écrase pas.
        $this->client->refresh()->update(['weight_kg' => 79]);
        $revision = $this->save($records, $revision)->assertJsonPath('weightKg', 79)->json('revision');

        // Relevé supprimé : pas de retour à un poids plus ancien.
        $this->save([$records[1]], $revision)->assertJsonPath('weightKg', 79);
    }

    public function test_a_future_date_typed_by_mistake_does_not_set_the_weight(): void
    {
        $this->consent();
        $future = now()->addYear()->toDateString();
        $this->save([['date' => $future, 'values' => ['weight' => 60]], ['date' => '2026-12-01', 'values' => ['weight' => 82]]], 0)->assertJsonPath('weightKg', 82);
    }

    public function test_weight_is_not_updated_without_consent_or_for_a_minor(): void
    {
        $records = [['date' => '2027-01-02', 'values' => ['weight' => 70]]];
        $revision = $this->save($records, 0)->assertJsonPath('weightKg', 80)->json('revision');

        $this->consent();
        $this->client->update(['age' => 16]);
        $this->save($records, $revision)->assertJsonPath('weightKg', 80);
    }

    public function test_client_list_gives_the_last_session(): void
    {
        $this->train(9, []);
        $this->train(2, []);
        $this->coach->clients()->create(['name' => 'Sans séance', 'status' => 'invited']);

        Sanctum::actingAs($this->coach, ['coach']);
        $clients = collect($this->getJson('/api/coach/clients')->assertOk()->json())->keyBy('name');

        $this->assertSame(now()->subDays(2)->toDateString(), substr($clients['Client Test']['lastSessionAt'], 0, 10));
        $this->assertNull($clients['Sans séance']['lastSessionAt']);
    }
}
