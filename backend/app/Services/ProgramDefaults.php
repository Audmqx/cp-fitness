<?php

namespace App\Services;

/** Contenu de départ du dossier d’un nouveau client. */
class ProgramDefaults
{
    public static function emptyData(): array
    {
        return [
            'objectives' => [
                'primary' => '',
                'secondary' => '',
                'constraints' => '',
                'healthNotes' => '',
                'otherDetails' => '',
                'motivation' => '',
            ],
            'measurements' => ['waist' => null, 'hips' => null, 'bodyFat' => null],
            'metabolism' => ['activityPro' => 'bureau', 'activitySport' => 's34', 'activityNeat' => 'n0'],
            'nutritionAnamnesis' => ['diet' => '', 'allergies' => [], 'aversions' => ''],
            'healthAnamnesis' => [
                'tags' => [],
                'history' => '',
                'medications' => '',
                'injuries' => '',
                'smoking' => '',
                'alcohol' => '',
            ],
            'painPoints' => [],
            'postureProtocol' => [
                'frontView' => '',
                'sideView' => '',
                'backView' => '',
                'observation' => '',
                'mobility' => [],
                'muscle' => [],
                'attentionNotes' => '',
            ],
            'physicalTests' => ['cardio' => [], 'strength' => []],
            'phases' => [],
            'weeklySchedule' => [],
            'sessions' => [],
            'nutrition' => [
                'macros' => ['kcal' => 0, 'protein' => 0, 'carbs' => 0, 'fat' => 0],
                'meals' => [],
                'rules' => [],
                'supplements' => [],
            ],
            'weeklyTracking' => [
                'dayLabels' => ['Lundi A', 'Mercredi B', 'Vendredi C'],
                'weeks' => [],
            ],
            'loadProgress' => [],
            'wellbeing' => [
                'energie' => ['initial' => 5, 'current' => 5],
                'sommeil' => ['initial' => 5, 'current' => 5],
                'recup' => ['initial' => 5, 'current' => 5],
                'motiv' => ['initial' => 5, 'current' => 5],
                'nutri' => ['initial' => 5, 'current' => 5],
                'hydra' => ['initial' => 5, 'current' => 5],
            ],
            'monthlyMetrics' => [],
            'invoice' => [
                'number' => '',
                'date' => '',
                'type' => 'Devis',
                'validity' => '30 jours',
                'provider' => '',
                'client' => '',
                'notes' => '',
                'tvaPercent' => 0,
                'lines' => [],
            ],
        ];
    }
}
