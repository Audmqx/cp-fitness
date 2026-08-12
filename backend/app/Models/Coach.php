<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Coach extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'coach';

    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'logo_path',
        'library',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'library' => 'array',
        ];
    }

    public function clients()
    {
        return $this->hasMany(Client::class);
    }
}
