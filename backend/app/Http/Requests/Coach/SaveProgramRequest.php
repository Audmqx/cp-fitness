<?php

namespace App\Http\Requests\Coach;

use Illuminate\Foundation\Http\FormRequest;

class SaveProgramRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'objectives' => ['present', 'array'],
            'measurements' => ['present', 'array'],
            // Facultatif : une page coach restée ouverte pendant une mise à jour doit pouvoir enregistrer.
            'metabolism' => ['sometimes', 'array'],
            'nutritionAnamnesis' => ['present', 'array'],
            'healthAnamnesis' => ['present', 'array'],
            'painPoints' => ['present', 'array'],
            'postureProtocol' => ['present', 'array'],
            'physicalTests' => ['present', 'array'],
            'phases' => ['present', 'array'],
            'weeklySchedule' => ['present', 'array'],
            'sessions' => ['present', 'array'],
            'nutrition' => ['present', 'array'],
            'weeklyTracking' => ['present', 'array'],
            'loadProgress' => ['present', 'array'],
            'wellbeing' => ['present', 'array'],
            'monthlyMetrics' => ['present', 'array'],
            'invoice' => ['present', 'array'],
        ];
    }
}
