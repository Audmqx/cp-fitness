<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;

class ClientProgram extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_id',
        'data',
        'draft',
        'revision',
    ];

    /** Ce que le client voit et que le coach peut préparer en brouillon. Bilan, santé et mesures s'enregistrent toujours. */
    public const DRAFT_KEYS = ['startDate', 'sessions', 'phases', 'weeklySchedule', 'nutrition'];

    protected function casts(): array
    {
        return [
            'data' => 'array',
            'draft' => 'array',
            'revision' => 'integer',
        ];
    }

    /** Dossier tel que le coach le travaille : avec son brouillon s'il en a un. */
    public function workingData(): array
    {
        return [...($this->data ?? []), ...($this->draft ?? [])];
    }

    /** Version vue par le client, seulement si elle diffère de celle du coach. */
    public function clientVersion(): ?array
    {
        return $this->draft === null ? null : $this->visibleData();
    }

    /** Partie vue par le client. Date absente d'un ancien dossier : vide, pour ne pas laisser passer celle du brouillon. */
    public function visibleData(): array
    {
        return ['startDate' => null, ...Arr::only($this->data ?? [], self::DRAFT_KEYS)];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }
}
