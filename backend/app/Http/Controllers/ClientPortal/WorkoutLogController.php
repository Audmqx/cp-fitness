<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Http\Requests\ClientPortal\SyncWorkoutLogsRequest;
use App\Services\HealthData;
use App\Services\RequestAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class WorkoutLogController extends Controller
{
    public function index(Request $request)
    {
        $logs = $request->user()->workoutSessionLogs()->orderBy('performed_at', 'desc')->paginate(20);

        return response()->json($logs->through(fn ($log) => $log->toApiArray()));
    }

    public function sync(SyncWorkoutLogsRequest $request)
    {
        $client = $request->user();
        $results = [];
        $healthConsent = $client->hasHealthConsent();
        $pain = false;
        // Même si l'accord a été redonné depuis : ce qui a été effacé ne revient pas.
        $refusedAt = $client->healthConsents()->where('granted', false)->latest('id')->first()?->created_at;

        foreach ($request->validated('logs') as $log) {
            $exists = $client->workoutSessionLogs()->where('client_uuid', $log['clientUuid'])->exists();

            if ($exists) {
                $results[] = ['clientUuid' => $log['clientUuid'], 'status' => 'duplicate'];
                continue;
            }

            // Séance d'avant le refus, envoyée après : ses textes ont pu parler de santé, comme ceux déjà effacés.
            $eraseTexts = $refusedAt && Carbon::parse($log['performedAt'])->lte($refusedAt);

            $client->workoutSessionLogs()->create([
                'client_uuid' => $log['clientUuid'],
                'performed_at' => $log['performedAt'],
                'session_id' => $log['sessionId'] ?? null,
                'session_label' => $log['sessionLabel'] ?? null,
                'duration_minutes' => $log['durationMinutes'] ?? null,
                'sets' => $eraseTexts ? HealthData::withoutNotes($log['sets']) : $log['sets'],
                'planned' => $log['planned'] ?? null,
                'total_sets' => $log['totalSets'] ?? 0,
                'total_kg' => $log['totalKg'] ?? null,
                'rating' => $log['rating'] ?? null,
                'pain_present' => $healthConsent && ! $eraseTexts ? ($log['painPresent'] ?? null) : null,
                'pain_zone' => $healthConsent && ! $eraseTexts ? ($log['painZone'] ?? null) : null,
                'comment' => $eraseTexts ? null : ($log['comment'] ?? null),
                'created_at' => now(),
            ]);

            $results[] = ['clientUuid' => $log['clientUuid'], 'status' => 'created'];
            $pain = $pain || ($healthConsent && ! $eraseTexts && ($log['painPresent'] ?? false));
        }

        if ($pain) {
            RequestAlerts::toCoach($client);
        }

        return response()->json(['results' => $results]);
    }
}
