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

    private const WEIGHT_DRIFT_KG = 5;

    public function show(Request $request)
    {
        $client = $request->user();
        $data = optional($client->program)->data ?? [];
        $logs = $client->workoutSessionLogs()
            ->orderByDesc('performed_at')
            ->orderByDesc('id')
            ->limit(self::RECENT_LOGS)
            ->get(['id', 'performed_at', 'session_id', 'session_label', 'sets']);
        $mealWeek = $this->mealWeek($client, $data);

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
                // Aucun complément pour un mineur ou avec un problème de santé noté, même si la fiche en contient d'anciens.
                'supplements' => $client->isMinor() || $this->hasHealthIssue($data) ? [] : ($data['nutrition']['supplements'] ?? []),
                ...$mealWeek,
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

    /** Un problème de santé noté, autre qu'une gêne articulaire. */
    private function hasHealthIssue(array $data): bool
    {
        return array_diff($data['healthAnamnesis']['tags'] ?? [], ['ortho']) !== [];
    }

    /**
     * Semaine type et ce qui sert à calculer ses quantités, sans le poids ni les réglages. Tout est null dès qu'une règle
     * manque (mêmes refus que dans l'espace coach, src/lib/meals.ts), pour qu'un changement du dossier masque aussitôt la
     * semaine : mineur, sans accord santé, problème de santé noté, poids bas, aliment à éviter ajouté depuis,
     * ou poids trop loin de celui du calcul.
     */
    private function mealWeek(Client $client, array $data): array
    {
        $nutrition = $data['nutrition'] ?? [];
        $goal = $nutrition['exampleDay'] ?? null;
        $needs = $nutrition['exampleDayNeeds'] ?? [];
        $week = $nutrition['week'] ?? null;
        $kcal = (int) ($needs['kcal'] ?? 0);
        $protein = (int) ($needs['protein'] ?? 0);

        $height = (float) $client->height_cm / 100;
        $weight = (float) $client->weight_kg;
        $lowWeight = $height <= 0 || $weight / $height ** 2 < ($goal === 'perte' ? 20 : 18.5);
        $sameBody = (float) ($needs['heightCm'] ?? 0) === (float) $client->height_cm
            && abs((float) ($needs['weightKg'] ?? 0) - $weight) <= self::WEIGHT_DRIFT_KG;
        // Un aliment ajouté depuis (brouillon, autre écran) : la semaine attend d'être refaite par le coach.
        $avoided = array_diff($data['nutritionAnamnesis']['allergies'] ?? [], $week['avoid'] ?? []) === [];
        $plausible = $kcal >= 1000 && $kcal <= 7000 && $protein >= 30 && $protein <= 500;

        $shown = $week !== null && in_array($goal, ['perte', 'maintien', 'masse'], true)
            && (int) $client->age >= 18 && $client->hasHealthConsent() && ! $this->hasHealthIssue($data)
            && ! $lowWeight && $sameBody && $avoided && $plausible;

        return [
            // Lu seulement par l'ancienne page, qui montrerait des plats sans tenir compte des aliments à éviter.
            'exampleDay' => null,
            'exampleDayNeeds' => $shown ? ['kcal' => $kcal, 'protein' => $protein] : null,
            'week' => $shown ? ['days' => $week['days'], 'dairy' => $week['dairy']] : null,
        ];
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
