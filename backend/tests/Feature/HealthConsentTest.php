<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Services\ProgramDefaults;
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
        $this->client->program()->create(['data' => ProgramDefaults::emptyData()]);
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
        $program = ProgramDefaults::emptyData();
        $program['objectives']['primary'] = 'Prise de muscle';
        $program['healthAnamnesis']['injuries'] = 'blessure de test';
        $program['painPoints'] = [['zone' => 'zone de test', 'type' => '', 'intensity' => '', 'trigger' => '']];
        $program['postureProtocol']['observation'] = 'posture de test';
        $program['nutritionAnamnesis']['allergies'] = ['nuts'];
        $program['measurements'] = ['waist' => 80, 'hips' => 95, 'bodyFat' => 18];
        $program['monthlyMetrics'] = [['label' => 'mesure de test', 'start' => 1, 'current' => 2]];
        $program['measureLog'] = [
            'metrics' => [
                ['id' => 'weight', 'label' => 'Poids', 'unit' => 'kg', 'group' => 'body'],
                ['id' => 'bodyFat', 'label' => 'Masse grasse', 'unit' => '%', 'group' => 'body', 'hidden' => true],
            ],
            'records' => [
                ['date' => '2026-02-15', 'values' => ['bodyFat' => 17]],
                ['date' => '2026-01-15', 'values' => ['weight' => 80.5, 'bodyFat' => 18]],
            ],
        ];
        $program['physicalTests'] = ['cardio' => [['test' => 'cardio de test']], 'strength' => [['test' => 'force de test']]];
        $program['wellbeing']['sommeil'] = ['initial' => 3, 'current' => 4];
        $program['nutrition']['macros'] = ['kcal' => 2200, 'protein' => 144, 'carbs' => 226, 'fat' => 80, 'fiber' => 31];
        $program['nutrition']['rules'] = ['regle de test'];
        $program['weeklyTracking']['weeks'] = [['daysDone' => [true, false, true], 'fatigueScore' => 4, 'comment' => 'semaine de test']];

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
            'sets' => ['Squat' => [['load' => '60', 'reps' => '8', 'note' => 'note de test']]],
            'totalSets' => 1,
            'painPresent' => true,
            'painZone' => 'zone de test',
            'comment' => 'commentaire de test',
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
        $this->assertSame(['waist' => null, 'hips' => null, 'bodyFat' => null], $program['measurements']);
        $this->assertSame([], $program['monthlyMetrics']);
        $this->assertSame(['metrics' => [], 'records' => []], $program['measureLog']);
        $this->assertSame(['cardio' => [], 'strength' => []], $program['physicalTests']);
        $this->assertSame(['initial' => 5, 'current' => 5], $program['wellbeing']['sommeil']);
        $this->assertSame(['kcal' => 0, 'protein' => 0, 'carbs' => 0, 'fat' => 0], $program['nutrition']['macros']);
        // Le reste du suivi est gardé.
        $this->assertSame(['regle de test'], $program['nutrition']['rules']);
        $this->assertArrayNotHasKey('healthConsent', $program);
        $this->assertSame(['daysDone' => [true, false, true], 'fatigueScore' => 0, 'comment' => ''], $program['weeklyTracking']['weeks'][0]);
    }

    public function test_health_data_is_ignored_until_the_client_agrees(): void
    {
        $this->saveProgram();
        $this->syncPain('avant');

        $this->assertNoHealthData();
        $this->assertSame('Prise de muscle', $this->storedProgram()['objectives']['primary']);
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'avant', 'pain_present' => false, 'pain_zone' => null, 'comment' => 'commentaire de test']);
    }

    public function test_health_data_is_saved_after_agreement_and_coach_sees_it(): void
    {
        $this->answer(true)->assertJsonPath('status', 'granted');
        $this->saveProgram()->assertJsonPath('healthAnamnesis.injuries', 'blessure de test')
            ->assertJsonPath('nutrition.macros.kcal', 2200)->assertJsonPath('healthConsent.status', 'granted');
        $this->syncPain('apres');

        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'apres', 'pain_present' => true]);

        Sanctum::actingAs($this->coach, ['coach']);
        $this->getJson("/api/coach/clients/{$this->client->id}")
            ->assertJsonPath('client.healthConsent.status', 'granted')
            ->assertJsonPath('program.painPoints.0.zone', 'zone de test')
            ->assertJsonPath('program.measurements.bodyFat', 18)
            ->assertJsonPath('program.measureLog', $this->programWithHealthData()['measureLog'])
            ->assertJsonPath('program.physicalTests.strength.0.test', 'force de test')
            ->assertJsonPath('program.wellbeing.sommeil.current', 4)
            ->assertJsonPath('program.weeklyTracking.weeks.0.fatigueScore', 4);
    }

    public function test_an_agreement_on_an_older_text_is_asked_again_and_a_refusal_stays(): void
    {
        $this->client->healthConsents()->create(['granted' => true, 'text_version' => 'ancienne']);
        $this->client->program()->first()->update(['data' => $this->programWithHealthData()]);

        Sanctum::actingAs($this->client, ['client']);
        $this->getJson('/api/client/health-consent')->assertJson(['status' => 'pending', 'answeredAt' => null]);

        // Rien de nouveau n'est enregistré, rien n'est effacé avant la réponse.
        $changed = $this->programWithHealthData();
        $changed['measurements']['bodyFat'] = 25;
        $changed['weeklyTracking']['weeks'][0]['fatigueScore'] = 1;
        Sanctum::actingAs($this->coach, ['coach']);
        $this->putJson("/api/coach/clients/{$this->client->id}/program", $changed)->assertOk()
            ->assertJsonPath('measurements.bodyFat', 18)
            ->assertJsonPath('weeklyTracking.weeks.0.fatigueScore', 4);

        $this->client->healthConsents()->create(['granted' => false, 'text_version' => 'ancienne']);
        Sanctum::actingAs($this->client, ['client']);
        $this->getJson('/api/client/health-consent')->assertJsonPath('status', 'refused');
    }

    public function test_withdrawal_erases_health_data_but_keeps_the_rest_and_the_proof(): void
    {
        $this->answer(true);
        $this->saveProgram();
        $this->syncPain('seance');

        $this->answer(false)->assertJsonPath('status', 'refused');

        $this->assertNoHealthData();
        $this->assertSame('Prise de muscle', $this->storedProgram()['objectives']['primary']);
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'seance', 'pain_present' => false, 'pain_zone' => null, 'comment' => null]);
        $this->assertSame(['Squat' => [['load' => '60', 'reps' => '8', 'note' => '']]], $this->client->workoutSessionLogs()->first()->sets);
        $this->assertSame(2, $this->client->healthConsents()->count());

        $this->saveProgram()->assertJsonPath('healthConsent.status', 'refused');
        $this->assertNoHealthData();
    }

    public function test_health_data_recorded_before_this_feature_is_kept_until_an_answer(): void
    {
        $this->client->program()->first()->update(['data' => $this->programWithHealthData()]);

        $this->saveProgram()->assertJsonPath('healthAnamnesis.injuries', 'blessure de test');

        $this->answer(false);
        $this->assertNoHealthData();
    }

    public function test_weight_and_height_need_the_agreement_too(): void
    {
        $profile = ['name' => 'Client Test', 'heightCm' => 180, 'weightKg' => 80.5];
        $save = function () use ($profile) {
            Sanctum::actingAs($this->coach, ['coach']);

            return $this->putJson("/api/coach/clients/{$this->client->id}", $profile)->assertOk();
        };

        $save()->assertJsonPath('heightCm', null)->assertJsonPath('weightKg', null);
        $this->postJson('/api/coach/clients', ['name' => 'Nouveau', 'age' => 30, 'heightCm' => 180, 'weightKg' => 80])->assertOk()
            ->assertJsonPath('client.heightCm', null)->assertJsonPath('client.weightKg', null);

        $this->answer(true);
        $save()->assertJsonPath('heightCm', 180)->assertJsonPath('weightKg', 80.5);

        $this->answer(false);
        $this->assertDatabaseHas('clients', ['id' => $this->client->id, 'height_cm' => null, 'weight_kg' => null]);
    }

    public function test_texts_of_a_session_done_before_the_refusal_are_not_kept_when_it_arrives_later(): void
    {
        $this->answer(false);
        $this->syncPain('en-retard');
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'en-retard', 'comment' => null]);
        $this->assertSame('', $this->client->workoutSessionLogs()->first()->sets['Squat'][0]['note']);

        // Une séance faite après le refus garde son commentaire.
        $this->travelTo('2026-01-14');
        $this->answer(false);
        $this->travelBack();
        $this->syncPain('apres-refus');
        $this->assertDatabaseHas('workout_sessions_log', ['client_uuid' => 'apres-refus', 'comment' => 'commentaire de test']);
    }

    public function test_client_sees_only_the_measures_shared_by_the_coach_and_only_with_an_agreement(): void
    {
        $seen = function () {
            Sanctum::actingAs($this->client, ['client']);

            return $this->getJson('/api/client/program')->assertOk()->json('measureLog');
        };

        $this->client->program()->first()->update(['data' => $this->programWithHealthData()]);
        $this->assertNull($seen());

        $this->answer(true);
        $shared = [
            'metrics' => [['id' => 'weight', 'label' => 'Poids', 'unit' => 'kg', 'group' => 'body']],
            'records' => [['date' => '2026-01-15', 'values' => ['weight' => 80.5]]],
        ];
        $this->assertSame($shared, $seen());

        // Une page coach ouverte avant cette nouveauté n'envoie pas les mesures : elles sont gardées.
        Sanctum::actingAs($this->coach, ['coach']);
        $old = $this->programWithHealthData();
        unset($old['measureLog']);
        $this->putJson("/api/coach/clients/{$this->client->id}/program", $old)->assertOk()->assertJsonPath('measureLog.records.1.values.bodyFat', 18);

        $this->answer(false);
        $this->assertNull($seen());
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

    public function test_the_text_shown_on_the_site_matches_the_recorded_version(): void
    {
        $this->assertStringContainsString(
            "HEALTH_CONSENT_VERSION = '".HealthConsent::TEXT_VERSION."'",
            file_get_contents(base_path('../src/lib/health-consent.ts')),
        );
    }
}
