<?php

namespace App\Services;

use App\Mail\PasswordResetMail;
use App\Models\Client;
use App\Models\Coach;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Throwable;

/**
 * Liens « mot de passe oublié » : valables 60 minutes, une seule fois, un seul à la fois par compte.
 */
class PasswordResetLinks
{
    public const EXPIRES_IN_MINUTES = 60;

    /** Au-delà, rien n'est envoyé : le dernier lien reçu reste valable. */
    public const MAX_PER_HOUR = 5;

    private function __construct(
        private string $table,
        private string $ownerColumn,
        private string $space,
        private string $path,
    ) {}

    public static function forClients(): self
    {
        return new self('client_password_resets', 'client_id', 'espace client', '/nouveau-mot-de-passe/');
    }

    public static function forCoach(): self
    {
        return new self('coach_password_resets', 'coach_id', 'espace coach', '/admin/nouveau-mot-de-passe/');
    }

    public function send(Client|Coach $owner): void
    {
        if ($this->of($owner)->where('created_at', '>', now()->subMinute())->exists()) {
            return;
        }

        $limiterKey = $this->table.'|'.$owner->id;
        if (RateLimiter::tooManyAttempts($limiterKey, self::MAX_PER_HOUR)) {
            return;
        }

        $token = Str::random(64);

        try {
            DB::table($this->table)->updateOrInsert(
                [$this->ownerColumn => $owner->id],
                ['token_hash' => hash('sha256', $token), 'created_at' => now()],
            );

            Mail::to($owner->email)->send(new PasswordResetMail(
                name: $owner->name,
                space: $this->space,
                resetLink: rtrim(config('app.frontend_url'), '/').$this->path.$token,
                expiresInMinutes: self::EXPIRES_IN_MINUTES,
            ));
            RateLimiter::hit($limiterKey, 3600);
        } catch (Throwable $exception) {
            // Permet de redemander un lien tout de suite.
            $this->forget($owner);
            Log::warning('Password reset email failed to send.', [
                $this->ownerColumn => $owner->id,
                'exception' => $exception->getMessage(),
            ]);
        }
    }

    /** Utilise le lien et renvoie l'identifiant du compte, ou `null` s'il est expiré ou déjà utilisé. À appeler dans une transaction. */
    public function consume(string $token): ?int
    {
        $row = DB::table($this->table)
            ->where('token_hash', hash('sha256', $token))
            ->where('created_at', '>=', now()->subMinutes(self::EXPIRES_IN_MINUTES))
            ->lockForUpdate()
            ->first();

        if (! $row) {
            return null;
        }

        $ownerId = $row->{$this->ownerColumn};
        DB::table($this->table)->where($this->ownerColumn, $ownerId)->delete();

        return $ownerId;
    }

    /** Annule le lien en attente. */
    public function forget(Client|Coach $owner): void
    {
        $this->of($owner)->delete();
    }

    private function of(Client|Coach $owner): Builder
    {
        return DB::table($this->table)->where($this->ownerColumn, $owner->id);
    }
}
