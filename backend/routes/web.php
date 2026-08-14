<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

// SPA fallback: serves the built React index.html for any non-API, non-health-check
// GET route so React Router can take over client-side routing in production.
//
// Deliberately reads the file into the response body (rather than response()->file(),
// which returns a Symfony BinaryFileResponse) because BinaryFileResponse::getContent()
// always returns false — it streams the file directly instead of buffering it — which
// makes the response body untestable via TestResponse::assertSee() in feature tests.
Route::get('/{any}', fn () => response(File::get(public_path('index.html')), 200, ['Content-Type' => 'text/html']))
    ->where('any', '^(?!api|up).*$');
