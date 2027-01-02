<?php

namespace App\Models;

use App\Models\Concerns\HasInactivityLimit;
use App\Services\Photos;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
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
        'messaging',
        'photos',
        'coaching_ended_on',
        'no_follow_up',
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
            'messaging' => 'boolean',
            'photos' => 'boolean',
            'coaching_ended_on' => 'date:Y-m-d',
            'no_follow_up' => 'boolean',
            'health_checked_on' => 'date:Y-m-d',
            'last_seen_at' => 'datetime',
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

    public function messages()
    {
        return $this->hasMany(Message::class);
    }

    public function progressPhotos()
    {
        return $this->hasMany(ProgressPhoto::class);
    }

    public function photoConsents()
    {
        return $this->hasMany(PhotoConsent::class);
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

    public function hasEnded(): bool
    {
        return $this->coaching_ended_on !== null && $this->coaching_ended_on->toDateString() <= today('Europe/Paris')->toDateString();
    }

    /**
     * Questionnaire de santé avant la première séance : null s'il n'est pas proposé, sinon « todo », « clear »
     * (aucun oui), « medical » (avis médical demandé) ou « seen » (avis montré au coach). Reposé au bout d'un an.
     */
    public function healthCheck(): ?string
    {
        return match (true) {
            // Mineur : avis médical demandé dans tous les cas, sans questionnaire.
            ! is_numeric($this->age) || $this->isMinor() || $this->hasEnded() || ! $this->hasHealthConsent() => null,
            $this->health_check === 'medical' => 'medical',
            $this->health_check === null || $this->health_checked_on->lt(today()->subYearNoOverflow()) => 'todo',
            default => $this->health_check,
        };
    }

    public function noteHealthCheck(?string $result): void
    {
        $this->forceFill(['health_check' => $result, 'health_checked_on' => $result === null ? null : today('Europe/Paris')])->save();
    }

    public function hasHealthConsent(): bool
    {
        $consent = $this->latestHealthConsent();

        return $consent !== null && $consent->granted && $consent->text_version === HealthConsent::TEXT_VERSION;
    }

    /**
     * Pourquoi les échanges écrits sont fermés, ou null s'ils sont ouverts. Un texte libre peut parler de santé : il faut
     * l'accord du client. Un mineur échange avec son coach en présence ou par ses parents, pas par écrit ici.
     */
    public function messagingClosed(): ?string
    {
        return match (true) {
            $this->isMinor() => 'minor',
            $this->hasEnded() => 'ended',
            ! $this->messaging => 'coach',
            ! $this->hasHealthConsent() => 'consent',
            default => null,
        };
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
            'check' => $check = $this->healthCheck(),
            'checkedOn' => in_array($check, [null, 'todo'], true) ? null : $this->health_checked_on->toDateString(),
        ];
    }

    public function toSummaryArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'status' => $this->status,
            'ended' => $this->hasEnded(),
            'level' => $this->level,
            'updatedAt' => optional($this->updated_at)->toJSON(),
            'lastSessionAt' => $this->workout_session_logs_max_performed_at ? Carbon::parse($this->workout_session_logs_max_performed_at)->toJSON() : null,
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
            'messaging' => $this->messaging,
            'photos' => (bool) $this->photos,
            'coachingEndedOn' => $this->coaching_ended_on?->toDateString(),
            'noFollowUp' => (bool) $this->no_follow_up,
            'lastPhotoOn' => Photos::visible($this)->last()?->taken_on->toDateString(),
            'healthConsent' => $this->healthConsentArray(),
        ];
    }
}
