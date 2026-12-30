<?php

namespace App\Models\Concerns;

/**
 * Connexion fermée après INACTIVITY_DAYS jours sans utilisation. Chaque visite repousse la limite.
 */
trait HasInactivityLimit
{
    /** Ouvre une connexion sur un appareil et oublie celles qui ont expiré. */
    public function openSession(string $name, string $ability): string
    {
        $limit = now()->subDays(static::INACTIVITY_DAYS);
        $this->tokens()->whereRaw('coalesce(last_used_at, created_at) < ?', [$limit])->delete();

        return $this->createToken($name, [$ability])->plainTextToken;
    }
}
