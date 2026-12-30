<?php

namespace App\Http\Requests\Coach;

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
            'age' => ['nullable', 'integer', 'min:18', 'max:150'],
            'heightCm' => ['nullable', 'integer', 'min:0', 'max:300'],
            'weightKg' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'level' => ['nullable', 'string', 'max:50'],
            'programDurationWeeks' => ['nullable', 'integer', 'min:0', 'max:104'],
        ];
    }
}
