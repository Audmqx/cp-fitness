<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Http\Requests\ClientPortal\SyncWorkoutLogsRequest;
use Illuminate\Http\Request;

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

        foreach ($request->validated('logs') as $log) {
            $exists = $client->workoutSessionLogs()->where('client_uuid', $log['clientUuid'])->exists();

            if ($exists) {
                $results[] = ['clientUuid' => $log['clientUuid'], 'status' => 'duplicate'];
                continue;
            }

            $client->workoutSessionLogs()->create([
                'client_uuid' => $log['clientUuid'],
                'performed_at' => $log['performedAt'],
                'session_label' => $log['sessionLabel'] ?? null,
                'duration_minutes' => $log['durationMinutes'] ?? null,
                'sets' => $log['sets'],
                'total_sets' => $log['totalSets'] ?? 0,
                'total_kg' => $log['totalKg'] ?? null,
                'rating' => $log['rating'] ?? null,
                'pain_present' => $healthConsent && ($log['painPresent'] ?? false),
                'pain_zone' => $healthConsent ? ($log['painZone'] ?? null) : null,
                'comment' => $log['comment'] ?? null,
                'created_at' => now(),
            ]);

            $results[] = ['clientUuid' => $log['clientUuid'], 'status' => 'created'];
        }

        return response()->json(['results' => $results]);
    }
}
