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
            // Version ouverte par le coach. Absente d'une page restée ouverte pendant une mise à jour du site.
            'revision' => ['sometimes', 'nullable', 'integer'],
            // Vrai : le client continue de voir la version précédente.
            'draft' => ['sometimes', 'boolean'],
            'objectives' => ['present', 'array'],
            'measurements' => ['present', 'array'],
            // Facultatif : une page coach restée ouverte pendant une mise à jour doit pouvoir enregistrer.
            'metabolism' => ['sometimes', 'array'],
            'nutritionAnamnesis' => ['present', 'array'],
            'healthAnamnesis' => ['present', 'array'],
            'painPoints' => ['present', 'array'],
            'postureProtocol' => ['present', 'array'],
            'physicalTests' => ['present', 'array'],
            'startDate' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'phases' => ['present', 'array'],
            'weeklySchedule' => ['present', 'array'],
            'sessions' => ['present', 'array'],
            'nutrition' => ['present', 'array'],
            'weeklyTracking' => ['present', 'array'],
            'loadProgress' => ['present', 'array'],
            // Facultatif, comme `metabolism`.
            'measureLog' => ['sometimes', 'array'],
            'measureLog.metrics' => ['sometimes', 'array', 'max:60'],
            'measureLog.metrics.*.id' => ['required', 'string', 'max:60', 'distinct'],
            'measureLog.metrics.*.label' => ['nullable', 'string', 'max:120'],
            'measureLog.metrics.*.unit' => ['nullable', 'string', 'max:30'],
            'measureLog.metrics.*.group' => ['required', 'in:body,test,feeling'],
            'measureLog.metrics.*.hidden' => ['sometimes', 'boolean'],
            'measureLog.records' => ['sometimes', 'array', 'max:1000'],
            'measureLog.records.*.date' => ['nullable', 'date_format:Y-m-d'],
            'measureLog.records.*.values' => ['present', 'array'],
            'measureLog.records.*.values.*' => ['nullable', 'numeric'],
            'wellbeing' => ['present', 'array'],
            'monthlyMetrics' => ['present', 'array'],
        ];
    }
}
