<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WorkoutSessionLog extends Model
{
    use HasFactory;

    protected $table = 'workout_sessions_log';

    public $timestamps = false;

    protected $fillable = [
        'client_id',
        'client_uuid',
        'performed_at',
        'session_id',
        'session_label',
        'planned',
        'duration_minutes',
        'sets',
        'total_sets',
        'total_kg',
        'rating',
        'pain_present',
        'pain_zone',
        'pain_handled_at',
        'comment',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'performed_at' => 'datetime',
            'sets' => 'array',
            'planned' => 'array',
            'pain_present' => 'boolean',
            'pain_handled_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'performedAt' => optional($this->performed_at)->toJSON(),
            'sessionId' => $this->session_id,
            'sessionLabel' => $this->session_label,
            'durationMinutes' => $this->duration_minutes === null ? null : (int) $this->duration_minutes,
            'sets' => $this->sets,
            'planned' => $this->planned,
            'totalSets' => (int) $this->total_sets,
            'totalKg' => $this->total_kg === null ? null : (float) $this->total_kg,
            'rating' => $this->rating === null ? null : (int) $this->rating,
            'painPresent' => $this->pain_present,
            'painZone' => $this->pain_zone,
            'comment' => $this->comment,
        ];
    }
}
