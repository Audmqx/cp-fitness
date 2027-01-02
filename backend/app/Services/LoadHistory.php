<?php

namespace App\Services;

use Illuminate\Support\Collection;

/** Charges réellement soulevées, lues dans les séances faites : une courbe par exercice, sans rien saisir à la main. */
class LoadHistory
{
    private const MAX_LINES = 12;

    /**
     * Charge la plus lourde de chaque séance, pour les exercices faits au moins deux fois avec une charge en kilos.
     * Les exercices les plus récents d'abord.
     *
     * @param  Collection  $logs  séances de la plus récente à la plus ancienne
     */
    public static function lines(Collection $logs): array
    {
        $lines = [];

        foreach ($logs as $index => $log) {
            foreach ($log->sets ?? [] as $exercise => $sets) {
                $name = self::name((string) $exercise);
                $loads = array_filter(array_map(fn ($set) => self::kilos($set['load'] ?? null), is_array($sets) ? $sets : []));

                if ($name === '' || $loads === []) {
                    continue;
                }

                $key = mb_strtolower($name);
                $lines[$key]['label'] ??= $name;
                // Un exercice présent dans deux blocs de la séance ne fait qu'un point.
                $heaviest = max($lines[$key]['points'][$index]['value'] ?? 0, ...$loads);
                $lines[$key]['points'][$index] = ['date' => $log->performed_at->toJSON(), 'value' => $heaviest];
            }
        }

        $lines = array_filter($lines, fn ($line) => count($line['points']) > 1);

        return array_map(
            fn ($line) => [...$line, 'points' => array_reverse(array_values($line['points']))],
            array_slice(array_values($lines), 0, self::MAX_LINES),
        );
    }

    /** Sans le repère de superset : « A1 Squat » et « B2 Squat » sont le même exercice. */
    private static function name(string $exercise): string
    {
        return trim(preg_replace('/^[A-Za-z]\d+[\s.:)–-]+(?=.)/u', '', trim($exercise)) ?? $exercise);
    }

    private static function kilos(mixed $load): ?float
    {
        return preg_match('/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i', trim((string) $load), $match) ? (float) str_replace(',', '.', $match[1]) : null;
    }
}
