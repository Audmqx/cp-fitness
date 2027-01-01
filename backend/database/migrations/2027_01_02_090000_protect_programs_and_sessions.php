<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_programs', function (Blueprint $table) {
            // Augmente à chaque enregistrement du coach : un écran resté ouvert ne peut plus écraser un enregistrement plus récent.
            $table->unsignedInteger('revision')->default(0);
            // Partie visible du programme, pas encore montrée au client.
            $table->json('draft')->nullable();
        });

        Schema::table('coach', function (Blueprint $table) {
            $table->unsignedInteger('library_revision')->default(0);
        });

        Schema::table('workout_sessions_log', function (Blueprint $table) {
            $table->string('session_id')->nullable();
            $table->json('planned')->nullable();
            // null : question non posée ou pas d'accord santé.
            $table->boolean('pain_present')->nullable()->default(null)->change();
        });
    }

    public function down(): void
    {
        DB::table('workout_sessions_log')->whereNull('pain_present')->update(['pain_present' => false]);

        Schema::table('workout_sessions_log', function (Blueprint $table) {
            $table->boolean('pain_present')->nullable(false)->default(false)->change();
            $table->dropColumn(['session_id', 'planned']);
        });

        Schema::table('coach', fn (Blueprint $table) => $table->dropColumn('library_revision'));
        Schema::table('client_programs', fn (Blueprint $table) => $table->dropColumn(['revision', 'draft']));
    }
};
