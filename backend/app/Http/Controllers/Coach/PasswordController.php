<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use App\Services\PasswordResetLinks;
use App\Services\SecurityAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PasswordController extends Controller
{
    /** Plus long que pour un client : ce compte ouvre tous les dossiers. */
    private const NEW_PASSWORD_RULES = ['required', 'string', 'min:12'];

    /** Change le mot de passe et déconnecte les autres appareils. */
    public function update(Request $request)
    {
        $data = $request->validate([
            'currentPassword' => ['required', 'string'],
            'password' => self::NEW_PASSWORD_RULES,
        ]);

        $coach = $request->user();
        $coach->assertPassword($data['currentPassword']);

        DB::transaction(function () use ($coach, $data) {
            $coach->update(['password' => Hash::make($data['password'])]);
            $coach->tokens()->whereKeyNot($coach->currentAccessToken()->getKey())->delete();
            PasswordResetLinks::forCoach()->forget($coach);
        });
        SecurityAlerts::passwordChanged($coach);

        return response()->json(null, 204);
    }

    public function send(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $coach = Coach::findByEmail($data['email']);

        // Après la réponse : ni son contenu ni sa durée ne disent si l'adresse a un compte.
        if ($coach) {
            app()->terminating(fn () => PasswordResetLinks::forCoach()->send($coach));
        }

        return response()->json(null, 204);
    }

    public function reset(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'password' => self::NEW_PASSWORD_RULES,
        ]);

        $coach = DB::transaction(function () use ($data) {
            $coach = Coach::find(PasswordResetLinks::forCoach()->consume($data['token']));

            $coach?->update(['password' => Hash::make($data['password'])]);
            $coach?->tokens()->delete();

            return $coach;
        });

        if (! $coach) {
            throw ValidationException::withMessages(['token' => ['Lien expiré ou déjà utilisé.']]);
        }
        SecurityAlerts::passwordChanged($coach);

        return response()->json(['token' => $coach->openSession('coach-app', 'coach')]);
    }
}
