<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AccountController extends Controller
{
    public function update(Request $request)
    {
        $coach = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', Rule::unique('coach', 'email')->ignore($coach->id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
        ]);

        $coach->update($data);

        return response()->json($coach);
    }

    public function uploadLogo(Request $request)
    {
        $request->validate([
            'logo' => ['required', 'image', 'max:2048'],
        ]);

        $coach = $request->user();
        $path = $request->file('logo')->store('logos', 'public');
        if ($coach->logo_path) {
            Storage::disk('public')->delete($coach->logo_path);
        }
        $coach->update(['logo_path' => $path]);

        return response()->json(['logoUrl' => Storage::disk('public')->url($path)]);
    }
}
