<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workout_sessions_log', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('client_uuid');
            $table->dateTime('performed_at');
            $table->unsignedInteger('duration_minutes')->nullable();
            $table->json('sets');
            $table->unsignedInteger('total_sets')->default(0);
            $table->decimal('total_kg', 10, 2)->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->boolean('pain_present')->default(false);
            $table->string('pain_zone')->nullable();
            $table->text('comment')->nullable();
            $table->timestamp('created_at')->nullable();
            $table->unique(['client_id', 'client_uuid']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workout_sessions_log');
    }
};
