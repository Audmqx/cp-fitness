<?php

namespace App\Http\Requests\ClientPortal;

use Illuminate\Foundation\Http\FormRequest;

class SyncWorkoutLogsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'logs' => ['present', 'array'],
            'logs.*.clientUuid' => ['required', 'string', 'max:255'],
            'logs.*.performedAt' => ['required', 'date'],
            // Facultatifs : absents d'une séance gardée hors ligne par une ancienne version.
            'logs.*.sessionId' => ['nullable', 'string', 'max:255'],
            'logs.*.planned' => ['nullable', 'array', 'max:200'],
            'logs.*.planned.*' => ['array:exercise,sets,reps,load,rir'],
            'logs.*.planned.*.*' => ['nullable', 'string', 'max:255'],
            'logs.*.sessionLabel' => ['nullable', 'string', 'max:255'],
            'logs.*.durationMinutes' => ['nullable', 'integer', 'min:0'],
            'logs.*.sets' => ['present', 'array'],
            'logs.*.totalSets' => ['nullable', 'integer', 'min:0'],
            'logs.*.totalKg' => ['nullable', 'numeric'],
            'logs.*.rating' => ['nullable', 'integer', 'min:0', 'max:10'],
            'logs.*.painPresent' => ['nullable', 'boolean'],
            'logs.*.painZone' => ['nullable', 'string', 'max:255'],
            'logs.*.comment' => ['nullable', 'string'],
        ];
    }
}
