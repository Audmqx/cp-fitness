<?php

use App\Models\Coach;
use App\Models\Client;

return [

    'defaults' => [
        'guard' => 'sanctum',
        'passwords' => 'coaches',
    ],

    'guards' => [
        'sanctum' => [
            'driver' => 'sanctum',
            'provider' => null,
        ],
    ],

    'providers' => [
        'coaches' => [
            'driver' => 'eloquent',
            'model' => Coach::class,
        ],
        'clients' => [
            'driver' => 'eloquent',
            'model' => Client::class,
        ],
    ],

    'passwords' => [
        'coaches' => [
            'provider' => 'coaches',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
    ],

    'password_timeout' => env('AUTH_PASSWORD_TIMEOUT', 10800),

];
