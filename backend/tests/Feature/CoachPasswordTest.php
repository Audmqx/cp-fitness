<?php

namespace Tests\Feature;

use App\Mail\PasswordResetMail;
use App\Models\Coach;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class CoachPasswordTest extends TestCase
{
    use RefreshDatabase;

    private const OLD = 'ancien-mot-de-passe';

    private const NEW = 'nouveau-mot-de-passe';

    private Coach $coach;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();

        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'Coach@example.com', 'password' => self::OLD]);
    }

    private function api(string $method, string $uri, array $data = [], ?string $token = null): TestResponse
    {
        $this->app['auth']->forgetGuards();

        return $this->json($method, '/api/coach'.$uri, $data, $token ? ['Authorization' => 'Bearer '.$token] : []);
    }

    private function login(string $password): TestResponse
    {
        return $this->api('POST', '/login', ['email' => 'coach@example.com', 'password' => $password]);
    }

    private function requestLink(): string
    {
        $this->api('POST', '/forgot-password', ['email' => 'coach@example.com'])->assertNoContent();

        $link = '';
        Mail::assertSent(PasswordResetMail::class, function (PasswordResetMail $mail) use (&$link) {
            $link = $mail->resetLink;

            return $mail->hasTo('Coach@example.com');
        });
        $this->assertStringContainsString('/admin/nouveau-mot-de-passe/', $link);

        return basename($link);
    }

    public function test_changing_password_keeps_this_device_and_logs_out_the_others(): void
    {
        $here = $this->login(self::OLD)->json('token');
        $elsewhere = $this->login(self::OLD)->json('token');
        $pendingLink = $this->requestLink();

        $this->api('PUT', '/account/password', ['currentPassword' => self::OLD, 'password' => self::NEW], $here)->assertNoContent();

        $this->api('GET', '/me', [], $here)->assertOk();
        $this->api('GET', '/me', [], $elsewhere)->assertUnauthorized();
        $this->login(self::OLD)->assertStatus(422);
        $this->login(self::NEW)->assertOk();
        $this->api('POST', '/reset-password', ['token' => $pendingLink, 'password' => 'encore-un-autre-mdp'])->assertStatus(422);
    }

    public function test_current_password_is_required_and_guesses_are_limited(): void
    {
        $token = $this->login(self::OLD)->json('token');
        $this->api('PUT', '/account/password', ['currentPassword' => self::OLD, 'password' => 'trop-court'], $token)
            ->assertJsonValidationErrors('password');

        for ($i = 0; $i < 4; $i++) {
            $this->api('PUT', '/account/password', ['currentPassword' => 'faux', 'password' => self::NEW], $token)
                ->assertJsonValidationErrors('currentPassword');
        }
        $this->api('PUT', '/account/password', ['currentPassword' => self::OLD, 'password' => self::NEW], $token)->assertStatus(429);
        $this->login(self::OLD)->assertOk();
    }

    public function test_password_with_a_trailing_space_is_accepted_as_current_password(): void
    {
        $this->coach->update(['password' => 'quatre mots sans rapport ']);
        $token = $this->login('quatre mots sans rapport ')->assertOk()->json('token');

        $this->api('PUT', '/account/password', ['currentPassword' => 'quatre mots sans rapport ', 'password' => self::NEW], $token)
            ->assertNoContent();
    }

    public function test_seeding_again_never_creates_a_second_coach(): void
    {
        config(['coach.seed_password' => self::OLD]);
        $this->seed();

        $this->assertDatabaseCount('coach', 1);
    }

    public function test_changing_email_requires_the_current_password(): void
    {
        $token = $this->login(self::OLD)->json('token');
        $pendingLink = $this->requestLink();

        $this->api('PUT', '/account', ['email' => 'autre@example.com'], $token)->assertJsonValidationErrors('currentPassword');
        $this->api('PUT', '/account', ['name' => 'Charles', 'email' => 'Coach@example.com'], $token)->assertOk();
        $this->api('PUT', '/account', ['email' => 'autre@example.com', 'currentPassword' => self::OLD], $token)
            ->assertOk()
            ->assertJsonPath('email', 'autre@example.com');

        // Le lien envoyé à l'ancienne adresse ne marche plus, la nouvelle sert à se connecter.
        $this->api('POST', '/reset-password', ['token' => $pendingLink, 'password' => self::NEW])->assertStatus(422);
        $this->api('POST', '/login', ['email' => 'autre@example.com', 'password' => self::OLD])->assertOk();
        $this->login(self::OLD)->assertStatus(422);
    }

    public function test_forgotten_password_link_works_once_and_logs_out_every_device(): void
    {
        $before = $this->login(self::OLD)->json('token');
        $link = $this->requestLink();

        $session = $this->api('POST', '/reset-password', ['token' => $link, 'password' => self::NEW])->assertOk()->json('token');

        $this->api('GET', '/me', [], $session)->assertOk();
        $this->api('GET', '/me', [], $before)->assertUnauthorized();
        $this->login(self::NEW)->assertOk();
        $this->api('POST', '/reset-password', ['token' => $link, 'password' => 'encore-un-autre-mdp'])->assertStatus(422);
    }

    public function test_forgotten_password_link_expires_and_never_opens_the_other_space(): void
    {
        $link = $this->requestLink();

        $this->postJson('/api/client/reset-password', ['token' => $link, 'password' => self::NEW])->assertStatus(422);

        $this->travel(61)->minutes();
        $this->api('POST', '/reset-password', ['token' => $link, 'password' => self::NEW])->assertStatus(422);
        $this->login(self::OLD)->assertOk();
    }

    public function test_unknown_address_gets_the_same_answer_and_no_email(): void
    {
        $this->api('POST', '/forgot-password', ['email' => 'inconnu@example.com'])->assertNoContent();

        Mail::assertNothingSent();
    }

    public function test_client_reusing_an_invitation_is_logged_out_elsewhere(): void
    {
        $client = $this->coach->clients()->create([
            'name' => 'Client Test', 'email' => 'client@example.com', 'password' => self::OLD, 'status' => 'active',
            'invite_token' => 'renvoyee', 'invited_at' => now(),
        ]);
        $client->createToken('workout-app', ['client']);

        $this->postJson('/api/client/activate', ['token' => 'renvoyee', 'password' => self::NEW])->assertOk();

        $this->assertSame(1, $client->tokens()->count());
    }
}
