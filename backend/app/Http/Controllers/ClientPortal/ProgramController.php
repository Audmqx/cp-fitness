<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;

class ProgramController extends Controller
{
    private const RECENT_LOGS = 60;

    public function show(Request $request)
    {
        $client = $request->user();
        $data = optional($client->program)->data ?? [];

        return response()->json([
            'client' => ['name' => $client->name],
            'coach' => ['name' => $client->coach->name, 'phone' => $client->coach->phone],
            'sessions' => $data['sessions'] ?? [],
            // Liste volontairement fermée : le reste du dossier (santé, bilans) reste chez le coach.
            'phases' => $data['phases'] ?? [],
            'weeklySchedule' => $data['weeklySchedule'] ?? [],
            'nutrition' => [
                'macros' => $data['nutrition']['macros'] ?? null,
                'meals' => $data['nutrition']['meals'] ?? [],
                'rules' => $data['nutrition']['rules'] ?? [],
                'supplements' => $data['nutrition']['supplements'] ?? [],
                'exampleDay' => $this->exampleDay($client, $data),
            ],
            'loadProgress' => $data['loadProgress'] ?? [],
            'lastPerformances' => $this->lastPerformances($client),
        ]);
    }

    /** Objectif de la journée type choisi par le coach. Jamais pour un mineur, ni sans âge : les quantités sont pour des adultes. */
    private function exampleDay(Client $client, array $data): ?string
    {
        $goal = $data['nutrition']['exampleDay'] ?? null;

        return (int) $client->age >= 18 && in_array($goal, ['perte', 'masse'], true) ? $goal : null;
    }

    /** Dernières séries réalisées pour chaque exercice, cherchées dans les séances récentes. */
    private function lastPerformances(Client $client): array
    {
        $performances = [];

        $logs = $client->workoutSessionLogs()
            ->orderByDesc('performed_at')
            ->orderByDesc('id')
            ->limit(self::RECENT_LOGS)
            ->get(['id', 'performed_at', 'sets']);

        foreach ($logs as $log) {
            foreach ($log->sets ?? [] as $exercise => $sets) {
                $performances[$exercise] ??= [
                    'exercise' => (string) $exercise,
                    'performedAt' => $log->performed_at->toJSON(),
                    'sets' => $sets,
                ];
            }
        }

        return array_values($performances);
    }
}
