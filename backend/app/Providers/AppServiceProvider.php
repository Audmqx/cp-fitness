<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('api', function ($request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        // Connexion fermée après une longue absence : 30 jours pour le coach, 90 pour un client.
        Sanctum::authenticateAccessTokensUsing(fn ($token, bool $isValid) => $isValid
            && $token->tokenable
            && ($token->last_used_at ?? $token->created_at)->gt(now()->subDays($token->tokenable::INACTIVITY_DAYS)));

        // Demandes de lien « mot de passe oublié », par connexion internet.
        RateLimiter::for('reset-link', fn (Request $request) => [
            Limit::perMinute(5)->by('minute|reset-link|'.$request->ip()),
            Limit::perHour(20)->by('hour|reset-link|'.$request->ip()),
        ]);

        // Messages d'un client : assez large pour une file d'attente hors connexion.
        RateLimiter::for('client-messages', fn (Request $request) => Limit::perHour(40)->by('client-messages|'.$request->user()->id));

        // Trois vues par série : de quoi ajouter d'anciennes photos, sans remplir le serveur.
        RateLimiter::for('client-photos', fn (Request $request) => Limit::perHour(40)->by('client-photos|'.$request->user()->id));

        // Mot de passe actuel redemandé dans l'espace coach.
        RateLimiter::for('current-password', fn (Request $request) => [
            Limit::perMinute(5)->by('minute|current-password|'.$request->user()::class.$request->user()->id),
            Limit::perHour(20)->by('hour|current-password|'.$request->user()::class.$request->user()->id),
        ]);

        // Connexion : freine la recherche d'un mot de passe. Compté par adresse e-mail ET par connexion internet,
        // pour qu'un inconnu ne puisse pas bloquer le compte de quelqu'un d'autre.
        RateLimiter::for('login', function (Request $request) {
            $email = $request->input('email');
            $email = is_string($email) ? mb_strtolower(trim($email)) : '';
            // L'adresse de la route, pas celle reçue : « logi%6E » mène aussi à la connexion.
            $account = $request->route()->uri().'|'.$email.'|'.$request->ip();

            return [
                Limit::perMinute(5)->by('minute|'.$account),
                Limit::perHour(20)->by('hour|'.$account),
                Limit::perMinute(20)->by('ip|'.$request->ip()),
            ];
        });
    }
}
