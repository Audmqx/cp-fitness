<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            // Fermé au départ : le coach en parle avec le client avant d'ouvrir.
            $table->boolean('photos')->default(false);
            $table->date('coaching_ended_on')->nullable();
            $table->timestamp('last_seen_at')->nullable();
        });

        // Les images sont des fichiers chiffrés, hors de la base : ici, seulement leur nom au hasard.
        Schema::create('progress_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->date('taken_on');
            $table->string('view', 10);
            $table->string('path', 60)->unique();
            $table->timestamp('created_at');
            $table->unique(['client_id', 'taken_on', 'view']);
        });

        // Une ligne par réponse, jamais modifiée : preuve de l'accord propre aux photos.
        Schema::create('photo_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->boolean('granted');
            $table->string('text_version', 20);
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('photo_consents');
        Schema::dropIfExists('progress_photos');
        Schema::table('clients', fn (Blueprint $table) => $table->dropColumn(['photos', 'coaching_ended_on', 'last_seen_at']));
    }
};
