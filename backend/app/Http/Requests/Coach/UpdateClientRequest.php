<?php

namespace App\Http\Requests\Coach;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $client = $this->route('client');

        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'nullable', 'email', Rule::unique('clients', 'email')->ignore($client)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'sex' => ['sometimes', 'nullable', 'string', 'max:20'],
            // Un âge connu ne se vide pas : les protections des mineurs en dépendent.
            'age' => ['sometimes', $client->age === null ? 'nullable' : 'required', 'integer', 'min:1', 'max:150'],
            // Demandé seulement quand la fiche devient celle d'un mineur.
            'parentalConsent' => Client::isMinorAge($this->input('age')) && ! $client->isMinor() ? ['accepted'] : ['exclude'],
            'heightCm' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:300'],
            'weightKg' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:500'],
            'level' => ['sometimes', 'nullable', 'string', 'max:50'],
            'programDurationWeeks' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:104'],
            'messaging' => ['sometimes', 'boolean'],
            'photos' => ['sometimes', 'boolean'],
            'coachingEndedOn' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ];
    }
}
