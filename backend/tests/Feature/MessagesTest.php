<?php

namespace Tests\Feature;

use App\Mail\RequestAlertMail;
use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Models\Message;
use App\Services\ProgramDefaults;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Échanges entre client et coach : rien sans accord santé, e-mails neutres, effacement complet. */
class MessagesTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
        Mail::fake();
        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $this->client = $this->newClient('client@example.com');
    }

    private function newClient(string $email, int $age = 30): Client
    {
        $client = $this->coach->clients()->create(['name' => 'Client Test', 'email' => $email, 'age' => $age, 'status' => 'active', 'activated_at' => now()]);
        $client->program()->create(['data' => ProgramDefaults::emptyData()]);

        return $client;
    }

    private function asClient(string $method, string $path, array $data = [])
    {
        Sanctum::actingAs($this->client->fresh(), ['client']);

        return $this->json($method, '/api/client'.$path, $data);
    }

    private function asCoach(string $method, string $path, array $data = [])
    {
        Sanctum::actingAs($this->coach, ['coach']);

        return $this->json($method, '/api/coach'.$path, $data);
    }

    private function consent(bool $granted = true): void
    {
        $this->asClient('POST', '/health-consent', ['granted' => $granted, 'textVersion' => HealthConsent::TEXT_VERSION])->assertOk();
    }

    private function send(array $data = [])
    {
        return $this->asClient('POST', '/messages', [
            'clientUuid' => (string) Str::uuid(), 'kind' => 'question', 'writtenAt' => now()->toJSON(), 'body' => 'question de test', ...$data,
        ]);
    }

    public function test_question_and_answer_with_neutral_emails(): void
    {
        $this->consent();
        $this->send(['clientUuid' => 'a', 'exercise' => 'Squat'])->assertOk()->assertJson(['status' => 'created']);
        $this->send(['clientUuid' => 'a'])->assertJson(['status' => 'duplicate']);
        $this->send();

        Mail::assertSent(RequestAlertMail::class, 1);
        Mail::assertSent(fn (RequestAlertMail $mail) => $mail->hasTo('coach@example.com')
            && ! str_contains($mail->render(), 'Client Test') && ! str_contains($mail->render(), 'question de test'));

        $todo = $this->asCoach('GET', '/todo')->assertOk()->assertJsonCount(2)->json();
        $this->assertSame(['question', 'Squat'], [$todo[0]['type'], $todo[0]['exercise']]);

        // Une demande arrivée après celle vue à l'écran reste à lire.
        $this->asCoach('POST', "/clients/{$this->client->id}/messages", ['body' => 'réponse de test', 'upTo' => $todo[0]['messageId']])
            ->assertOk()->assertJsonCount(3, 'messages');
        $this->asCoach('GET', '/todo')->assertJsonCount(1);
        Mail::assertSent(fn (RequestAlertMail $mail) => $mail->hasTo('client@example.com') && ! str_contains($mail->render(), 'réponse de test'));

        $reply = $this->asClient('GET', '/messages')->assertOk()->json('messages.2');
        $this->assertSame([true, false], [$reply['fromCoach'], $reply['read']]);
        $this->asClient('POST', '/messages/read', ['upTo' => $reply['id']])->assertNoContent();
        $this->assertTrue($this->asClient('GET', '/messages')->json('messages.2.read'));
        $waiting = $this->asCoach('GET', '/todo')->json('0.messageId');
        $this->asCoach('POST', "/clients/{$this->client->id}/messages/read", ['ids' => [$reply['id'] + 1]])->assertNoContent();
        // Le client ne marque pas ses propres demandes comme lues par le coach.
        $this->asCoach('GET', '/todo')->assertJsonCount(1);
        $this->asCoach('POST', "/clients/{$this->client->id}/messages/read", ['ids' => [$waiting]])->assertNoContent();
        $this->asCoach('GET', '/todo')->assertJsonCount(0);
    }

    public function test_closed_without_consent_for_minors_and_when_the_coach_closes(): void
    {
        $this->send()->assertForbidden()->assertJson(['closed' => 'consent']);
        $this->asCoach('POST', "/clients/{$this->client->id}/messages", ['body' => 'x'])->assertForbidden();
        $this->asClient('GET', '/program')->assertJson(['messagesOpen' => false]);

        $this->consent();
        $this->asClient('GET', '/program')->assertJson(['messagesOpen' => true]);
        $this->asCoach('PUT', "/clients/{$this->client->id}", ['messaging' => false])->assertOk()->assertJson(['messaging' => false]);
        $this->send()->assertForbidden()->assertJson(['closed' => 'coach']);

        $this->client = $this->newClient('mineur@example.com', 16);
        $this->consent();
        $this->send()->assertForbidden()->assertJson(['closed' => 'minor']);
        $this->assertSame(0, Message::count());
    }

    public function test_refusal_erases_everything_even_what_arrives_late(): void
    {
        $this->consent();
        $written = now()->subMinute()->toJSON();
        $this->send();
        $this->consent(false);
        $this->assertSame(0, Message::count());

        $this->travel(5)->minutes();
        $this->consent();
        $this->send(['writtenAt' => $written])->assertOk()->assertJson(['status' => 'dropped']);
        $this->assertSame(0, Message::count());
        $this->send()->assertJson(['status' => 'created']);
    }

    public function test_discomfort_comes_first_and_checkin_once_a_week(): void
    {
        $this->travelTo('2027-01-06 10:00:00');
        $this->consent();
        $this->send();
        $checkin = ['kind' => 'checkin', 'body' => null, 'data' => ['energy' => 3, 'difficulty' => 'right', 'pain' => false]];
        $this->send($checkin)->assertJson(['status' => 'created']);
        $this->asClient('GET', '/messages')->assertJson(['checkinDone' => true]);
        $this->send(['kind' => 'checkin', 'body' => null])->assertUnprocessable();
        $this->send(['kind' => 'discomfort', 'body' => null])->assertUnprocessable();
        $this->send(['kind' => 'discomfort', 'body' => null, 'data' => ['zone' => 'zone de test']])->assertJson(['status' => 'created']);

        $this->assertSame(['discomfort', 'question', 'checkin'], array_column($this->asCoach('GET', '/todo')->json(), 'type'));

        $last = Message::max('id');
        $this->asCoach('POST', "/clients/{$this->client->id}/messages", ['body' => 'réponse', 'upTo' => $last])->assertOk();
        $this->assertSame(['discomfort'], array_column($this->asCoach('GET', '/todo')->json(), 'type'));

        $this->travelTo('2027-01-11 10:00:00');
        $this->asClient('GET', '/messages')->assertJson(['checkinDone' => false]);

        // Écrit dimanche sans réseau, reçu lundi : compte pour dimanche, et un second point n'est jamais perdu.
        $this->send([...$checkin, 'writtenAt' => '2027-01-10T18:00:00Z'])->assertJson(['status' => 'created']);
        $this->asClient('GET', '/messages')->assertJson(['checkinDone' => false]);
        $this->send($checkin);
        $this->send([...$checkin, 'data' => ['energy' => 2, 'difficulty' => 'hard', 'pain' => true, 'zone' => 'zone B']])->assertJson(['status' => 'created']);
        $todo = $this->asCoach('GET', '/todo')->json();
        $this->assertSame(['discomfort', 'zone B', true], [$todo[1]['type'], $todo[1]['zone'], $todo[1]['canReply']]);
    }

    public function test_session_from_before_a_refusal_brings_nothing_back(): void
    {
        $this->consent();
        $before = now()->subMinute()->toJSON();
        $this->consent(false);
        $this->travel(5)->minutes();
        $this->consent();
        $this->asClient('POST', '/workout-logs/sync', ['logs' => [['clientUuid' => 's1', 'performedAt' => $before, 'sets' => [], 'painPresent' => true, 'painZone' => 'zone', 'comment' => 'texte']]])->assertOk();
        $log = $this->client->workoutSessionLogs()->first();
        $this->assertSame([null, null, null], [$log->pain_present, $log->pain_zone, $log->comment]);
        Mail::assertNothingSent();
    }

    public function test_pain_noted_in_a_session_waits_for_the_coach(): void
    {
        $this->consent();
        $this->asClient('POST', '/workout-logs/sync', ['logs' => [[
            'clientUuid' => 's1', 'performedAt' => now()->toJSON(), 'sessionLabel' => 'Séance A', 'sets' => [], 'painPresent' => true, 'painZone' => 'zone de test',
        ]]])->assertOk();
        Mail::assertSent(RequestAlertMail::class, 1);

        $item = $this->asCoach('GET', '/todo')->assertJsonCount(1)->json(0);
        $this->assertSame(['discomfort', 'zone de test'], [$item['type'], $item['zone']]);

        $other = Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'x']);
        Sanctum::actingAs($other, ['coach']);
        $this->getJson('/api/coach/todo')->assertJsonCount(0);
        $this->postJson("/api/coach/workout-logs/{$item['logId']}/pain-handled")->assertNotFound();
        $this->getJson("/api/coach/clients/{$this->client->id}/messages")->assertNotFound();

        $this->asCoach('POST', "/workout-logs/{$item['logId']}/pain-handled")->assertNoContent();
        $this->asCoach('GET', '/todo')->assertJsonCount(0);
    }

    public function test_program_about_to_end_is_listed(): void
    {
        $this->travelTo('2027-02-01 10:00:00');
        $file = $this->asCoach('GET', "/clients/{$this->client->id}")->json();
        $save = function (array $changes, int $revision) use ($file) {
            return $this->asCoach('PUT', "/clients/{$this->client->id}/program", [...$file['program'], ...$changes, 'revision' => $revision])->assertOk();
        };
        $phases = [['label' => 'Reprise', 'weeks' => 2, 'description' => '', 'intensityPct' => 0, 'color' => '']];
        // Première date posée dans un brouillon : elle ne part pas chez le client.
        $save(['phases' => $phases, 'startDate' => '2027-03-01', 'draft' => true], 0);
        $this->asClient('GET', '/program')->assertJson(['startDate' => null]);
        $save(['phases' => $phases, 'startDate' => '2027-02-01'], 1);
        $this->assertSame([], $this->asCoach('GET', '/todo')->json());
        $this->asClient('GET', '/program')->assertJson(['startDate' => '2027-02-01']);

        // Une page ouverte avant la mise à jour n'envoie pas la date : elle est gardée. Envoyée vide : elle s'efface.
        $save(['phases' => $phases], 2)->assertJson(['startDate' => '2027-02-01']);
        $this->travelTo('2027-02-08 10:00:00');
        $this->assertSame(['ending'], array_column($this->asCoach('GET', '/todo')->json(), 'type'));
        // En brouillon, la nouvelle date reste cachée au client.
        $save(['phases' => $phases, 'startDate' => null, 'draft' => true], 3)->assertJson(['startDate' => null, 'clientVersion' => ['startDate' => '2027-02-01']]);
        $this->asClient('GET', '/program')->assertJson(['startDate' => '2027-02-01']);
        $save(['phases' => $phases, 'startDate' => null], 4)->assertJson(['startDate' => null]);
        $this->assertSame([], $this->asCoach('GET', '/todo')->json());
    }

    public function test_silent_clients_and_old_messages(): void
    {
        $this->consent();
        $this->send();
        $program = $this->client->program;
        $program->update(['data' => [...$program->data, 'sessions' => [['id' => 'a', 'label' => 'Séance A', 'blocks' => []]]]]);

        $this->travel(8)->days();
        $this->assertSame(['question', 'silent'], array_column($this->asCoach('GET', '/todo')->json(), 'type'));

        $this->travel(13)->months();
        $this->assertSame(['silent'], array_column($this->asCoach('GET', '/todo')->json(), 'type'));
        $this->assertSame(0, Message::count());
    }
}
