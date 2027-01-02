<?php

namespace App\Http\Middleware;

use App\Models\Client;
use App\Services\Photos;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureClient
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() instanceof Client) {
            abort(403, 'Client account required.');
        }

        $this->noteVisit($request->user());
        Photos::cleanDaily();

        return $next($request);
    }

    /** Une fois par jour au plus : sert à effacer les photos d'un client qui ne vient plus. */
    private function noteVisit(Client $client): void
    {
        // Noté seulement si la partie photos est ouverte : cette date ne sert à rien d'autre.
        if (! Photos::offered($client)) {
            return;
        }

        $last = $client->last_seen_at;

        if ($last !== null && $last->isSameDay(now())) {
            return;
        }

        // De retour après le délai : ses photos devaient déjà être effacées.
        if ($last !== null && $last->lt(now()->subMonthsNoOverflow(Photos::KEEP_AFTER_MONTHS))) {
            Photos::erase($client);
        }

        // Sans toucher `updated_at`, qui classe la liste du coach.
        $client->last_seen_at = now();
        Client::withoutTimestamps(fn () => $client->saveQuietly());
    }
}
