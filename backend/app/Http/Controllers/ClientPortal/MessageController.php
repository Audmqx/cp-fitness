<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Message;
use App\Services\RequestAlerts;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class MessageController extends Controller
{
    public function index(Request $request)
    {
        Message::purgeOld();
        $client = $request->user();
        $closed = $client->messagingClosed();

        return response()->json([
            'closed' => $closed,
            'checkinDone' => $this->checkinDone($client),
            'messages' => $closed ? [] : $client->messages()->orderBy('id')->get()->map->toApiArray(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'clientUuid' => ['required', 'string', 'max:64'],
            'kind' => ['required', Rule::in(Message::CLIENT_KINDS)],
            'writtenAt' => ['required', 'date'],
            'exercise' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string', 'max:2000', 'required_if:kind,question'],
            'data' => ['nullable', 'array:energy,difficulty,pain,zone', 'required_if:kind,checkin,discomfort'],
            'data.energy' => ['nullable', 'integer', 'between:1,5', 'required_if:kind,checkin'],
            'data.difficulty' => ['nullable', Rule::in(['easy', 'right', 'hard']), 'required_if:kind,checkin'],
            'data.pain' => ['nullable', 'boolean', 'required_if:kind,checkin'],
            'data.zone' => ['nullable', 'string', 'max:255', 'required_if:kind,discomfort'],
        ]);

        return DB::transaction(function () use ($request, $data) {
            $client = Client::lockForUpdate()->findOrFail($request->user()->id);

            if ($closed = $client->messagingClosed()) {
                return response()->json(['message' => 'Les échanges sont fermés.', 'closed' => $closed], 403);
            }

            $status = match (true) {
                $client->messages()->where('client_uuid', $data['clientUuid'])->exists() => 'duplicate',
                // Écrit avant un refus, arrivé après : ce que le client a fait effacer ne revient pas.
                $this->writtenBeforeRefusal($client, $data['writtenAt']) => 'dropped',
                default => 'created',
            };

            if ($status === 'created') {
                // Un seul e-mail tant que le coach n'a pas ouvert la première demande.
                $alreadyWaiting = $client->messages()->where('from_coach', false)->whereNull('read_at')->exists();
                $message = $client->messages()->make([
                    'client_uuid' => $data['clientUuid'],
                    'kind' => $data['kind'],
                    'exercise' => $data['exercise'] ?? null,
                    'body' => $data['body'] ?? null,
                    'data' => $data['data'] ?? null,
                ]);
                // Date d'écriture : un point fait dimanche sans réseau compte pour sa semaine, même reçu lundi.
                $message->created_at = Carbon::parse($data['writtenAt'])->utc()->min(now())->max(now()->subDays(30));
                $message->save();
                if (! $alreadyWaiting || $data['kind'] === 'discomfort' || ($data['data']['pain'] ?? false)) {
                    RequestAlerts::toCoach($client);
                }
            }

            return response()->json(['status' => $status]);
        });
    }

    public function read(Request $request)
    {
        $upTo = $request->validate(['upTo' => ['required', 'integer']])['upTo'];
        $request->user()->messages()->where('from_coach', true)->whereNull('read_at')->where('id', '<=', $upTo)->update(['read_at' => now()]);

        return response()->json(null, 204);
    }

    private function writtenBeforeRefusal(Client $client, string $writtenAt): bool
    {
        $refusal = $client->healthConsents()->where('granted', false)->latest('id')->first();

        return $refusal !== null && Carbon::parse($writtenAt)->lte($refusal->created_at);
    }

    /** Proposé une fois par semaine, du lundi au dimanche, à l'heure de Paris. */
    private function checkinDone(Client $client): bool
    {
        return $client->messages()->where('kind', 'checkin')
            ->where('created_at', '>=', now('Europe/Paris')->startOfWeek()->utc())->exists();
    }
}
