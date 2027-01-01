<?php

namespace App\Models;

use App\Models\Concerns\HasInactivityLimit;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\HasApiTokens;

class Coach extends Authenticatable
{
    use HasApiTokens, HasFactory, HasInactivityLimit, Notifiable;

    /** Plus court que pour un client : ce compte ouvre tous les dossiers. */
    public const INACTIVITY_DAYS = 30;

    protected $table = 'coach';

    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'logo_path',
        'library',
        'library_revision',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'library' => 'array',
            'library_revision' => 'integer',
        ];
    }

    /** Sans tenir compte des majuscules : PostgreSQL les distingue, pas les personnes. */
    public static function findByEmail(string $email): ?self
    {
        return static::whereRaw('lower(email) = ?', [mb_strtolower(trim($email))])->first();
    }

    /** Redemandé avant un changement sensible : une session volée ne doit pas suffire. */
    public function assertPassword(string $password): void
    {
        if (! Hash::check($password, $this->password)) {
            throw ValidationException::withMessages(['currentPassword' => ['Mot de passe actuel incorrect.']]);
        }
    }

    public function clients()
    {
        return $this->hasMany(Client::class);
    }

    public function programTemplates()
    {
        return $this->hasMany(ProgramTemplate::class);
    }
}
