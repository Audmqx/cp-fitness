<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Photo d'évolution ajoutée par le client. Le fichier se lit et s'efface par `App\Services\Photos`. */
class ProgressPhoto extends Model
{
    public const VIEWS = ['front', 'side', 'back'];

    public const KEEP_MONTHS = 24;

    public const UPDATED_AT = null;

    protected $fillable = ['client_id', 'taken_on', 'view', 'path'];

    protected function casts(): array
    {
        return ['taken_on' => 'date:Y-m-d', 'created_at' => 'datetime'];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function toApiArray(): array
    {
        return ['id' => $this->id, 'view' => $this->view, 'takenOn' => $this->taken_on->toDateString()];
    }
}
