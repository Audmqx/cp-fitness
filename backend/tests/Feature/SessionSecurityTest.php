<?php

namespace Tests\Feature;

use App\Mail\PasswordResetMail;
use App\Mail\SecurityAlertMail;
use App\Models\Client;
use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class SessionSecurityTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'mot-de-passe-de-test';

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();

        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => self::PASSWORD]);
        $this->client = $this->coach->clients()->create([
            'name' => 'Client Test',
            'email' => 'client@example.com',
            'password' => self::PASSWORD,
            'status' => 'active',
        ]);
    }

    private function api(string $method, string $uri, array $data = [], ?string $token = null): TestResponse
    {
        $this->app['auth']->forgetGuards();

        return $this->json($method, '/api'.$uri, $data, $token ? ['Authorization' => 'Bearer '.$token] : []);
    }

    private function login(string $space): string
    {
        return $this->api('POST', "/{$space}/login", ['email' => "{$space}@example.com", 'password' => self::PASSWORD])
            ->assertOk()->json('token');
    }

    public function test_a_session_ends_after_a_long_absence_only(): void
    {
        foreach (['coach' => 30, 'client' => 90] as $space => $days) {
            $token = $this->login($space);

            // Chaque visite repousse la limite.
            for ($visit = 0; $visit < 2; $visit++) {
                $this->travel($days - 1)->days();
                $this->api('GET', "/{$space}/me", [], $token)->assertOk();
            }

            $this->travel($days + 1)->days();
            $this->api('GET', "/{$space}/me", [], $token)->assertUnauthorized();
        }
    }

    public function test_login_forgets_expired_sessions_and_keeps_the_others(): void
    {
        $this->login('coach');
        $this->travel(20)->days();
        $recent = $this->login('coach');
        $this->travel(11)->days();
        $this->login('coach');

        $this->assertSame(2, $this->coach->tokens()->count());
        $this->api('GET', '/coach/me', [], $recent)->assertOk();
    }

    public function test_coach_is_told_when_the_password_or_the_address_changes(): void
    {
        $token = $this->login('coach');

        $this->api('PUT', '/coach/account', ['name' => 'Autre nom', 'email' => 'coach@example.com'], $token)->assertOk();
        Mail::assertNothingSent();

        $this->api('PUT', '/coach/account/password', ['currentPassword' => self::PASSWORD, 'password' => 'un-nouveau-mot-de-passe'], $token)
            ->assertNoContent();
        Mail::assertSent(SecurityAlertMail::class, fn ($mail) => $mail->hasTo('coach@example.com') && str_contains($mail->change, 'mot de passe de votre espace coach'));

        $this->api('PUT', '/coach/account', ['email' => 'nouvelle@example.com', 'currentPassword' => 'un-nouveau-mot-de-passe'], $token)->assertOk();
        Mail::assertSent(SecurityAlertMail::class, fn ($mail) => $mail->hasTo('coach@example.com') && str_contains($mail->change, 'adresse de connexion'));
        Mail::assertSentCount(2);
    }

    public function test_client_is_told_when_the_password_changes(): void
    {
        $this->api('POST', '/client/forgot-password', ['email' => 'client@example.com'])->assertNoContent();
        $link = Mail::sent(PasswordResetMail::class)->first()->resetLink;

        $this->api('POST', '/client/reset-password', ['token' => basename($link), 'password' => 'un-nouveau-mot-de-passe'])
            ->assertOk()->assertJsonPath('clientId', $this->client->id);

        Mail::assertSent(SecurityAlertMail::class, function (SecurityAlertMail $mail) {
            $mail->assertSeeInHtml('espace client');

            return $mail->hasTo('client@example.com');
        });
    }

    public function test_reset_emails_are_capped_per_account_and_the_last_link_still_works(): void
    {
        for ($i = 0; $i < 8; $i++) {
            $this->api('POST', '/coach/forgot-password', ['email' => 'coach@example.com'])->assertNoContent();
            $this->travel(61)->seconds();
        }

        Mail::assertSentCount(5);
        $last = Mail::sent(PasswordResetMail::class)->last()->resetLink;
        $this->api('POST', '/coach/reset-password', ['token' => basename($last), 'password' => 'un-nouveau-mot-de-passe'])->assertOk();
    }

    public function test_changing_a_client_address_cancels_the_link_sent_to_the_old_one(): void
    {
        $this->api('POST', '/client/forgot-password', ['email' => 'client@example.com'])->assertNoContent();
        $link = Mail::sent(PasswordResetMail::class)->first()->resetLink;

        $this->api('PUT', "/coach/clients/{$this->client->id}", ['email' => 'autre@example.com'], $this->login('coach'))->assertOk();

        $this->api('POST', '/client/reset-password', ['token' => basename($link), 'password' => 'un-nouveau-mot-de-passe'])->assertStatus(422);
    }
}
