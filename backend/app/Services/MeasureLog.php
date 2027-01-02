<?php

namespace App\Services;

/** Mesures, tests et ressenti suivis dans le temps. */
class MeasureLog
{
    /** Sans les mesures que le coach garde pour lui, ni les relevés qui deviennent vides. */
    public static function forClient(array $log): array
    {
        $metrics = [];

        foreach ($log['metrics'] ?? [] as $metric) {
            if (! ($metric['hidden'] ?? false)) {
                unset($metric['hidden']);
                $metrics[$metric['id']] = $metric;
            }
        }

        $records = [];

        foreach ($log['records'] ?? [] as $record) {
            $values = array_filter(array_intersect_key($record['values'] ?? [], $metrics), fn ($value) => $value !== null);

            if ($values !== []) {
                $records[] = ['date' => $record['date'] ?? '', 'values' => $values];
            }
        }

        return ['metrics' => array_values($metrics), 'records' => $records];
    }

    /**
     * Poids du relevé daté le plus récent qui en contient un, s'il est plausible.
     *
     * @return array{date: string, value: float}|null
     */
    public static function latestWeight(array $log): ?array
    {
        $weights = [];
        // Une date future est une faute de frappe ; un jour de marge pour le fuseau horaire.
        $limit = now()->addDay()->toDateString();

        foreach ($log['records'] ?? [] as $record) {
            $weight = $record['values']['weight'] ?? null;

            if (($record['date'] ?? null) && $record['date'] <= $limit && is_numeric($weight) && $weight >= 20 && $weight <= 400) {
                // Deux relevés le même jour : le dernier ajouté est en tête de liste.
                $weights[$record['date']] ??= (float) $weight;
            }
        }

        ksort($weights);

        return $weights === [] ? null : ['date' => array_key_last($weights), 'value' => end($weights)];
    }
}
