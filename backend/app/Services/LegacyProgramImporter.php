<?php

namespace App\Services;

class LegacyProgramImporter
{
    public function map(array $legacy): array
    {
        return [
            'profile' => $this->mapProfile($legacy),
            'program' => $this->mapProgram($legacy),
        ];
    }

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
            'postureProtocol' => ['mobility' => [], 'muscle' => []],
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
            'weeklyTracking' => [],
            'loadProgress' => [],
            'wellbeing' => [
                'energy' => ['initial' => 0, 'current' => 0],
                'sleep' => ['initial' => 0, 'current' => 0],
                'recovery' => ['initial' => 0, 'current' => 0],
                'motivation' => ['initial' => 0, 'current' => 0],
                'nutrition' => ['initial' => 0, 'current' => 0],
                'hydration' => ['initial' => 0, 'current' => 0],
            ],
            'monthlyMetrics' => [],
            'invoice' => ['lines' => []],
        ];
    }

    private function mapProfile(array $legacy): array
    {
        return [
            'name' => $this->str($legacy, 'cl'),
            'email' => null,
            'phone' => null,
            'sex' => $this->str($legacy, 'sx') ?: null,
            'age' => $this->int($legacy, 'ag'),
            'heightCm' => $this->int($legacy, 'ta'),
            'weightKg' => $this->float($legacy, 'po'),
            'level' => $this->str($legacy, 'nv') ?: null,
            'programDurationWeeks' => $this->parseWeeks($legacy['du'] ?? null),
        ];
    }

    private function mapProgram(array $legacy): array
    {
        return [
            'objectives' => $this->mapObjectives($legacy),
            'measurements' => [
                'waist' => $this->float($legacy, 'cc-taille'),
                'hips' => $this->float($legacy, 'cc-hanches'),
                'bodyFat' => $this->float($legacy, 'cc-mg'),
            ],
            'nutritionAnamnesis' => [
                'diet' => (string) ($legacy['nutAnam']['diet'] ?? ''),
                'allergies' => $this->arr($legacy['nutAnam']['allergies'] ?? []),
                'aversions' => (string) ($legacy['nutAnam']['aversions'] ?? ''),
            ],
            'healthAnamnesis' => [
                'tags' => $this->arr($legacy['anamSante']['tags'] ?? []),
                'history' => (string) ($legacy['anamSante']['antecedents'] ?? ''),
                'medications' => (string) ($legacy['anamSante']['meds'] ?? ''),
                'injuries' => (string) ($legacy['anamSante']['blessures'] ?? ''),
                'smoking' => (string) ($legacy['anamSante']['tabac'] ?? ''),
                'alcohol' => (string) ($legacy['anamSante']['alcool'] ?? ''),
            ],
            'painPoints' => array_map(fn (array $row) => [
                'zone' => (string) ($row['zone'] ?? ''),
                'type' => (string) ($row['type'] ?? ''),
                'intensity' => (string) ($row['intensite'] ?? ''),
                'trigger' => (string) ($row['declencheur'] ?? ''),
            ], $this->arr($legacy['douleurRows'] ?? [])),
            'postureProtocol' => [
                'mobility' => array_map(fn (array $row) => [
                    'movement' => (string) ($row['g'] ?? ''),
                    'joints' => (string) ($row['art'] ?? ''),
                    'side' => (string) ($row['cote'] ?? ''),
                    'score' => (string) ($row['score'] ?? ''),
                    'limitSign' => (string) ($row['lim'] ?? ''),
                    'referenceStandard' => (string) ($row['ref'] ?? ''),
                ], $this->arr($legacy['mobRows'] ?? [])),
                'muscle' => array_map(fn (array $row) => [
                    'muscle' => (string) ($row['n'] ?? ''),
                    'side' => (string) ($row['cote'] ?? ''),
                    'level' => (string) ($row['niveau'] ?? ''),
                ], $this->arr($legacy['muscleRows'] ?? [])),
            ],
            'physicalTests' => [
                'cardio' => array_map(fn (array $row) => [
                    'test' => (string) ($row['test'] ?? ''),
                    'level' => (string) ($row['niveau'] ?? ''),
                    'result' => (string) ($row['resultat'] ?? ''),
                    'interpretation' => (string) ($row['interpretation'] ?? ''),
                ], $this->arr($legacy['cardioRows'] ?? [])),
                'strength' => array_map(fn (array $row) => [
                    'movement' => (string) ($row['g'] ?? ''),
                    'side' => (string) ($row['cote'] ?? ''),
                    'score' => (string) ($row['score'] ?? ''),
                    'limitSign' => (string) ($row['lim'] ?? ''),
                    'referenceStandard' => (string) ($row['ref'] ?? ''),
                ], $this->arr($legacy['forceRows'] ?? [])),
            ],
            'phases' => array_map(fn (array $row) => [
                'label' => (string) ($row['l'] ?? ''),
                'weeks' => (string) ($row['w'] ?? ''),
                'description' => (string) ($row['d'] ?? ''),
                'intensityPct' => (string) ($row['i'] ?? ''),
                'color' => (string) ($row['c'] ?? ''),
            ], $this->arr($legacy['phases'] ?? [])),
            'weeklySchedule' => array_map(fn (array $row) => [
                'day' => (string) ($row['dy'] ?? ''),
                'description' => (string) ($row['ds'] ?? ''),
                'color' => (string) ($row['cl'] ?? ''),
            ], $this->arr($legacy['sched'] ?? [])),
            'sessions' => array_map(fn (array $session) => [
                'id' => (string) ($session['id'] ?? ''),
                'label' => (string) ($session['l'] ?? ''),
                'subtitle' => (string) ($session['s'] ?? ''),
                'blocks' => array_map(fn (array $block) => $this->mapBlock($block), $this->arr($session['blocs'] ?? [])),
            ], $this->arr($legacy['seances'] ?? [])),
            'nutrition' => [
                'macros' => [
                    'kcal' => $this->float($legacy['nutM'] ?? [], 'k') ?? 0,
                    'protein' => $this->float($legacy['nutM'] ?? [], 'p') ?? 0,
                    'carbs' => $this->float($legacy['nutM'] ?? [], 'g') ?? 0,
                    'fat' => $this->float($legacy['nutM'] ?? [], 'l') ?? 0,
                ],
                'meals' => array_map(fn (array $meal) => [
                    'name' => (string) ($meal['n'] ?? ''),
                    'recipe' => '',
                    'items' => array_map(fn (array $item) => [
                        'name' => (string) ($item['n'] ?? ''),
                        'protein' => (float) ($item['p'] ?? 0),
                        'carbs' => (float) ($item['g'] ?? 0),
                        'fat' => (float) ($item['l'] ?? 0),
                    ], $this->arr($meal['items'] ?? [])),
                ], $this->arr($legacy['repas'] ?? [])),
                'rules' => array_map(fn ($rule) => (string) $rule, $this->arr($legacy['nrules'] ?? [])),
                'supplements' => array_map(fn (array $supplement) => [
                    'name' => (string) ($supplement['n'] ?? ''),
                    'dose' => (string) ($supplement['d'] ?? ''),
                    'timing' => (string) ($supplement['m'] ?? ''),
                    'note' => (string) ($supplement['nt'] ?? ''),
                ], $this->arr($legacy['suppls'] ?? [])),
            ],
            'weeklyTracking' => array_values(array_map(fn (array $week, int $index) => [
                'weekIndex' => $index,
                'daysDone' => array_map(fn ($done) => (bool) $done, $this->arr($week['j'] ?? [])),
                'fatigueScore' => (int) ($week['f'] ?? 0),
                'comment' => (string) ($week['c'] ?? ''),
            ], $this->arr($legacy['wkD'] ?? []), array_keys($this->arr($legacy['wkD'] ?? [])))),
            'loadProgress' => array_map(fn (array $row) => [
                'label' => (string) ($row['l'] ?? ''),
                'values' => array_map(fn ($v) => $v === '' || $v === null ? null : $v, $this->arr($row['v'] ?? [])),
                'color' => (string) ($row['c'] ?? ''),
            ], $this->arr($legacy['pRows'] ?? [])),
            'wellbeing' => [
                'energy' => $this->wellbeingScale($legacy, 'energie'),
                'sleep' => $this->wellbeingScale($legacy, 'sommeil'),
                'recovery' => $this->wellbeingScale($legacy, 'recup'),
                'motivation' => $this->wellbeingScale($legacy, 'motiv'),
                'nutrition' => $this->wellbeingScale($legacy, 'nutri'),
                'hydration' => $this->wellbeingScale($legacy, 'hydra'),
            ],
            'monthlyMetrics' => array_map(fn (array $row) => [
                'label' => (string) ($row['l'] ?? ''),
                'start' => (string) ($row['d'] ?? ''),
                'current' => (string) ($row['a'] ?? ''),
                'unit' => (string) ($row['u'] ?? ''),
                'step' => (string) ($row['st'] ?? ''),
                'direction' => $row['dir'] ?? '',
            ], $this->arr($legacy['mtrq'] ?? [])),
            'invoice' => [
                'lines' => array_map(fn (array $line) => [
                    'description' => (string) ($line['d'] ?? ''),
                    'qty' => (float) ($line['q'] ?? 0),
                    'unitPrice' => (float) ($line['u'] ?? 0),
                ], $this->arr($legacy['invL'] ?? [])),
            ],
        ];
    }

    private function mapBlock(array $block): array
    {
        if (! empty($block['tx'])) {
            return [
                'title' => (string) ($block['t'] ?? ''),
                'isText' => true,
                'lines' => array_map(fn ($line) => (string) $line, $this->arr($block['ls'] ?? [])),
            ];
        }

        return [
            'title' => (string) ($block['t'] ?? ''),
            'isText' => false,
            'rows' => array_map(fn (array $row) => [
                'exercise' => (string) ($row['e'] ?? ''),
                'sets' => (string) ($row['sr'] ?? ''),
                'reps' => (string) ($row['rp'] ?? ''),
                'rir' => (string) ($row['ri'] ?? ''),
                'rest' => (string) ($row['rc'] ?? ''),
                'load' => (string) ($row['ch'] ?? ''),
                'note' => (string) ($row['nt'] ?? ''),
                'videoUrl' => (string) ($row['vi'] ?? ''),
            ], $this->arr($block['rows'] ?? [])),
        ];
    }

    private function mapObjectives(array $legacy): array
    {
        $otherDetails = [];

        foreach ([
            'oh' => 'Historique sportif',
            'od' => 'Disponibilités',
            'om' => 'Matériel disponible',
        ] as $key => $label) {
            $value = $this->str($legacy, $key);
            if ($value !== '') {
                $otherDetails[] = $label.' : '.$value;
            }
        }

        return [
            'primary' => $this->str($legacy, 'op'),
            'secondary' => $this->str($legacy, 'os'),
            'constraints' => $this->str($legacy, 'oc'),
            'healthNotes' => '',
            'otherDetails' => implode("\n", $otherDetails),
            'motivation' => '',
        ];
    }

    private function wellbeingScale(array $legacy, string $key): array
    {
        $scale = $legacy['sData'][$key] ?? [];

        return [
            'initial' => (int) ($scale['i'] ?? 0),
            'current' => (int) ($scale['c'] ?? 0),
        ];
    }

    private function parseWeeks(mixed $value): ?int
    {
        if ($value === null) {
            return null;
        }

        if (preg_match('/(\d+)/', (string) $value, $matches)) {
            return (int) $matches[1];
        }

        return null;
    }

    private function str(array $legacy, string $key): string
    {
        return isset($legacy[$key]) ? (string) $legacy[$key] : '';
    }

    private function int(array $legacy, string $key): ?int
    {
        if (! isset($legacy[$key]) || $legacy[$key] === '') {
            return null;
        }

        return (int) $legacy[$key];
    }

    private function float(array $legacy, string $key): ?float
    {
        if (! isset($legacy[$key]) || $legacy[$key] === '') {
            return null;
        }

        return (float) $legacy[$key];
    }

    private function arr(mixed $value): array
    {
        return is_array($value) ? $value : [];
    }
}
