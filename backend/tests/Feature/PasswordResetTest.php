<?php

namespace Tests\Feature;

use App\Mail\PasswordResetMail;
use App\Models\Client;
use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();

        $coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => Hash::make('mot-de-passe-coach')]);
        $this->client = $coach->clients()->create([
            'name' => 'Client Test',
            'email' => 'Client@example.com',
            'password' => Hash::make('ancien-mot-de-passe'),
            'status' => 'active',
        ]);
    }

    private function requestLink(string $email = 'client@example.com'): ?string
    {
        $this->postJson('/api/client/forgot-password', ['email' => $email])->assertNoContent();

        $link = null;
        Mail::assertSent(PasswordResetMail::class, function (PasswordResetMail $mail) use (&$link) {
            $link = $mail->resetLink;

            return $mail->hasTo('Client@example.com');
        });

        return basename($link);
    }

    private function login(string $password)
    {
        return $this->postJson('/api/client/login', ['email' => 'client@example.com', 'password' => $password]);
    }

    public function test_client_chooses_a_new_password_and_other_devices_are_logged_out(): void
    {
        $this->client->createToken('workout-app', ['client']);
        $token = $this->requestLink();

        $session = $this->postJson('/api/client/reset-password', ['token' => $token, 'password' => 'nouveau-mot-de-passe'])
            ->assertOk()
            ->assertJsonPath('clientId', $this->client->id)
            ->json('token');

        $this->assertSame(1, $this->client->tokens()->count());
        $this->getJson('/api/client/me', ['Authorization' => 'Bearer '.$session])->assertOk();
        $this->login('ancien-mot-de-passe')->assertStatus(422);
        $this->login('nouveau-mot-de-passe')->assertOk();

        $this->postJson('/api/client/reset-password', ['token' => $token, 'password' => 'encore-un-autre'])->assertStatus(422);
    }

    public function test_link_expires(): void
    {
        $token = $this->requestLink();
        $this->travel(61)->minutes();

        $this->postJson('/api/client/reset-password', ['token' => $token, 'password' => 'nouveau-mot-de-passe'])->assertStatus(422);
        $this->login('ancien-mot-de-passe')->assertOk();
    }

    public function test_unknown_address_gets_the_same_answer_and_no_email(): void
    {
        $this->postJson('/api/client/forgot-password', ['email' => 'inconnu@example.com'])->assertNoContent();

        Mail::assertNothingSent();
        $this->assertDatabaseCount('client_password_resets', 0);
    }

    public function test_repeated_requests_send_one_email_and_are_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/client/forgot-password', ['email' => 'client@example.com'])->assertNoContent();
        }

        Mail::assertSentCount(1);
        $this->postJson('/api/client/forgot-password', ['email' => 'client@example.com'])->assertStatus(429);
    }

    public function test_email_contains_the_link(): void
    {
        $mail = new PasswordResetMail('Client Test', 'espace client', 'https://example.com/nouveau-mot-de-passe/abc', 60);

        $mail->assertSeeInHtml('https://example.com/nouveau-mot-de-passe/abc');
        $mail->assertSeeInHtml('60 minutes');
    }
}
