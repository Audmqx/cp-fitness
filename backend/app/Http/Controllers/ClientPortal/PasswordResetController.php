<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Mail\ClientPasswordResetMail;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class PasswordResetController extends Controller
{
    public const EXPIRES_IN_MINUTES = 60;

    private const TABLE = 'client_password_resets';

    public function send(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $client = Client::findByEmail($data['email']);

        // Après la réponse : ni son contenu ni sa durée ne disent si l'adresse a un compte.
        if ($client) {
            app()->terminating(fn () => $this->sendLink($client));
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
            $row = DB::table(self::TABLE)
                ->where('token_hash', hash('sha256', $data['token']))
                ->where('created_at', '>=', now()->subMinutes(self::EXPIRES_IN_MINUTES))
                ->lockForUpdate()
                ->first();

            if (! $row) {
                return null;
            }

            DB::table(self::TABLE)->where('client_id', $row->client_id)->delete();

            $client = Client::findOrFail($row->client_id);
            $client->update([
                'password' => Hash::make($data['password']),
                'status' => $client->status === 'invited' ? 'active' : $client->status,
                'invite_token' => null,
                'activated_at' => $client->activated_at ?? now(),
            ]);
            // Déconnecte tous les appareils : l'ancien mot de passe a pu être connu d'un autre.
            $client->tokens()->delete();

            return $client;
        });

        if (! $client) {
            throw ValidationException::withMessages(['token' => ['Lien expiré ou déjà utilisé.']]);
        }

        return response()->json(['token' => $client->createToken('workout-app', ['client'])->plainTextToken]);
    }

    private function sendLink(Client $client): void
    {
        $sentRecently = DB::table(self::TABLE)
            ->where('client_id', $client->id)
            ->where('created_at', '>', now()->subMinute())
            ->exists();

        if ($sentRecently) {
            return;
        }

        $token = Str::random(64);

        try {
            DB::table(self::TABLE)->updateOrInsert(
                ['client_id' => $client->id],
                ['token_hash' => hash('sha256', $token), 'created_at' => now()],
            );

            Mail::to($client->email)->send(new ClientPasswordResetMail(
                clientName: $client->name,
                resetLink: rtrim(config('app.frontend_url'), '/').'/nouveau-mot-de-passe/'.$token,
                expiresInMinutes: self::EXPIRES_IN_MINUTES,
            ));
        } catch (Throwable $exception) {
            // Permet de redemander un lien tout de suite.
            DB::table(self::TABLE)->where('client_id', $client->id)->delete();
            Log::warning('Client password reset email failed to send.', [
                'client_id' => $client->id,
                'exception' => $exception->getMessage(),
            ]);
        }
    }
}
