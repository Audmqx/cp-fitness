<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\PasswordResetLinks;
use App\Services\SecurityAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PasswordResetController extends Controller
{
    public function send(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $client = Client::findByEmail($data['email']);

        // Après la réponse : ni son contenu ni sa durée ne disent si l'adresse a un compte.
        if ($client) {
            app()->terminating(fn () => PasswordResetLinks::forClients()->send($client));
        }

        return response()->json(null, 204);
    }

    public function reset(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $client = DB::transaction(function () use ($data) {
            $client = Client::find(PasswordResetLinks::forClients()->consume($data['token']));

            $client?->update([
                'password' => Hash::make($data['password']),
                'status' => $client->status === 'invited' ? 'active' : $client->status,
                'invite_token' => null,
                'activated_at' => $client->activated_at ?? now(),
            ]);
            // Déconnecte tous les appareils : l'ancien mot de passe a pu être connu d'un autre.
            $client?->tokens()->delete();

            return $client;
        });

        if (! $client) {
            throw ValidationException::withMessages(['token' => ['Lien expiré ou déjà utilisé.']]);
        }
        SecurityAlerts::passwordChanged($client);

        return response()->json([
            'token' => $client->openSession('workout-app', 'client'),
            'clientId' => $client->id,
        ]);
    }
}
