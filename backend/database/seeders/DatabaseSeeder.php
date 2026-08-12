<?php

namespace Database\Seeders;

use App\Models\Coach;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Coach::firstOrCreate(
            ['email' => env('COACH_SEED_EMAIL', 'coach@example.com')],
            [
                'name' => env('COACH_SEED_NAME', 'Coach'),
                'password' => Hash::make(env('COACH_SEED_PASSWORD', 'password')),
            ],
        );
    }
}
