<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_password_resets', function (Blueprint $table) {
            $table->foreignId('client_id')->primary()->constrained('clients')->cascadeOnDelete();
            // Empreinte du jeton : le lien envoyé ne peut pas être reconstitué depuis la base.
            $table->string('token_hash', 64)->unique();
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_password_resets');
    }
};
