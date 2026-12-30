<?php

namespace App\Http\Requests\Coach;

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
        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'nullable', 'email', Rule::unique('clients', 'email')->ignore($this->route('client'))],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'sex' => ['sometimes', 'nullable', 'string', 'max:20'],
            'age' => ['sometimes', 'nullable', 'integer', 'min:18', 'max:150'],
            'heightCm' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:300'],
            'weightKg' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:500'],
            'level' => ['sometimes', 'nullable', 'string', 'max:50'],
            'programDurationWeeks' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:104'],
        ];
    }
}
