<?php

namespace App\Http\Requests\Coach;

use App\Models\Client;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', Rule::unique('clients', 'email')],
            'phone' => ['nullable', 'string', 'max:50'],
            'sex' => ['nullable', 'string', 'max:20'],
            'age' => ['required', 'integer', 'min:1', 'max:150'],
            // Mineur : le coach confirme avoir l'accord écrit d'un parent. Rien n'est enregistré, le papier fait foi.
            'parentalConsent' => [Rule::requiredIf(fn () => Client::isMinorAge($this->input('age'))), 'accepted'],
            'level' => ['nullable', 'string', 'max:50'],
            'programDurationWeeks' => ['nullable', 'integer', 'min:0', 'max:104'],
        ];
    }
}
