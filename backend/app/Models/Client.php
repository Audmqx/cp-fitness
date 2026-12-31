<?php

namespace App\Models;

use App\Models\Concerns\HasInactivityLimit;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Client extends Authenticatable
{
    use HasApiTokens, HasFactory, HasInactivityLimit, Notifiable;

    public const INACTIVITY_DAYS = 90;

    public const INVITE_VALID_DAYS = 14;

    protected $fillable = [
        'coach_id',
        'name',
        'email',
        'password',
        'phone',
        'sex',
        'age',
        'height_cm',
        'weight_kg',
        'level',
        'program_duration_weeks',
        'status',
        'invite_token',
        'invited_at',
        'activated_at',
    ];

    protected $hidden = [
        'password',
        'invite_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'invited_at' => 'datetime',
            'activated_at' => 'datetime',
        ];
    }

    /** Sans tenir compte des majuscules : PostgreSQL les distingue, pas les personnes. */
    public static function findByEmail(string $email): ?self
    {
        return static::whereRaw('lower(email) = ?', [mb_strtolower(trim($email))])->first();
    }

    public function coach()
    {
        return $this->belongsTo(Coach::class);
    }

    public function program()
    {
        return $this->hasOne(ClientProgram::class);
    }

    public function workoutSessionLogs()
    {
        return $this->hasMany(WorkoutSessionLog::class);
    }

    public function healthConsents()
    {
        return $this->hasMany(HealthConsent::class);
    }

    public function latestHealthConsent(): ?HealthConsent
    {
        return $this->healthConsents()->latest('id')->first();
    }

    public static function isMinorAge(mixed $age): bool
    {
        return is_numeric($age) && $age < 18;
    }

    public function isMinor(): bool
    {
        return self::isMinorAge($this->age);
    }

    public function hasHealthConsent(): bool
    {
        $consent = $this->latestHealthConsent();

        return $consent !== null && $consent->granted && $consent->text_version === HealthConsent::TEXT_VERSION;
    }

    public function healthConsentArray(): array
    {
        $consent = $this->latestHealthConsent();

        // Un accord ne vaut que pour le texte lu : si le texte a changé, la question est reposée. Un refus reste un refus.
        if ($consent?->granted && ! $this->hasHealthConsent()) {
            $consent = null;
        }

        return [
            'status' => $consent === null ? 'pending' : ($consent->granted ? 'granted' : 'refused'),
            'answeredAt' => $consent?->created_at?->toJSON(),
        ];
    }

    public function toSummaryArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'status' => $this->status,
            'level' => $this->level,
            'updatedAt' => optional($this->updated_at)->toJSON(),
        ];
    }

    public function toProfileArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'sex' => $this->sex,
            'age' => $this->age === null ? null : (int) $this->age,
            'heightCm' => $this->height_cm === null ? null : (int) $this->height_cm,
            'weightKg' => $this->weight_kg === null ? null : (float) $this->weight_kg,
            'level' => $this->level,
            'programDurationWeeks' => $this->program_duration_weeks === null ? null : (int) $this->program_duration_weeks,
            'status' => $this->status,
            'healthConsent' => $this->healthConsentArray(),
        ];
    }
}
