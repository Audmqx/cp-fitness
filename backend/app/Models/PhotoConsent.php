<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Accord propre aux photos d'évolution, en plus de l'accord santé. */
class PhotoConsent extends Model
{
    /** Version du texte affiché au client. À changer avec `src/lib/photos.ts`. */
    public const TEXT_VERSION = 'photos-2027-01-02-1';

    public const UPDATED_AT = null;

    protected $fillable = ['client_id', 'granted', 'text_version'];

    protected function casts(): array
    {
        return ['granted' => 'boolean', 'created_at' => 'datetime'];
    }
}
