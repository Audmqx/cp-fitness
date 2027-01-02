<?php

namespace App\Services;

use App\Models\Client;
use App\Models\PhotoConsent;
use App\Models\ProgressPhoto;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Photos d'évolution : seul endroit qui dit qui peut les voir, qui écrit et qui efface les fichiers.
 * Les fichiers sont chiffrés, sur un disque sans adresse web.
 */
class Photos
{
    /** Après la fin de l'accompagnement, ou sans visite du client. */
    public const KEEP_AFTER_MONTHS = 3;

    /** Trois vues par mois pendant 24 mois, avec de la marge : protège la place sur le serveur. */
    public const MAX_PER_CLIENT = 150;

    /** Proposé à ce client : âge connu, majeur, et ouvert par le coach. Un âge vide ferme tout. */
    public static function offered(Client $client): bool
    {
        return $client->photos && is_numeric($client->age) && $client->age >= 18;
    }

    /** Pourquoi rien ne se voit ni ne s'ajoute, ou null. Supprimer et retirer son accord restent toujours possibles. */
    public static function closed(Client $client): ?string
    {
        return match (true) {
            ! is_numeric($client->age) || $client->age < 18 => 'age',
            ! $client->photos => 'coach',
            ! $client->hasHealthConsent() => 'health',
            self::consent($client)['status'] !== 'granted' => 'consent',
            default => null,
        };
    }

    public static function consent(Client $client): array
    {
        $last = $client->photoConsents()->latest('id')->first();

        if ($last?->granted) {
            $outdated = $last->text_version !== PhotoConsent::TEXT_VERSION
                // Un refus santé donné depuis vaut aussi pour les photos : la question est reposée.
                || $client->healthConsents()->where('granted', false)->where('created_at', '>=', $last->created_at)->exists();
            $last = $outdated ? null : $last;
        }

        return [
            'status' => $last === null ? 'pending' : ($last->granted ? 'granted' : 'refused'),
            'answeredAt' => $last?->created_at?->toJSON(),
        ];
    }

    public static function ended(Client $client): bool
    {
        return $client->coaching_ended_on !== null && $client->coaching_ended_on->lte(today());
    }

    /** Photos à montrer : jamais une photo dont le délai est passé, même si le ménage n'est pas encore fait. */
    public static function visible(Client $client): Collection
    {
        if (self::closed($client) !== null) {
            return collect();
        }

        $expired = self::expired()->where('client_id', $client->id)->pluck('id');

        return $client->progressPhotos()->whereKeyNot($expired)->orderBy('taken_on')->orderBy('id')->get();
    }

    public static function list(Client $client): array
    {
        $closed = self::closed($client);

        return [
            'closed' => $closed,
            'canAdd' => $closed === null && ! self::ended($client),
            'consent' => self::consent($client),
            // Il reste des photos, même si elles ne se montrent pas : le client doit pouvoir les effacer.
            'hasPhotos' => $client->progressPhotos()->exists(),
            'photos' => self::visible($client)->map->toApiArray()->values(),
        ];
    }

    /** À appeler avec la fiche client verrouillée. Une photo de même date et même vue est remplacée. */
    public static function add(Client $client, string $takenOn, string $view, string $jpeg): void
    {
        $path = Str::random(40);
        self::disk()->put($path, Crypt::encryptString($jpeg));

        self::delete($client->progressPhotos()->whereDate('taken_on', $takenOn)->where('view', $view)->get());
        $client->progressPhotos()->create(['taken_on' => $takenOn, 'view' => $view, 'path' => $path]);
    }

    /** Image à afficher, sans copie gardée par le navigateur. */
    public static function response(Client $client, int $id)
    {
        $photo = self::visible($client)->firstWhere('id', $id);
        $content = $photo && self::disk()->exists($photo->path) ? self::disk()->get($photo->path) : null;
        abort_if($content === null, 404);

        return response(Crypt::decryptString($content), 200, [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'no-store, private',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public static function erase(Client $client): void
    {
        self::delete($client->progressPhotos()->get());
    }

    /** Un fichier qui résiste n'a plus de ligne en base : le ménage suivant réessaie. */
    public static function delete(iterable $photos): void
    {
        $photos = collect($photos);
        ProgressPhoto::whereKey($photos->pluck('id'))->delete();
        $paths = $photos->pluck('path');

        DB::afterCommit(function () use ($paths) {
            foreach ($paths as $path) {
                rescue(fn () => self::disk()->delete($path));
            }
        });
    }

    /** Pas de tâche planifiée sur le serveur : ménage après la première page demandée du jour, par un client ou le coach. */
    public static function cleanDaily(): void
    {
        defer(fn () => rescue(function () {
            if (Cache::add('photos-cleaned', true, now()->addDay())) {
                self::clean();
            }
        }));
    }

    public static function clean(): void
    {
        self::delete(self::expired()->get());

        // Fichiers sans ligne en base. Une heure de marge : un ajout est peut-être en cours.
        $known = ProgressPhoto::pluck('path')->flip();
        foreach (self::disk()->files() as $path) {
            if (! $known->has($path) && self::disk()->lastModified($path) < time() - 3600) {
                rescue(fn () => self::disk()->delete($path));
            }
        }
    }

    /** Délai passé, ou client qui n'y a plus droit. */
    private static function expired(): Builder
    {
        $limit = now()->subMonthsNoOverflow(self::KEEP_AFTER_MONTHS);

        return ProgressPhoto::where(fn ($query) => $query
            ->where('created_at', '<', now()->subMonthsNoOverflow(ProgressPhoto::KEEP_MONTHS))
            ->orWhereHas('client', fn ($client) => $client->where(fn ($any) => $any
                ->where('coaching_ended_on', '<', $limit->toDateString())
                ->orWhere('last_seen_at', '<', $limit)
                ->orWhere('photos', false)
                ->orWhereNull('age')
                ->orWhere('age', '<', 18))));
    }

    private static function disk(): Filesystem
    {
        return Storage::disk('photos');
    }
}
