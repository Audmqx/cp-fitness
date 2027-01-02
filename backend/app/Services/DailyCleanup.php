<?php

namespace App\Services;

use App\Models\Message;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;

/** Pas de tâche planifiée sur le serveur : ménage après la première page demandée du jour, par n'importe quel visiteur. */
class DailyCleanup
{
    public const CACHE_KEY = 'daily-cleanup';

    /** Copies de la base faites avant chaque mise à jour du site (scripts/backup-database.sh). */
    public const KEEP_BACKUP_DAYS = 30;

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
        rescue(fn () => self::oldBackups());
    }

    private static function oldBackups(): void
    {
        foreach (File::glob(storage_path('backups/*')) as $path) {
            if (File::lastModified($path) < now()->subDays(self::KEEP_BACKUP_DAYS)->getTimestamp()) {
                File::delete($path);
            }
        }
    }
}
