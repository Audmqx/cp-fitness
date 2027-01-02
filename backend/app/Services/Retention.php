<?php

namespace App\Services;

use App\Models\Client;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/** Durées promises dans la politique de confidentialité (src/pages/PrivacyPage.tsx), comptées depuis la date de fin. */
class Retention
{
    public const HEALTH_MONTHS = 3;

    public const ACCOUNT_MONTHS = 12;

    /** Bilan sans suite : fiche entière. */
    public const NO_FOLLOW_UP_MONTHS = 3;

    /** Date de fin la plus ancienne acceptée : une faute de frappe ne doit jamais tout effacer le jour même. */
    public const OLDEST_END_DAYS = 80;

    public static function clean(): void
    {
        foreach (self::accountsToDelete()->pluck('id') as $id) {
            rescue(fn () => DB::transaction(function () use ($id) {
                // Relu sous verrou : le coach vient peut-être de changer la date.
                if ($client = self::accountsToDelete()->lockForUpdate()->find($id)) {
                    self::delete($client);
                }
            }));
        }

        foreach (self::healthToErase()->pluck('id') as $id) {
            rescue(fn () => DB::transaction(function () use ($id) {
                if ($client = self::healthToErase()->lockForUpdate()->find($id)) {
                    // Sans toucher `updated_at`, qui classe la liste du coach.
                    Client::withoutTimestamps(fn () => HealthData::erase($client));
                }
            }));
        }
    }

    /** La base efface les lignes liées ; les fichiers et les connexions, non. */
    public static function delete(Client $client): void
    {
        Photos::erase($client);
        $client->tokens()->delete();
        $client->delete();
    }

    private static function accountsToDelete(): Builder
    {
        return Client::where(fn ($query) => $query
            ->where(fn ($any) => $any->where('no_follow_up', true)->where('coaching_ended_on', '<', self::limit(self::NO_FOLLOW_UP_MONTHS)))
            ->orWhere('coaching_ended_on', '<', self::limit(self::ACCOUNT_MONTHS)));
    }

    private static function healthToErase(): Builder
    {
        return Client::where('coaching_ended_on', '<', self::limit(self::HEALTH_MONTHS));
    }

    private static function limit(int $months): string
    {
        return today('Europe/Paris')->subMonthsNoOverflow($months)->toDateString();
    }
}
