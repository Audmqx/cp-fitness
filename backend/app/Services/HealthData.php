<?php

namespace App\Services;

use App\Models\Client;

/**
 * Données de santé contenues dans le dossier d'un client (article 9 du RGPD) :
 * anamnèse santé, douleurs, bilan postural et allergies.
 */
class HealthData
{
    private const KEYS = ['healthAnamnesis', 'painPoints', 'postureProtocol'];

    /** Remplace les données de santé de $program par celles de $source. */
    public static function replaceWith(array $program, array $source): array
    {
        foreach (self::KEYS as $key) {
            $program[$key] = $source[$key] ?? [];
        }

        $program['nutritionAnamnesis']['allergies'] = $source['nutritionAnamnesis']['allergies'] ?? [];

        return $program;
    }

    public static function without(array $program): array
    {
        return self::replaceWith($program, LegacyProgramImporter::emptyData());
    }

    /** Efface les données de santé du dossier et les douleurs signalées en séance. */
    public static function erase(Client $client): void
    {
        $program = $client->program()->first();

        if ($program) {
            $program->update(['data' => self::without($program->data ?? [])]);
        }

        $client->workoutSessionLogs()->update(['pain_present' => false, 'pain_zone' => null]);
    }
}
