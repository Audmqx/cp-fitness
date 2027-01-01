<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Échange entre le client et le coach. Peut parler de santé : tout part quand l'accord santé est retiré. */
class Message extends Model
{
    /** Ce que le client peut envoyer ; le coach n'envoie que des réponses (`reply`). */
    public const CLIENT_KINDS = ['question', 'discomfort', 'checkin'];

    public const KEEP_MONTHS = 12;

    protected $fillable = ['client_uuid', 'from_coach', 'kind', 'exercise', 'body', 'data', 'read_at'];

    protected function casts(): array
    {
        return ['from_coach' => 'boolean', 'data' => 'array', 'read_at' => 'datetime'];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function reportsPain(): bool
    {
        return $this->kind === 'discomfort' || ($this->data['pain'] ?? false);
    }

    /** Pas de tâche planifiée sur le serveur : le ménage se fait à chaque lecture ou envoi. */
    public static function purgeOld(): void
    {
        static::where('created_at', '<', now()->subMonths(self::KEEP_MONTHS))->delete();
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'clientUuid' => $this->client_uuid,
            'fromCoach' => $this->from_coach,
            'kind' => $this->kind,
            'exercise' => $this->exercise,
            'body' => $this->body,
            'data' => $this->data,
            'read' => $this->read_at !== null,
            'createdAt' => $this->created_at->toJSON(),
        ];
    }
}
