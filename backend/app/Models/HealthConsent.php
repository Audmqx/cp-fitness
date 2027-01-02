<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HealthConsent extends Model
{
    /** Version du texte affiché au client. À changer avec `src/lib/health-consent.ts`. */
    public const TEXT_VERSION = '2027-01-04-10';

    public const UPDATED_AT = null;

    protected $fillable = [
        'client_id',
        'granted',
        'text_version',
    ];

    protected function casts(): array
    {
        return [
            'granted' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }
}
