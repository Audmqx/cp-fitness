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
            ['email' => config('coach.seed_email')],
            [
                'name' => config('coach.seed_name'),
                'password' => Hash::make(config('coach.seed_password')),
            ],
        );
    }
}
