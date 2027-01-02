<?php

use App\Http\Controllers\Coach\AccountController as CoachAccountController;
use App\Http\Controllers\Coach\AuthController as CoachAuthController;
use App\Http\Controllers\Coach\ClientController as CoachClientController;
use App\Http\Controllers\Coach\LibraryController as CoachLibraryController;
use App\Http\Controllers\Coach\MessageController as CoachMessageController;
use App\Http\Controllers\Coach\PasswordController as CoachPasswordController;
use App\Http\Controllers\Coach\PhotoController as CoachPhotoController;
use App\Http\Controllers\Coach\ProgramTemplateController as CoachProgramTemplateController;
use App\Http\Controllers\ClientPortal\AuthController as ClientAuthController;
use App\Http\Controllers\ClientPortal\HealthCheckController as ClientHealthCheckController;
use App\Http\Controllers\ClientPortal\HealthConsentController as ClientHealthConsentController;
use App\Http\Controllers\ClientPortal\MessageController as ClientMessageController;
use App\Http\Controllers\ClientPortal\PasswordResetController as ClientPasswordResetController;
use App\Http\Controllers\ClientPortal\PhotoController as ClientPhotoController;
use App\Http\Controllers\ClientPortal\ProgramController as ClientProgramController;
use App\Http\Controllers\ClientPortal\WorkoutLogController as ClientWorkoutLogController;
use Illuminate\Support\Facades\Route;

Route::post('/coach/login', [CoachAuthController::class, 'login'])->middleware('throttle:login');

Route::post('/coach/forgot-password', [CoachPasswordController::class, 'send'])->middleware('throttle:reset-link');
Route::post('/coach/reset-password', [CoachPasswordController::class, 'reset']);

Route::middleware(['auth:sanctum', 'coach'])->prefix('coach')->group(function () {
    Route::post('/logout', [CoachAuthController::class, 'logout']);
    Route::get('/me', [CoachAuthController::class, 'me']);

    Route::put('/account', [CoachAccountController::class, 'update'])->middleware('throttle:current-password');
    Route::put('/account/password', [CoachPasswordController::class, 'update'])->middleware('throttle:current-password');

    Route::get('/clients', [CoachClientController::class, 'index']);
    Route::post('/clients', [CoachClientController::class, 'store']);
    Route::get('/clients/{client}', [CoachClientController::class, 'show']);
    Route::put('/clients/{client}', [CoachClientController::class, 'update']);
    Route::delete('/clients/{client}', [CoachClientController::class, 'destroy']);
    Route::put('/clients/{client}/program', [CoachClientController::class, 'saveProgram']);
    Route::delete('/clients/{client}/draft', [CoachClientController::class, 'discardDraft']);
    Route::delete('/clients/{client}/health-data', [CoachClientController::class, 'eraseHealthData']);
    Route::post('/clients/{client}/invite/resend', [CoachClientController::class, 'resendInvite']);
    Route::get('/clients/{client}/workout-logs', [CoachClientController::class, 'workoutLogs']);
    Route::get('/clients/{client}/session-loads', [CoachClientController::class, 'sessionLoads']);

    Route::get('/todo', [CoachMessageController::class, 'todo']);
    Route::post('/workout-logs/{log}/pain-handled', [CoachMessageController::class, 'painHandled'])->whereNumber('log');
    Route::get('/clients/{client}/messages', [CoachMessageController::class, 'index']);
    Route::post('/clients/{client}/messages', [CoachMessageController::class, 'store']);
    Route::post('/clients/{client}/messages/read', [CoachMessageController::class, 'read']);

    Route::get('/clients/{client}/photos', [CoachPhotoController::class, 'index'])->whereNumber('client');
    Route::get('/clients/{client}/photos/{photo}', [CoachPhotoController::class, 'show'])->whereNumber(['client', 'photo']);
    Route::delete('/clients/{client}/photos/{photo}', [CoachPhotoController::class, 'destroy'])->whereNumber(['client', 'photo']);

    Route::get('/library', [CoachLibraryController::class, 'show']);
    Route::put('/library', [CoachLibraryController::class, 'update']);

    Route::get('/templates', [CoachProgramTemplateController::class, 'index']);
    Route::post('/templates', [CoachProgramTemplateController::class, 'store']);
    Route::put('/templates/{template}', [CoachProgramTemplateController::class, 'update'])->whereNumber('template');
    Route::delete('/templates/{template}', [CoachProgramTemplateController::class, 'destroy'])->whereNumber('template');
});

Route::post('/client/activate', [ClientAuthController::class, 'activate']);
Route::post('/client/login', [ClientAuthController::class, 'login'])->middleware('throttle:login');
Route::post('/client/forgot-password', [ClientPasswordResetController::class, 'send'])->middleware('throttle:reset-link');
Route::post('/client/reset-password', [ClientPasswordResetController::class, 'reset']);

Route::middleware(['auth:sanctum', 'client'])->prefix('client')->group(function () {
    Route::post('/logout', [ClientAuthController::class, 'logout']);
    Route::get('/me', [ClientAuthController::class, 'me']);

    Route::get('/health-consent', [ClientHealthConsentController::class, 'show']);
    Route::post('/health-consent', [ClientHealthConsentController::class, 'store']);

    Route::post('/health-check', [ClientHealthCheckController::class, 'store']);

    Route::get('/program', [ClientProgramController::class, 'show']);
    Route::get('/messages', [ClientMessageController::class, 'index']);
    Route::post('/messages', [ClientMessageController::class, 'store'])->middleware('throttle:client-messages');
    Route::post('/messages/read', [ClientMessageController::class, 'read']);
    Route::get('/photos', [ClientPhotoController::class, 'index']);
    Route::post('/photos', [ClientPhotoController::class, 'store'])->middleware('throttle:client-photos');
    Route::post('/photo-consent', [ClientPhotoController::class, 'consent']);
    Route::get('/photos/{photo}', [ClientPhotoController::class, 'show'])->whereNumber('photo');
    Route::delete('/photos/{photo}', [ClientPhotoController::class, 'destroy'])->whereNumber('photo');
    Route::get('/workout-logs', [ClientWorkoutLogController::class, 'index']);
    Route::post('/workout-logs/sync', [ClientWorkoutLogController::class, 'sync']);
});
