<?php

namespace App\Services;

use App\Models\Message;
use Illuminate\Support\Facades\Cache;

/** Pas de tâche planifiée sur le serveur : ménage après la première page demandée du jour, par n'importe quel visiteur. */
class DailyCleanup
{
    public const CACHE_KEY = 'daily-cleanup';

    public static function afterResponse(): void
    {
        defer(fn () => rescue(function () {
            if (Cache::add(self::CACHE_KEY, true, now()->addDay())) {
                self::run();
            }
        }));
    }

    public static function run(): void
    {
        rescue(fn () => Retention::clean());
        rescue(fn () => Photos::clean());
        rescue(fn () => Message::purgeOld());
    }
}
