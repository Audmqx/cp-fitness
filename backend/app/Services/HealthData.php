<?php

namespace App\Services;

use App\Models\Client;

/**
 * Données de santé contenues dans le dossier d'un client (article 9 du RGPD) :
 * anamnèse santé, douleurs, bilan postural, allergies, masse grasse, bien-être (sommeil, énergie…),
 * fatigue et commentaires du suivi hebdo.
 */
class HealthData
{
    private const KEYS = ['healthAnamnesis', 'painPoints', 'postureProtocol', 'wellbeing'];

    /** Remplace les données de santé de $program par celles de $source. */
    public static function replaceWith(array $program, array $source): array
    {
        foreach (self::KEYS as $key) {
            $program[$key] = $source[$key] ?? [];
        }

        $program['nutritionAnamnesis']['allergies'] = $source['nutritionAnamnesis']['allergies'] ?? [];
        $program['measurements']['bodyFat'] = $source['measurements']['bodyFat'] ?? null;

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

    public static function without(array $program): array
    {
        return self::replaceWith($program, ProgramDefaults::emptyData());
    }

    /**
     * Efface les données de santé du dossier, les douleurs signalées en séance et ce que le client a écrit librement :
     * un commentaire ou une note a pu parler de sa santé.
     */
    public static function erase(Client $client): void
    {
        $program = $client->program()->first();

        if ($program) {
            $program->update(['data' => self::without($program->data ?? [])]);
        }

        $client->workoutSessionLogs()->update(['pain_present' => false, 'pain_zone' => null, 'comment' => null]);

        $client->workoutSessionLogs()->select(['id', 'sets'])->lazyById()->each(function ($log) {
            $sets = $log->sets ?? [];
            array_walk_recursive($sets, function (&$value, $key) {
                $value = $key === 'note' ? '' : $value;
            });

            if ($sets !== ($log->sets ?? [])) {
                $log->update(['sets' => $sets]);
            }
        });
    }
}
