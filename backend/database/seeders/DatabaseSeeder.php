<?php

namespace Database\Seeders;

use App\Models\Coach;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('coach.seed_password');

        if (blank($password)) {
            throw new \RuntimeException(
                'COACH_SEED_PASSWORD is not set — refusing to seed a coach account with a default password.'
            );
        }

        Coach::firstOrCreate(
            ['email' => config('coach.seed_email')],
            [
                'name' => config('coach.seed_name'),
                'password' => Hash::make($password),
            ],
        );
    }
}
