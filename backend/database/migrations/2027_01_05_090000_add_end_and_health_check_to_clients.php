<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            // Bilan sans suite : la fiche entière part 3 mois après la date de fin, au lieu d'un an.
            $table->boolean('no_follow_up')->default(false);
            // Seul résultat gardé du questionnaire de santé, jamais les réponses : clear, medical ou seen.
            $table->string('health_check', 10)->nullable();
            $table->date('health_checked_on')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn(['no_follow_up', 'health_check', 'health_checked_on']);
        });
    }
};
