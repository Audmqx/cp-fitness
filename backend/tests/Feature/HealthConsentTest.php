<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Services\LegacyProgramImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Aucune donnée de santé ne doit être enregistrée sans l'accord du client.
 */
class HealthConsentTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();

        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $this->client = $this->coach->clients()->create(['name' => 'Client Test', 'status' => 'active']);
        $this->client->program()->create(['data' => LegacyProgramImporter::emptyData()]);
    }

    private function answer(bool $granted)
    {
        Sanctum::actingAs($this->client, ['client']);

        return $this->postJson('/api/client/health-consent', [
            'granted' => $granted,
            'textVersion' => HealthConsent::TEXT_VERSION,
        ])->assertOk();
    }

    private function programWithHealthData(): array
    {
        $program = LegacyProgramImporter::emptyData();
        $program['objectives']['primary'] = 'Prise de muscle';
        $program['healthAnamnesis']['injuries'] = 'blessure de test';
        $program['painPoints'] = [['zone' => 'zone de test', 'type' => '', 'intensity' => '', 'trigger' => '']];
        $program['postureProtocol']['observation'] = 'posture de test';
        $program['nutritionAnamnesis']['allergies'] = ['nuts'];

        return $program;
    }

    private function saveProgram()
    {
        Sanctum::actingAs($this->coach, ['coach']);

        return $this->putJson("/api/coach/clients/{$this->client->id}/program", $this->programWithHealthData())->assertOk();
    }

    private function syncPain(string $uuid): void
    {
        Sanctum::actingAs($this->client, ['client']);

        $this->postJson('/api/client/workout-logs/sync', ['logs' => [[
            'clientUuid' => $uuid,
            'performedAt' => '2026-01-15T10:00:00Z',
            'sets' => ['Squat' => [['load' => '60', 'reps' => '8', 'note' => '']]],
            'totalSets' => 1,
            'painPresent' => true,
            'painZone' => 'zone de test',
        ]]])->assertOk();
    }

    private function storedProgram(): array
    {
        return $this->client->program()->first()->data;
    }

    private function assertNoHealthData(): void
    {
        $program = $this->storedProgram();

        $this->assertSame('', $program['healthAnamnesis']['injuries']);
        $this->assertSame([], $program['painPoints']);
        $this->assertSame('', $program['postureProtocol']['observation']);
        $this->assertSame([], $program['nutritionAnamnesis']['allergies']);
    }

    public function test_health_data_is_ignored_until_the_client_agrees(): void
    {
        $this->saveProgram();
        $this->syncPain('avant');

        $this->assertNoHealthData();
        $this->assertSame('Prise de muscle', $this->storedProgram()['objectives']['primary']);
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'avant', 'pain_present' => false, 'pain_zone' => null]);
    }

    public function test_health_data_is_saved_after_agreement_and_coach_sees_it(): void
    {
        $this->answer(true)->assertJsonPath('status', 'granted');
        $this->saveProgram()->assertJsonPath('healthAnamnesis.injuries', 'blessure de test');
        $this->syncPain('apres');

        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'apres', 'pain_present' => true]);

        Sanctum::actingAs($this->coach, ['coach']);
        $this->getJson("/api/coach/clients/{$this->client->id}")
            ->assertJsonPath('client.healthConsent.status', 'granted')
            ->assertJsonPath('program.painPoints.0.zone', 'zone de test');
    }

    public function test_withdrawal_erases_health_data_but_keeps_the_rest_and_the_proof(): void
    {
        $this->answer(true);
        $this->saveProgram();
        $this->syncPain('seance');

        $this->answer(false)->assertJsonPath('status', 'refused');

        $this->assertNoHealthData();
        $this->assertSame('Prise de muscle', $this->storedProgram()['objectives']['primary']);
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'seance', 'pain_present' => false, 'pain_zone' => null]);
        $this->assertSame(2, $this->client->healthConsents()->count());

        $this->saveProgram();
        $this->assertNoHealthData();
    }

    public function test_health_data_recorded_before_this_feature_is_kept_until_an_answer(): void
    {
        $this->client->program()->first()->update(['data' => $this->programWithHealthData()]);

        $this->saveProgram()->assertJsonPath('healthAnamnesis.injuries', 'blessure de test');

        $this->answer(false);
        $this->assertNoHealthData();
    }

    public function test_coach_can_erase_health_data_of_their_own_clients_only(): void
    {
        $this->client->program()->first()->update(['data' => $this->programWithHealthData()]);
        $other = Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'x']);

        Sanctum::actingAs($other, ['coach']);
        $this->deleteJson("/api/coach/clients/{$this->client->id}/health-data")->assertNotFound();
        $this->assertSame('blessure de test', $this->storedProgram()['healthAnamnesis']['injuries']);

        Sanctum::actingAs($this->coach, ['coach']);
        $this->deleteJson("/api/coach/clients/{$this->client->id}/health-data")->assertOk();
        $this->assertNoHealthData();
    }

    public function test_only_the_client_can_answer_and_only_for_the_current_text(): void
    {
        $payload = ['granted' => true, 'textVersion' => HealthConsent::TEXT_VERSION];

        $this->postJson('/api/client/health-consent', $payload)->assertUnauthorized();

        Sanctum::actingAs($this->coach, ['coach']);
        $this->postJson('/api/client/health-consent', $payload)->assertForbidden();

        Sanctum::actingAs($this->client, ['client']);
        $this->postJson('/api/client/health-consent', ['granted' => true, 'textVersion' => 'ancienne'])->assertStatus(422);
        $this->getJson('/api/client/health-consent')->assertJsonPath('status', 'pending');
    }

    public function test_import_leaves_health_data_out(): void
    {
        Sanctum::actingAs($this->coach, ['coach']);

        $response = $this->postJson('/api/coach/clients/import', ['anamSante' => ['blessures' => 'blessure de test']])->assertOk();

        $response->assertJsonPath('program.healthAnamnesis.injuries', '');
    }

    public function test_the_text_shown_on_the_site_matches_the_recorded_version(): void
    {
        $this->assertStringContainsString(
            "HEALTH_CONSENT_VERSION = '".HealthConsent::TEXT_VERSION."'",
            file_get_contents(base_path('../src/lib/health-consent.ts')),
        );
    }
}
