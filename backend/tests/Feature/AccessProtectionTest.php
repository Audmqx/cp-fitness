<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Services\LegacyProgramImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

/**
 * Essais de mot de passe répétés, durée des invitations, et réglages d'activité du dossier.
 */
class AccessProtectionTest extends TestCase
{
    use RefreshDatabase;

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();

        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'bon-mot-de-passe']);
        $this->client = $this->coach->clients()->create([
            'name' => 'Client Test',
            'email' => 'client@example.com',
            'password' => 'bon-mot-de-passe',
            'status' => 'active',
        ]);
    }

    private function login(string $space, string $email, string $password, string $ip = '192.0.2.1')
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->postJson("/api/{$space}/login", ['email' => $email, 'password' => $password]);
    }

    #[TestWith(['coach', 'coach@example.com'])]
    #[TestWith(['client', 'client@example.com'])]
    public function test_repeated_wrong_passwords_are_blocked_then_released(string $space, string $email): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->login($space, $email, 'faux')->assertStatus(422);
        }

        // Changer les majuscules ne contourne pas la limite, et le bon mot de passe attend aussi.
        $this->login($space, strtoupper($email), 'faux')->assertStatus(429)->assertHeader('Retry-After');
        $this->login($space, $email, 'bon-mot-de-passe')->assertStatus(429);

        // Écrire l'adresse autrement non plus.
        $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.1'])
            ->postJson("/api/{$space}/logi%6E", ['email' => $email, 'password' => 'faux'])
            ->assertStatus(429);

        // Un inconnu ne bloque pas le vrai propriétaire, connecté d'ailleurs.
        $this->login($space, $email, 'bon-mot-de-passe', '192.0.2.2')->assertOk();

        $this->travel(61)->seconds();
        $this->login($space, $email, 'bon-mot-de-passe')->assertOk();
    }

    public function test_slow_guessing_is_blocked_for_the_hour(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->login('coach', 'coach@example.com', 'faux')->assertStatus(422);
            $this->travel(20)->seconds();
        }

        $this->travel(61)->seconds();
        $this->login('coach', 'coach@example.com', 'faux')->assertStatus(429);
    }

    public function test_trying_many_accounts_from_one_place_is_blocked(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->login('client', "inconnu{$i}@example.com", 'faux')->assertStatus(422);
        }

        $this->login('client', 'client@example.com', 'faux')->assertStatus(429);
    }

    public function test_malformed_email_does_not_crash_the_limiter(): void
    {
        $this->postJson('/api/coach/login', ['email' => ['x'], 'password' => 'faux'])->assertStatus(422);
    }

    public function test_invitation_expires_after_fourteen_days_and_can_be_resent(): void
    {
        $this->client->update(['status' => 'invited', 'invite_token' => 'ancien', 'invited_at' => now()]);

        $this->travel(15)->days();
        $this->postJson('/api/client/activate', ['token' => 'ancien', 'password' => 'nouveau-mdp'])->assertStatus(422);

        Sanctum::actingAs($this->coach, ['coach']);
        $link = $this->postJson("/api/coach/clients/{$this->client->id}/invite/resend")->assertOk()->json('inviteLink');

        $this->travel(13)->days();
        $this->postJson('/api/client/activate', ['token' => basename($link), 'password' => 'nouveau-mdp'])->assertOk();
    }

    public function test_activity_levels_are_saved_with_the_program(): void
    {
        Sanctum::actingAs($this->coach, ['coach']);
        $levels = ['activityPro' => 'debout', 'activitySport' => 's56', 'activityNeat' => 'n2'];
        $program = ['metabolism' => $levels] + LegacyProgramImporter::emptyData();
        $url = "/api/coach/clients/{$this->client->id}";

        $this->putJson("{$url}/program", $program)->assertOk()->assertJsonPath('metabolism', $levels);
        $this->getJson($url)->assertOk()->assertJsonPath('program.metabolism', $levels);

        unset($program['metabolism']);
        $this->putJson("{$url}/program", $program)->assertOk()->assertJsonPath('metabolism', $levels);
        $this->getJson($url)->assertOk()->assertJsonPath('program.metabolism', $levels);
    }
}
