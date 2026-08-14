<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

// Named "login" route required by Laravel's default unauthenticated() handler, which
// calls route('login') as its redirect target whenever a request doesn't explicitly
// send Accept: application/json (e.g. a bare curl/fetch call hitting a protected API
// route). This app is an API-only backend with no server-rendered login page — without
// this route, that redirect computation itself throws RouteNotFoundException, turning
// what should be a 401 into a 500. Never meant to be visited directly; the SPA's own
// /login page is a separate React Router route served by the catch-all below.
Route::get('/__unauthenticated', fn () => response()->json(['message' => 'Unauthenticated.'], 401))
    ->name('login');

// SPA fallback: serves the built React index.html for any non-API, non-health-check
// GET route so React Router can take over client-side routing in production.
//
// Deliberately reads the file into the response body (rather than response()->file(),
// which returns a Symfony BinaryFileResponse) because BinaryFileResponse::getContent()
// always returns false — it streams the file directly instead of buffering it — which
// makes the response body untestable via TestResponse::assertSee() in feature tests.
Route::get('/{any}', fn () => response(File::get(public_path('index.html')), 200, ['Content-Type' => 'text/html']))
    ->where('any', '^(?!api|up).*$');
