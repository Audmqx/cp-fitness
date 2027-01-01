<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('client_uuid')->nullable();
            $table->boolean('from_coach')->default(false);
            $table->string('kind', 20);
            $table->string('exercise')->nullable();
            $table->text('body')->nullable();
            $table->json('data')->nullable();
            // Lu, répondu ou marqué « Fait » par son destinataire.
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
            $table->unique(['client_id', 'client_uuid']);
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->boolean('messaging')->default(true);
        });

        Schema::table('workout_sessions_log', function (Blueprint $table) {
            $table->timestamp('pain_handled_at')->nullable();
        });

        // Les douleurs anciennes ne remplissent pas la liste « À faire » le jour de la mise en ligne.
        DB::table('workout_sessions_log')->where('pain_present', true)->where('performed_at', '<', now()->subDays(14))
            ->update(['pain_handled_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('workout_sessions_log', fn (Blueprint $table) => $table->dropColumn('pain_handled_at'));
        Schema::table('clients', fn (Blueprint $table) => $table->dropColumn('messaging'));
        Schema::dropIfExists('messages');
    }
};
