<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Parcours essentiels du site : s'ils cassent, la mise en ligne doit être bloquée.
 */
class ClientJourneyTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'motdepasse-de-test';

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    /** Requête avec un jeton donné ; oublie l'utilisateur mis en cache par la requête précédente. */
    private function api(string $method, string $uri, array $data = [], ?string $token = null): TestResponse
    {
        $this->app['auth']->forgetGuards();

        return $this->json($method, '/api'.$uri, $data, $token ? ['Authorization' => 'Bearer '.$token] : []);
    }

    private function coachToken(string $email = 'coach@example.com'): string
    {
        Coach::create(['name' => 'Coach', 'email' => $email, 'password' => Hash::make(self::PASSWORD)]);

        return $this->api('POST', '/coach/login', ['email' => $email, 'password' => self::PASSWORD])
            ->assertOk()
            ->json('token');
    }

    /** @return array{id: int, invite: string} */
    private function inviteClient(string $coachToken): array
    {
        $response = $this->api('POST', '/coach/clients', ['name' => 'Client Test', 'email' => 'client@example.com', 'age' => 30], $coachToken)
            ->assertOk();

        return ['id' => $response->json('client.id'), 'invite' => basename($response->json('inviteLink'))];
    }

    private function activate(string $invite): TestResponse
    {
        return $this->api('POST', '/client/activate', ['token' => $invite, 'password' => self::PASSWORD]);
    }

    public function test_wrong_password_is_refused(): void
    {
        $this->coachToken();

        $this->api('POST', '/coach/login', ['email' => 'coach@example.com', 'password' => 'mauvais'])->assertStatus(422);
    }

    public function test_client_can_activate_once_then_log_in(): void
    {
        $client = $this->inviteClient($this->coachToken());

        $this->activate($client['invite'])->assertOk()->assertJsonPath('clientId', $client['id']);
        $this->activate($client['invite'])->assertStatus(422);

        $token = $this->api('POST', '/client/login', ['email' => 'client@example.com', 'password' => self::PASSWORD])
            ->assertOk()
            ->assertJsonPath('clientId', $client['id'])
            ->json('token');

        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('client.name', 'Client Test');

        $this->api('POST', '/client/logout', [], $token)->assertNoContent();
        $this->api('GET', '/client/program', [], $token)->assertUnauthorized();
    }

    public function test_client_cannot_open_coach_area(): void
    {
        $client = $this->inviteClient($this->coachToken());
        $token = $this->activate($client['invite'])->json('token');

        $this->api('GET', '/coach/clients', [], $token)->assertForbidden();
        $this->api('GET', '/coach/clients/'.$client['id'], [], $token)->assertForbidden();
    }

    public function test_coach_cannot_open_another_coachs_client(): void
    {
        $client = $this->inviteClient($this->coachToken());
        $otherCoach = $this->coachToken('autre@example.com');

        $this->api('GET', '/coach/clients/'.$client['id'], [], $otherCoach)->assertNotFound();
        $this->api('DELETE', '/coach/clients/'.$client['id'], [], $otherCoach)->assertNotFound();
        $this->assertNotNull(Client::find($client['id']));
    }

    public function test_workout_is_saved_once_and_visible_to_coach(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);
        $token = $this->activate($client['invite'])->json('token');
        $logs = ['logs' => [[
            'clientUuid' => 'seance-1',
            'performedAt' => '2026-01-15T10:00:00Z',
            'sessionLabel' => 'Haut du corps',
            'durationMinutes' => 45,
            'sets' => ['Squat' => [['load' => '60', 'reps' => '8', 'note' => '']]],
            'totalSets' => 1,
            'totalKg' => 480,
        ]]];

        $this->api('POST', '/client/workout-logs/sync', $logs, $token)->assertOk()->assertJsonPath('results.0.status', 'created');
        $this->api('POST', '/client/workout-logs/sync', $logs, $token)->assertOk()->assertJsonPath('results.0.status', 'duplicate');

        $this->api('GET', '/coach/clients/'.$client['id'].'/workout-logs', [], $coach)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.sessionLabel', 'Haut du corps');

        // Une séance gardée hors ligne par une ancienne version n'a pas de nom : elle doit passer quand même.
        unset($logs['logs'][0]['sessionLabel']);
        $logs['logs'][0]['clientUuid'] = 'seance-2';
        $this->api('POST', '/client/workout-logs/sync', $logs, $token)->assertOk()->assertJsonPath('results.0.status', 'created');
    }

    public function test_program_gives_the_latest_performance_of_each_exercise(): void
    {
        $client = $this->inviteClient($this->coachToken());
        $token = $this->activate($client['invite'])->json('token');
        $log = fn (string $uuid, string $date, array $loads) => [
            'clientUuid' => $uuid,
            'performedAt' => $date,
            'sets' => array_map(fn (string $load) => [['load' => $load, 'reps' => '8', 'note' => '']], $loads),
        ];

        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('lastPerformances', []);

        // La plus ancienne arrive en dernier, comme après un retour en ligne.
        $this->api('POST', '/client/workout-logs/sync', ['logs' => [
            $log('recente', '2026-01-20T10:00:00Z', ['Squat' => '65']),
            $log('ancienne', '2026-01-10T10:00:00Z', ['Squat' => '60', 'Tirage' => '40']),
        ]], $token)->assertOk();

        $performances = $this->api('GET', '/client/program', [], $token)->assertOk()->json('lastPerformances');

        $this->assertSame(['Squat' => '65', 'Tirage' => '40'], array_combine(
            array_column($performances, 'exercise'),
            array_map(fn (array $item) => $item['sets'][0]['load'], $performances),
        ));
    }

    public function test_program_gives_the_name_and_date_of_recent_sessions(): void
    {
        $coach = $this->coachToken();
        $token = $this->activate($this->inviteClient($coach)['invite'])->json('token');
        $log = fn (int $day) => [
            'clientUuid' => "seance-$day",
            'performedAt' => sprintf('2026-01-%02dT10:00:00Z', $day),
            'sessionLabel' => "Séance $day",
            'sets' => [],
            'comment' => 'Un peu fatigué',
        ];

        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('recentSessions', []);
        $this->api('POST', '/client/workout-logs/sync', ['logs' => array_map($log, range(1, 22))], $token)->assertOk();

        $recent = $this->api('GET', '/client/program', [], $token)->assertOk()->json('recentSessions');

        $this->assertCount(20, $recent);
        $this->assertSame('Séance 22', $recent[0]['sessionLabel']);
        $this->assertStringStartsWith('2026-01-22T10:00:00', $recent[0]['performedAt']);
        $this->assertSame(['sessionId', 'sessionLabel', 'performedAt'], array_keys($recent[0]));
    }

    public function test_client_sees_their_follow_up_but_not_the_rest_of_their_file(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);
        $token = $this->activate($client['invite'])->json('token');

        $this->api('GET', '/client/program', [], $token)
            ->assertOk()
            ->assertJsonPath('phases', [])
            ->assertJsonPath('nutrition.meals', []);

        $this->api('POST', '/client/health-consent', ['granted' => true, 'textVersion' => HealthConsent::TEXT_VERSION], $token)->assertOk();

        $shown = [
            'phases' => [['label' => 'Reprise', 'weeks' => 4, 'description' => '', 'intensityPct' => 60, 'color' => '#2563eb']],
            'weeklySchedule' => [['day' => 'Lundi', 'description' => 'Haut du corps', 'color' => '#2563eb']],
            'loadProgress' => [['label' => 'Squat', 'values' => [60, null, 65], 'color' => '#2563eb']],
            'nutrition' => [
                'macros' => ['kcal' => 2000, 'protein' => 140, 'carbs' => 220, 'fat' => 60, 'fiber' => 30],
                'meals' => [['name' => 'Déjeuner', 'recipe' => '', 'items' => []]],
                'rules' => ['Boire régulièrement'],
                'supplements' => [],
                'exampleDay' => null, 'exampleDayNeeds' => null, 'week' => null,
            ],
        ];
        $program = $this->api('GET', '/coach/clients/'.$client['id'], [], $coach)->json('program');
        $this->api('PUT', '/coach/clients/'.$client['id'].'/program', [...$program, ...$shown], $coach)->assertOk();

        $response = $this->api('GET', '/client/program', [], $token)->assertOk();

        foreach ($shown as $key => $value) {
            // Les calories restent chez le coach.
            $response->assertJsonPath($key, $key === 'nutrition' ? [...$value, 'macros' => null] : $value);
        }
        $this->assertEqualsCanonicalizing(
            ['client', 'coach', 'messagesOpen', 'photosOffered', 'startDate', 'sessions', 'measureLog', 'lastPerformances', 'recentSessions', 'sessionLoads', ...array_keys($shown)],
            array_keys($response->json()),
        );
        $this->api('PUT', '/client/program', $shown, $token)->assertStatus(405);
    }

    public function test_a_minor_needs_the_parents_agreement(): void
    {
        $coach = $this->coachToken();
        $minor = ['name' => 'Jeune Test', 'age' => 16];

        $this->api('POST', '/coach/clients', ['name' => 'Sans âge'], $coach)->assertJsonValidationErrors('age');
        $this->api('POST', '/coach/clients', $minor, $coach)->assertJsonValidationErrors('parentalConsent');
        $this->api('POST', '/coach/clients', [...$minor, 'parentalConsent' => false], $coach)->assertJsonValidationErrors('parentalConsent');
        $created = $this->api('POST', '/coach/clients', [...$minor, 'parentalConsent' => true], $coach)->assertOk();

        // Fiche déjà mineure : pas de nouvelle confirmation. Fiche d'adulte qui devient mineure : confirmation.
        $this->api('PUT', '/coach/clients/'.$created->json('client.id'), $minor, $coach)->assertOk();
        $this->api('PUT', '/coach/clients/'.$created->json('client.id'), ['age' => null], $coach)->assertJsonValidationErrors('age');
        $adult = $this->inviteClient($coach);
        $this->api('PUT', '/coach/clients/'.$adult['id'], ['age' => 31], $coach)->assertOk();
        $this->api('PUT', '/coach/clients/'.$adult['id'], ['age' => 16], $coach)->assertJsonValidationErrors('parentalConsent');
        $this->api('PUT', '/coach/clients/'.$adult['id'], ['age' => 16, 'parentalConsent' => true], $coach)->assertOk();
    }

    public function test_a_minor_never_sees_supplements(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);
        $token = $this->activate($client['invite'])->assertOk()->json('token');
        $program = $this->api('GET', '/coach/clients/'.$client['id'], [], $coach)->json('program');
        $program['nutrition']['supplements'] = [['name' => 'Créatine', 'dose' => '3 g', 'timing' => '', 'note' => '']];
        $this->api('PUT', '/coach/clients/'.$client['id'].'/program', $program, $coach)->assertOk();

        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonCount(1, 'nutrition.supplements');
        $this->api('PUT', '/coach/clients/'.$client['id'], ['age' => 16, 'parentalConsent' => true], $coach)->assertOk();
        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('nutrition.supplements', []);
    }

    public function test_only_useful_health_data_is_saved_for_a_minor(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);
        $url = '/coach/clients/'.$client['id'];
        $token = $this->activate($client['invite'])->assertOk()->json('token');
        $this->api('POST', '/client/health-consent', ['granted' => true, 'textVersion' => HealthConsent::TEXT_VERSION], $token)->assertOk();
        $this->api('PUT', $url, ['age' => 16, 'parentalConsent' => true, 'weightKg' => 60], $coach)->assertOk()->assertJsonPath('weightKg', null);

        $program = $this->api('GET', $url, [], $coach)->json('program');
        $program['healthAnamnesis'] = [...$program['healthAnamnesis'], 'injuries' => 'entorse de test', 'smoking' => 'Quotidien', 'medications' => 'traitement de test'];
        $program['nutritionAnamnesis']['allergies'] = ['arachide'];
        $program['measurements']['waist'] = 70;
        $this->api('PUT', $url.'/program', $program, $coach)->assertOk();

        $this->api('GET', $url, [], $coach)->assertOk()
            ->assertJsonPath('program.healthAnamnesis.injuries', 'entorse de test')
            ->assertJsonPath('program.nutritionAnamnesis.allergies', ['arachide'])
            ->assertJsonPath('program.healthAnamnesis.smoking', '')
            ->assertJsonPath('program.healthAnamnesis.medications', '')
            ->assertJsonPath('program.measurements.waist', null);
        // Vide et non null : null ferait redemander l'accord santé pour un poids qui ne sera jamais noté.
        $empty = ['metrics' => [], 'records' => []];
        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('measureLog', $empty);
        $this->api('POST', '/client/health-consent', ['granted' => false, 'textVersion' => HealthConsent::TEXT_VERSION], $token)->assertOk();
        $this->api('GET', '/client/program', [], $token)->assertOk()->assertJsonPath('measureLog', $empty);
    }

    public function test_the_meal_week_needs_an_adult_the_health_consent_and_no_noted_issue(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);
        $token = $this->activate($client['invite'])->json('token');
        $url = '/coach/clients/'.$client['id'];
        $consent = fn (bool $granted) => $this->api('POST', '/client/health-consent', ['granted' => $granted, 'textVersion' => HealthConsent::TEXT_VERSION], $token)->assertOk();
        $nutrition = fn () => $this->api('GET', '/client/program', [], $token)->assertOk()->json('nutrition');
        $shown = function () use ($nutrition) {
            $now = $nutrition();
            // Tout ou rien : jamais des plats sans leurs quantités.
            $this->assertSame($now['week'] === null, $now['exampleDayNeeds'] === null);
            $this->assertNull($now['exampleDay'], 'L’ancienne page ne doit plus rien montrer.');

            return $now['week'] !== null;
        };
        $stored = fn () => $this->api('GET', $url, [], $coach)->json('program');
        $save = fn (array $data) => $this->api('PUT', $url.'/program', $data, $coach)->assertOk();
        $body = fn (float $weight, int $age = 30) => $this->api('PUT', $url, ['name' => 'Client Test', 'age' => $age, 'heightCm' => 178, 'weightKg' => $weight, 'parentalConsent' => true], $coach)->assertOk();

        $program = $stored();
        $week = ['days' => array_fill(0, 7, ['p1', 'm1', 'c1', 'm2']), 'dairy' => false, 'avoid' => ['lait', 'Brocoli', 'porc']];
        $program['nutritionAnamnesis']['allergies'] = ['lait', 'Brocoli'];
        $program['nutrition'] = [
            ...$program['nutrition'],
            'supplements' => [['name' => 'Créatine', 'dose' => '3 g', 'timing' => '', 'note' => '']],
            'rules' => ['Buvez assez', 'Sans viande ni poisson, parlez de la vitamine B12.'],
            'exampleDay' => 'maintien',
            'exampleDayNeeds' => [
                'kcal' => 2300, 'protein' => 120, 'weightKg' => 75, 'heightCm' => 178, 'proteinPerKg' => 1.6, 'kcalAdjust' => 0,
                'activity' => ['pro' => 'bureau', 'sport' => 's34', 'neat' => 'n0'],
            ],
            'week' => $week,
        ];
        $this->api('PUT', $url, ['name' => 'Client Test', 'age' => 30], $coach)->assertOk();

        $save($program);
        $this->assertNull($stored()['nutrition']['week'], 'Rien n’est enregistré sans accord santé.');
        $this->assertSame([], $stored()['nutritionAnamnesis']['allergies']);
        $this->assertFalse($shown());

        $consent(true);
        $body(75);
        $save($program);
        $this->assertTrue($shown());
        $this->assertSame(['kcal' => 2300, 'protein' => 120], $nutrition()['exampleDayNeeds']);
        $this->assertSame(['days' => $week['days'], 'dairy' => false], $nutrition()['week'], 'La liste à éviter reste chez le coach.');
        $this->assertStringNotContainsString('Brocoli', $this->api('GET', '/client/program', [], $token)->getContent());

        foreach (['ortho' => true, 'cardio' => false, 'metabo' => false] as $tag => $expected) {
            $save(array_replace_recursive($program, ['healthAnamnesis' => ['tags' => [$tag]]]));
            $this->assertSame($expected, $shown(), $tag);
            $this->assertCount($expected ? 1 : 0, $nutrition()['supplements']);
        }

        $save($program);
        foreach ([[79, true], [81, false], [75, true]] as [$weight, $expected]) {
            $body($weight);
            $this->assertSame($expected, $shown(), "$weight kg");
        }

        foreach ([17 => false, 18 => true] as $age => $expected) {
            $body(75, $age);
            $this->assertSame($expected, $shown(), "$age ans");
        }

        $needs = ['weightKg' => 62];
        $body(62);
        foreach (['perte' => false, 'maintien' => true, 'masse' => true, 'autre' => false] as $goal => $expected) {
            $save(array_replace_recursive($program, ['nutrition' => ['exampleDay' => $goal, 'exampleDayNeeds' => $needs]]));
            $this->assertSame($expected, $shown(), $goal);
        }

        // Aliment ajouté en brouillon : l'ancienne semaine publiée est masquée, puis revient une fois refaite.
        $body(75);
        $save($program);
        $more = $program;
        $more['nutritionAnamnesis']['allergies'][] = 'poissons';
        $save([...$more, 'draft' => true]);
        $this->assertFalse($shown(), 'aliment ajouté en brouillon');
        $more['nutrition']['week']['avoid'][] = 'poissons';
        $save([...$more, 'revision' => $this->api('GET', $url, [], $coach)->json('revision')]);
        $this->assertTrue($shown());

        $short = $program;
        $short['nutrition']['week']['days'] = [['p1']];
        $this->api('PUT', $url.'/program', $short, $coach)->assertUnprocessable();

        $consent(false);
        $this->assertNull($stored()['nutrition']['week'], 'Le retrait de l’accord efface la semaine.');
        $this->assertSame(['Buvez assez'], $stored()['nutrition']['rules'], 'Le conseil tiré des aliments évités part aussi.');
        $this->assertNull($stored()['nutrition']['exampleDay']);
        $this->assertSame([], $stored()['nutritionAnamnesis']['allergies']);
        $this->assertFalse($shown());
    }

    public function test_deleting_a_client_deletes_their_data(): void
    {
        $coach = $this->coachToken();
        $client = $this->inviteClient($coach);

        $this->api('DELETE', '/coach/clients/'.$client['id'], [], $coach)->assertNoContent();

        $this->assertDatabaseMissing('clients', ['id' => $client['id']]);
        $this->assertDatabaseMissing('client_programs', ['client_id' => $client['id']]);
    }
}
