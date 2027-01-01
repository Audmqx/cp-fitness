<?php

namespace App\Services;

use App\Mail\RequestAlertMail;
use App\Models\Client;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** E-mails volontairement neutres : ni nom de l'autre personne, ni contenu, ni santé. */
class RequestAlerts
{
    public static function toCoach(Client $client): void
    {
        self::send($client->coach->email, 'Une demande vous attend', 'Une demande vous attend dans votre espace coach.', '/admin');
    }

    public static function toClient(Client $client): void
    {
        self::send($client->email, 'Une réponse vous attend', 'Votre coach vous a répondu dans votre espace.', '/entrainement/coach');
    }

    /** Après la réponse : un e-mail lent ou en panne ne bloque pas l'envoi. */
    private static function send(?string $email, string $subject, string $line, string $path): void
    {
        if (! $email) {
            return;
        }

        $mail = new RequestAlertMail($subject, $line, rtrim(config('app.frontend_url'), '/').$path);

        defer(function () use ($email, $mail) {
            try {
                Mail::to($email)->send($mail);
            } catch (Throwable $exception) {
                Log::warning('Request alert email failed to send.', ['exception' => $exception::class]);
            }
        });
    }
}
