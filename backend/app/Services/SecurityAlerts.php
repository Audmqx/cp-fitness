<?php

namespace App\Services;

use App\Mail\SecurityAlertMail;
use App\Models\Client;
use App\Models\Coach;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Prévient le propriétaire d'un compte quand son accès change. */
class SecurityAlerts
{
    public static function passwordChanged(Client|Coach $owner): void
    {
        $space = $owner instanceof Coach ? 'espace coach' : 'espace client';

        self::send($owner, $owner->email, "Le mot de passe de votre {$space} vient d'être changé.", $owner instanceof Coach
            ? 'utilisez « Mot de passe oublié » sur la page de connexion coach pour reprendre votre accès, puis prévenez votre prestataire technique.'
            : 'utilisez « Mot de passe oublié » sur la page de connexion pour reprendre votre accès, puis prévenez votre coach.');
    }

    /** Envoyée à l'ancienne adresse : la nouvelle peut être celle d'un inconnu. */
    public static function coachEmailChanged(Coach $coach, string $oldEmail): void
    {
        self::send($coach, $oldEmail, "L'adresse de connexion de votre espace coach vient d'être changée. Cette boîte ne recevra plus les liens de mot de passe oublié.",
            'prévenez tout de suite votre prestataire technique pour reprendre votre accès.');
    }

    /** Après la réponse : un e-mail lent ou en panne ne bloque pas le changement. */
    private static function send(Client|Coach $owner, ?string $email, string $change, string $advice): void
    {
        if (! $email) {
            return;
        }

        $mail = new SecurityAlertMail($owner->name, $change, $advice, now('Europe/Paris')->format('d/m/Y à H:i'));

        defer(function () use ($owner, $email, $mail) {
            try {
                Mail::to($email)->send($mail);
            } catch (Throwable $exception) {
                Log::warning('Security alert email failed to send.', [
                    'account' => $owner::class.' '.$owner->id,
                    'exception' => $exception::class,
                ]);
            }
        });
    }
}
