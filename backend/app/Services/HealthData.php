<?php

namespace App\Services;

use App\Models\Client;
use App\Models\ClientProgram;
use Illuminate\Support\Arr;

/**
 * Données de santé contenues dans le dossier d'un client (article 9 du RGPD) :
 * anamnèse santé, douleurs, bilan postural, allergies, tests physiques, poids, taille, mensurations,
 * résultat du questionnaire de santé, mesures et tests suivis dans le temps, calories et macros du jour, aliments à éviter et semaine type (calculée avec le poids), bilan mensuel (sommeil, énergie…), fatigue et commentaires
 * du suivi hebdo.
 */
class HealthData
{
    /** Colonnes de la fiche client. */
    public const PROFILE_COLUMNS = ['height_cm', 'weight_kg'];

    /** Résultat du questionnaire de santé : jamais modifié avec le profil. */
    private const CHECK_COLUMNS = ['health_check', 'health_checked_on'];

    private const KEYS = ['healthAnamnesis', 'nutritionAnamnesis', 'painPoints', 'postureProtocol', 'measurements', 'wellbeing', 'monthlyMetrics', 'measureLog'];

    /** Remplace les données de santé de $program par celles de $source. */
    public static function replaceWith(array $program, array $source): array
    {
        foreach (self::KEYS as $key) {
            $program[$key] = $source[$key] ?? [];
        }

        $program['physicalTests'] = $source['physicalTests'] ?? ProgramDefaults::emptyData()['physicalTests'];
        $program['nutrition']['macros'] = $source['nutrition']['macros'] ?? ProgramDefaults::emptyData()['nutrition']['macros'];

        $program['nutrition']['exampleDayNeeds'] = $source['nutrition']['exampleDayNeeds'] ?? null;
        $program['nutrition']['week'] = $source['nutrition']['week'] ?? null;

        foreach ($program['weeklyTracking']['weeks'] ?? [] as $index => $week) {
            $stored = $source['weeklyTracking']['weeks'][$index] ?? [];
            $program['weeklyTracking']['weeks'][$index] = [
                ...$week,
                'fatigueScore' => $stored['fatigueScore'] ?? 0,
                'comment' => $stored['comment'] ?? '',
            ];
        }

        return $program;
    }

    /**
     * Client mineur : seules les blessures, douleurs, allergies et la fatigue se notent. Le reste garde sa valeur
     * enregistrée, pour ne rien perdre si l'âge a été mal saisi.
     */
    public static function forMinor(array $program, array $stored): array
    {
        $kept = self::replaceWith($program, $stored);

        $kept['painPoints'] = $program['painPoints'] ?? [];
        $kept['healthAnamnesis']['injuries'] = $program['healthAnamnesis']['injuries'] ?? '';
        $kept['nutritionAnamnesis']['allergies'] = $program['nutritionAnamnesis']['allergies'] ?? [];
        $kept['weeklyTracking'] = $program['weeklyTracking'] ?? [];

        return $kept;
    }

    public static function without(array $program): array
    {
        $program = self::replaceWith($program, ProgramDefaults::emptyData());
        // Sans le poids ni les problèmes notés, une semaine type masquée pour cette raison réapparaîtrait : le coach rechoisit.
        $program['nutrition']['exampleDay'] = null;
        // Conseil « vitamine B12 » (B12_ADVICE, src/lib/nutrition-lists.ts) : il découle des aliments évités.
        $program['nutrition']['rules'] = array_values(array_filter(
            $program['nutrition']['rules'] ?? [],
            fn ($rule) => ! str_starts_with((string) $rule, 'Sans viande ni poisson'),
        ));

        return $program;
    }

    /**
     * Efface les données de santé du dossier, les photos d'évolution, les échanges, les douleurs signalées en séance et ce que le client a écrit librement :
     * un commentaire ou une note a pu parler de sa santé.
     */
    public static function erase(Client $client): void
    {
        $client->forceFill(array_fill_keys([...self::PROFILE_COLUMNS, ...self::CHECK_COLUMNS], null))->save();

        $program = $client->program()->first();

        if ($program) {
            $data = self::without($program->data ?? []);
            $draft = $program->draft === null ? null : Arr::only(self::without($program->workingData()), ClientProgram::DRAFT_KEYS);

            // Rien à effacer (ménage de chaque jour après la fin) : ne pas gêner un écran ouvert pour rien.
            if ($data != $program->data || $draft != $program->draft) {
                $program->update([
                    'data' => $data,
                    'draft' => $draft,
                    // Un écran du coach resté ouvert ne doit pas remettre ce qui vient d'être effacé.
                    'revision' => $program->revision + 1,
                ]);
            }
        }

        Photos::erase($client);
        $client->messages()->delete();
        $client->workoutSessionLogs()->update(['pain_present' => null, 'pain_zone' => null, 'comment' => null]);

        $client->workoutSessionLogs()->select(['id', 'sets'])->lazyById()->each(function ($log) {
            $sets = self::withoutNotes($log->sets ?? []);

            if ($sets !== ($log->sets ?? [])) {
                $log->update(['sets' => $sets]);
            }
        });
    }

    /** Séries d'une séance sans les notes écrites par le client. */
    public static function withoutNotes(array $sets): array
    {
        array_walk_recursive($sets, function (&$value, $key) {
            $value = $key === 'note' ? '' : $value;
        });

        return $sets;
    }
}
