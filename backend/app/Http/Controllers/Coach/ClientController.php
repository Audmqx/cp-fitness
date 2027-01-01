<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Http\Requests\Coach\SaveProgramRequest;
use App\Http\Requests\Coach\StoreClientRequest;
use App\Http\Requests\Coach\UpdateClientRequest;
use App\Mail\ClientInviteMail;
use App\Models\Client;
use App\Services\HealthData;
use App\Services\PasswordResetLinks;
use App\Services\ProgramDefaults;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class ClientController extends Controller
{
    public function index(Request $request)
    {
        $clients = $request->user()->clients()->orderBy('updated_at', 'desc')->get();

        return response()->json($clients->map->toSummaryArray());
    }

    public function store(StoreClientRequest $request)
    {
        $data = $request->validated();
        $token = Str::random(48);

        $client = $request->user()->clients()->create([
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'sex' => $data['sex'] ?? null,
            'age' => $data['age'] ?? null,
            'level' => $data['level'] ?? null,
            'program_duration_weeks' => $data['programDurationWeeks'] ?? null,
            'status' => 'invited',
            'invite_token' => $token,
            'invited_at' => now(),
        ]);

        $client->program()->create(['data' => ProgramDefaults::emptyData()]);

        $emailSent = $this->sendInviteEmail($request, $client, $token);

        return response()->json([
            'client' => $client->toProfileArray(),
            'inviteLink' => $this->inviteLink($token),
            'emailSent' => $emailSent,
        ]);
    }

    public function show(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        return response()->json([
            'client' => $client->toProfileArray(),
            'program' => optional($client->program)->data ?? ProgramDefaults::emptyData(),
        ]);
    }

    public function update(UpdateClientRequest $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $data = $request->validated();
        $columns = [
            'name' => 'name',
            'email' => 'email',
            'phone' => 'phone',
            'sex' => 'sex',
            'age' => 'age',
            'heightCm' => 'height_cm',
            'weightKg' => 'weight_kg',
            'level' => 'level',
            'programDurationWeeks' => 'program_duration_weeks',
        ];

        $mapped = [];
        foreach ($columns as $input => $column) {
            if (array_key_exists($input, $data)) {
                $mapped[$column] = $data[$input];
            }
        }

        // Poids et taille : seulement avec l'accord santé du client, et jamais pour un mineur.
        if (! $client->hasHealthConsent() || Client::isMinorAge($data['age'] ?? $client->age)) {
            $mapped = Arr::except($mapped, HealthData::PROFILE_COLUMNS);
        }

        $client->update($mapped);

        // Un lien déjà envoyé à l'ancienne adresse ne doit plus servir.
        if ($client->wasChanged('email')) {
            PasswordResetLinks::forClients()->forget($client);
        }

        return response()->json($client->toProfileArray());
    }

    public function destroy(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $client->delete();

        return response()->json(null, 204);
    }

    public function saveProgram(SaveProgramRequest $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $data = $request->validated();

        $data = DB::transaction(function () use ($client, $data) {
            $client = Client::lockForUpdate()->findOrFail($client->id);

            $stored = $client->program?->data ?? ProgramDefaults::emptyData();

            // Niveaux d'activité ou mesures non envoyés : garder ceux déjà enregistrés.
            foreach (['metabolism', 'measureLog'] as $key) {
                if (! isset($data[$key]) && isset($stored[$key])) {
                    $data[$key] = $stored[$key];
                }
            }

            // Sans accord du client, les données de santé envoyées sont ignorées.
            if (! $client->hasHealthConsent()) {
                $data = HealthData::replaceWith($data, $stored);
            } elseif ($client->isMinor()) {
                $data = HealthData::forMinor($data, $stored);
            }

            $client->program()->updateOrCreate(['client_id' => $client->id], ['data' => $data]);

            // Le coach doit savoir si l'accord a changé pendant sa saisie.
            return [...$data, 'healthConsent' => $client->toProfileArray()['healthConsent']];
        });

        return response()->json($data);
    }

    public function eraseHealthData(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        DB::transaction(function () use ($client) {
            HealthData::erase(Client::lockForUpdate()->findOrFail($client->id));
        });

        return $this->show($request, $client->fresh());
    }

    public function resendInvite(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $token = Str::random(48);
        $update = ['invite_token' => $token, 'invited_at' => now()];

        if ($client->status !== 'active') {
            $update['status'] = 'invited';
        }

        $client->update($update);

        $emailSent = $this->sendInviteEmail($request, $client, $token);

        return response()->json([
            'inviteLink' => $this->inviteLink($token),
            'emailSent' => $emailSent,
        ]);
    }

    public function workoutLogs(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $logs = $client->workoutSessionLogs()->orderBy('performed_at', 'desc')->paginate(20);

        return response()->json($logs->through(fn ($log) => $log->toApiArray()));
    }

    private function authorizeClient(Request $request, Client $client): void
    {
        if ($client->coach_id !== $request->user()->id) {
            abort(404);
        }
    }

    private function inviteLink(string $token): string
    {
        return rtrim(config('app.frontend_url'), '/').'/activer/'.$token;
    }

    private function sendInviteEmail(Request $request, Client $client, string $token): bool
    {
        if (! $client->email) {
            return false;
        }

        try {
            Mail::to($client->email)->send(new ClientInviteMail(
                clientName: $client->name,
                coachName: $request->user()->name,
                inviteLink: $this->inviteLink($token),
            ));

            return true;
        } catch (Throwable $exception) {
            Log::warning('Client invite email failed to send.', [
                'client_id' => $client->id,
                'exception' => $exception->getMessage(),
            ]);

            return false;
        }
    }
}
