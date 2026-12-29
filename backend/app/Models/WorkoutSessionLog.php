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
        'session_label',
        'duration_minutes',
        'sets',
        'total_sets',
        'total_kg',
        'rating',
        'pain_present',
        'pain_zone',
        'comment',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'performed_at' => 'datetime',
            'sets' => 'array',
            'pain_present' => 'boolean',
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
            'sessionLabel' => $this->session_label,
            'durationMinutes' => $this->duration_minutes === null ? null : (int) $this->duration_minutes,
            'sets' => $this->sets,
            'totalSets' => (int) $this->total_sets,
            'totalKg' => $this->total_kg === null ? null : (float) $this->total_kg,
            'rating' => $this->rating === null ? null : (int) $this->rating,
            'painPresent' => (bool) $this->pain_present,
            'painZone' => $this->pain_zone,
            'comment' => $this->comment,
        ];
    }
}
