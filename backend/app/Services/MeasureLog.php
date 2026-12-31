<?php

namespace App\Services;

/** Mesures et tests suivis dans le temps, tels que le client les voit dans « Mon suivi ». */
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
}
