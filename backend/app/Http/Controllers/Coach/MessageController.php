<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Message;
use App\Models\WorkoutSessionLog;
use App\Services\RequestAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    private const SILENT_DAYS = 7;

    private const ENDING_DAYS = 7;

    private const FORGOTTEN_DAYS = 60;

    public function index(Request $request, Client $client)
    {
        $this->own($request, $client);
        Message::purgeOld();

        return response()->json($this->thread($client));
    }

    public function store(Request $request, Client $client)
    {
        $this->own($request, $client);
        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
            // Dernière demande vue à l'écran : une demande arrivée entre-temps reste à lire.
            'upTo' => ['nullable', 'integer'],
        ]);

        return DB::transaction(function () use ($client, $data) {
            $client = Client::lockForUpdate()->findOrFail($client->id);

            if ($closed = $client->messagingClosed()) {
                return response()->json(['message' => 'Les échanges sont fermés.', 'closed' => $closed], 403);
            }

            $alreadyWaiting = $client->messages()->where('from_coach', true)->whereNull('read_at')->exists();
            $client->messages()->create(['from_coach' => true, 'kind' => 'reply', 'body' => $data['body']]);
            // Une gêne reste à traiter jusqu'à « Fait » : une réponse sur autre chose ne doit pas la faire disparaître.
            $answered = $client->messages()->where('from_coach', false)->whereNull('read_at')->where('id', '<=', $data['upTo'] ?? 0)
                ->get()->reject->reportsPain()->modelKeys();
            $client->messages()->whereKey($answered)->update(['read_at' => now()]);

            if (! $alreadyWaiting) {
                RequestAlerts::toClient($client);
            }

            return response()->json($this->thread($client));
        });
    }

    public function read(Request $request, Client $client)
    {
        $this->own($request, $client);
        $ids = $request->validate(['ids' => ['required', 'array', 'max:500'], 'ids.*' => ['integer']])['ids'];
        $client->messages()->where('from_coach', false)->whereNull('read_at')->whereIn('id', $ids)->update(['read_at' => now()]);

        return response()->json(null, 204);
    }

    /** Ce qui attend le coach : gênes d'abord, puis questions, points de la semaine et clients silencieux. */
    public function todo(Request $request)
    {
        Message::purgeOld();
        $all = $request->user()->clients()->with('program')->get()->keyBy('id');
        $clients = $all->where('status', 'active');
        $items = [];

        $waiting = Message::whereIn('client_id', $clients->keys())->where('from_coach', false)->whereNull('read_at')->orderBy('id')->get();
        foreach ($waiting as $message) {
            $pain = $message->reportsPain();
            $items[] = [
                'type' => $pain ? 'discomfort' : $message->kind,
                'clientId' => $message->client_id,
                'clientName' => $clients[$message->client_id]->name,
                'messageId' => $message->id,
                'logId' => null,
                'text' => $message->body,
                'zone' => $message->data['zone'] ?? null,
                'exercise' => $message->exercise,
                'data' => $message->data,
                'date' => $message->created_at->toJSON(),
            ];
        }

        $logs = WorkoutSessionLog::whereIn('client_id', $clients->keys())
            ->where('pain_present', true)->whereNull('pain_handled_at')->orderBy('id')->get();
        foreach ($logs as $log) {
            $items[] = [
                'type' => 'discomfort',
                'clientId' => $log->client_id,
                'clientName' => $clients[$log->client_id]->name,
                'messageId' => null,
                'logId' => $log->id,
                'text' => $log->comment,
                'zone' => $log->pain_zone,
                'exercise' => $log->session_label,
                'data' => null,
                'date' => $log->performed_at->toJSON(),
            ];
        }

        $last = WorkoutSessionLog::whereIn('client_id', $all->keys())->groupBy('client_id')
            ->selectRaw('client_id, max(performed_at) as last_at')->pluck('last_at', 'client_id');
        $silent = [];
        foreach ($clients->reject->hasEnded() as $client) {
            if (($end = $this->programEnd($client)) && $end->lte(now('Europe/Paris')->addDays(self::ENDING_DAYS))) {
                $items[] = $this->clientItem('ending', $client, $end->utc());
            }

            $since = isset($last[$client->id]) ? now()->parse($last[$client->id]) : $client->activated_at;
            $hasSessions = ($client->program?->data['sessions'] ?? []) !== [];
            if ($hasSessions && $since && $since->lt(now()->subDays(self::SILENT_DAYS))) {
                $items[] = $this->clientItem('silent', $client, $since);
                $silent[] = $client->id;
            }
        }

        foreach ($all as $client) {
            if ($client->healthCheck() === 'medical') {
                $items[] = $this->clientItem('medical', $client, $client->health_checked_on);
            }

            // Ouverte il y a longtemps, sans séance récente : sans date de fin, rien ne s'effacerait jamais.
            $limit = now()->subDays(self::FORGOTTEN_DAYS);
            $lastSign = isset($last[$client->id]) ? now()->parse($last[$client->id]) : $client->created_at;
            if ($client->coaching_ended_on === null && $lastSign->lt($limit) && ! in_array($client->id, $silent, true)) {
                $items[] = $this->clientItem('forgotten', $client, $lastSign);
            }
        }

        $order = array_flip(['discomfort', 'medical', 'question', 'checkin', 'ending', 'forgotten', 'silent']);
        usort($items, fn ($a, $b) => [$order[$a['type']], $a['date']] <=> [$order[$b['type']], $b['date']]);

        $open = $all->map(fn (Client $client) => $client->messagingClosed() === null);

        return response()->json(array_map(fn ($item) => [...$item, 'canReply' => $open[$item['clientId']]], $items));
    }

    public function painHandled(Request $request, WorkoutSessionLog $log)
    {
        $this->own($request, $log->client);
        $log->update(['pain_handled_at' => now()]);

        return response()->json(null, 204);
    }

    /** Ligne qui parle du client lui-même, sans message ni séance. */
    private function clientItem(string $type, Client $client, Carbon $date): array
    {
        return [
            'type' => $type,
            'clientId' => $client->id,
            'clientName' => $client->name,
            'messageId' => null,
            'logId' => null,
            'text' => null,
            'zone' => null,
            'exercise' => null,
            'data' => null,
            'date' => $date->toJSON(),
        ];
    }

    /** Dernier jour du programme vu par le client, à midi. Null sans date de début ou sans durée. */
    private function programEnd(Client $client): ?Carbon
    {
        $data = $client->program?->data ?? [];
        // Borne : une durée tapée par erreur ne doit pas bloquer toute la liste.
        $weeks = min(520, collect($data['phases'] ?? [])->sum(fn ($phase) => max(0, (int) round((float) ($phase['weeks'] ?? 0)))));

        return empty($data['startDate']) || $weeks === 0 ? null
            : Carbon::parse($data['startDate'].' 12:00', 'Europe/Paris')->addDays($weeks * 7 - 1);
    }

    private function thread(Client $client): array
    {
        $closed = $client->messagingClosed();

        // Fermés par le coach : il peut encore relire ce qui a été écrit.
        return ['closed' => $closed, 'messages' => $client->messages()->orderBy('id')->get()->map->toApiArray()];
    }

    private function own(Request $request, Client $client): void
    {
        abort_if($client->coach_id !== $request->user()->id, 404);
    }
}
