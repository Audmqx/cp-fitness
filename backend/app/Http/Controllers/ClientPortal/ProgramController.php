<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\LoadHistory;
use App\Services\MeasureLog;
use App\Services\Photos;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class ProgramController extends Controller
{
    private const RECENT_LOGS = 60;

    private const RECENT_SESSIONS = 20;

    private const WEIGHT_DRIFT_KG = 3;

    public function show(Request $request)
    {
        $client = $request->user();
        $data = optional($client->program)->data ?? [];
        $logs = $client->workoutSessionLogs()
            ->orderByDesc('performed_at')
            ->orderByDesc('id')
            ->limit(self::RECENT_LOGS)
            ->get(['id', 'performed_at', 'session_id', 'session_label', 'sets']);
        $exampleDay = $this->exampleDay($client, $data);

        return response()->json([
            'client' => ['name' => $client->name],
            'coach' => ['name' => $client->coach->name, 'phone' => $client->coach->phone],
            // Gardé avec le programme : sans réseau, la séance sait si une question peut partir.
            'messagesOpen' => $client->messagingClosed() === null,
            'photosOffered' => Photos::offered($client),
            'sessions' => $data['sessions'] ?? [],
            // Liste volontairement fermée : le reste du dossier (antécédents, douleurs, bilans) reste chez le coach.
            'startDate' => $data['startDate'] ?? null,
            'phases' => $data['phases'] ?? [],
            'weeklySchedule' => $data['weeklySchedule'] ?? [],
            'nutrition' => [
                // Les calories se montrent pendant un bilan : jamais envoyées au client.
                'macros' => null,
                'meals' => $data['nutrition']['meals'] ?? [],
                'rules' => $data['nutrition']['rules'] ?? [],
                // Aucun complément pour un mineur, même si sa fiche en contient d'anciens.
                'supplements' => $client->isMinor() ? [] : ($data['nutrition']['supplements'] ?? []),
                'exampleDay' => $exampleDay,
                'exampleDayNeeds' => $exampleDay === null ? null : $this->exampleDayNeeds($client, $data),
            ],
            'loadProgress' => $data['loadProgress'] ?? [],
            'sessionLoads' => LoadHistory::lines($logs),
            // null = accord santé demandé. Pour un mineur, aucune mesure n'est suivie : toujours vide.
            'measureLog' => match (true) {
                $client->isMinor() => MeasureLog::forClient([]),
                $client->hasHealthConsent() => MeasureLog::forClient($data['measureLog'] ?? []),
                default => null,
            },
            'lastPerformances' => $this->lastPerformances($logs),
            'recentSessions' => $logs->take(self::RECENT_SESSIONS)->map(fn ($log) => [
                'sessionId' => $log->session_id,
                'sessionLabel' => $log->session_label,
                'performedAt' => $log->performed_at->toJSON(),
            ])->all(),
        ]);
    }

    /**
     * Objectif de la journée type choisi par le coach. Mêmes refus que dans son espace (exampleDayBlocker, src/lib/meals.ts),
     * pour qu'un changement du dossier après son choix masque aussitôt la journée.
     */
    private function exampleDay(Client $client, array $data): ?string
    {
        $goal = $data['nutrition']['exampleDay'] ?? null;

        $height = (float) $client->height_cm / 100;
        $weight = (float) $client->weight_kg;
        $lowWeight = $height > 0 && $weight > 0 && $weight / $height ** 2 < ($goal === 'perte' ? 20 : 18.5);
        $metabolic = in_array('metabo', $data['healthAnamnesis']['tags'] ?? [], true);

        return (int) $client->age >= 18 && ! $lowWeight && ! $metabolic && in_array($goal, ['perte', 'masse'], true) ? $goal : null;
    }

    /**
     * Calories et protéines visées par les quantités adaptées, sans le poids ni les réglages. Null : quantités générales.
     * Jamais sans accord santé, ni avec un problème de santé noté autre qu'une gêne articulaire, ni si le poids s'est
     * éloigné de celui du calcul : le coach met alors à jour.
     */
    private function exampleDayNeeds(Client $client, array $data): ?array
    {
        $needs = $data['nutrition']['exampleDayNeeds'] ?? [];
        $kcal = (int) ($needs['kcal'] ?? 0);
        $protein = (int) ($needs['protein'] ?? 0);
        $sameBody = (float) ($needs['heightCm'] ?? 0) === (float) $client->height_cm
            && abs((float) ($needs['weightKg'] ?? 0) - (float) $client->weight_kg) <= self::WEIGHT_DRIFT_KG;
        $issues = array_diff($data['healthAnamnesis']['tags'] ?? [], ['ortho']);
        $plausible = $kcal >= 1000 && $kcal <= 7000 && $protein >= 30 && $protein <= 500;

        return $plausible && $sameBody && $issues === [] && $client->hasHealthConsent() ? ['kcal' => $kcal, 'protein' => $protein] : null;
    }

    /** Dernières séries réalisées pour chaque exercice, cherchées dans les séances récentes. */
    private function lastPerformances(Collection $logs): array
    {
        $performances = [];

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
