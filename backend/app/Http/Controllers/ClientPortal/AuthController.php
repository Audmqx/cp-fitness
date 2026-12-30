<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\SecurityAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function activate(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $client = Client::where('invite_token', $data['token'])
            ->where('invited_at', '>=', now()->subDays(Client::INVITE_VALID_DAYS))
            ->first();

        if (! $client) {
            throw ValidationException::withMessages([
                'token' => ['Lien d\'invitation expiré ou déjà utilisé.'],
            ]);
        }

        $wasActive = $client->status === 'active';
        $client->update([
            'password' => Hash::make($data['password']),
            'status' => 'active',
            'invite_token' => null,
            'activated_at' => now(),
        ]);

        // Invitation renvoyée à un client déjà actif : ses autres appareils sont déconnectés.
        $client->tokens()->delete();
        if ($wasActive) {
            SecurityAlerts::passwordChanged($client);
        }
        $token = $client->openSession('workout-app', 'client');

        return response()->json(['token' => $token, 'clientId' => $client->id]);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $client = Client::findByEmail($credentials['email']);

        if (! $client || ! $client->password || ! Hash::check($credentials['password'], $client->password)) {
            throw ValidationException::withMessages([
                'email' => ['Identifiants invalides.'],
            ]);
        }

        $token = $client->openSession('workout-app', 'client');

        return response()->json(['token' => $token, 'clientId' => $client->id]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(null, 204);
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }
}
