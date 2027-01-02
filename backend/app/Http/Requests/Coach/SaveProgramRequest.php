<?php

namespace App\Http\Requests\Coach;

use Closure;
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
            // Une règle « nutrition.week » ferait disparaître les autres clés de validated() : ces deux tableaux se contrôlent en entier.
            'nutritionAnamnesis' => ['present', 'array', $this->avoidedFoods(...)],
            'healthAnamnesis' => ['present', 'array'],
            'painPoints' => ['present', 'array'],
            'postureProtocol' => ['present', 'array'],
            'physicalTests' => ['present', 'array'],
            'startDate' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'phases' => ['present', 'array'],
            'weeklySchedule' => ['present', 'array'],
            'sessions' => ['present', 'array'],
            'nutrition' => ['present', 'array', $this->mealWeek(...)],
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

    /** Aliments à éviter : une liste de noms courts. */
    private function avoidedFoods(string $attribute, mixed $value, Closure $fail): void
    {
        $foods = is_array($value) ? ($value['allergies'] ?? []) : [];

        if (! is_array($foods) || count($foods) > 150 || ! self::allShortTexts($foods, 60)) {
            $fail('La liste des aliments à éviter est illisible.');
        }
    }

    /** Semaine type : absente, ou sept jours de quatre plats (src/lib/meal-week.ts). */
    private function mealWeek(string $attribute, mixed $value, Closure $fail): void
    {
        $week = is_array($value) ? ($value['week'] ?? null) : null;

        if ($week === null) {
            return;
        }

        $days = is_array($week) ? ($week['days'] ?? null) : null;
        $valid = is_array($days) && count($days) === 7 && is_bool($week['dairy'] ?? null)
            && is_array($week['avoid'] ?? null) && count($week['avoid']) <= 150 && self::allShortTexts($week['avoid'], 60);

        foreach ($valid ? $days : [] as $dishes) {
            $valid = $valid && is_array($dishes) && count($dishes) === 4 && self::allShortTexts($dishes, 10);
        }

        if (! $valid) {
            $fail('La semaine type est illisible.');
        }
    }

    private static function allShortTexts(array $values, int $max): bool
    {
        return array_all($values, fn ($value) => is_string($value) && mb_strlen($value) <= $max);
    }
}
