<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Http\Requests\Coach\SaveProgramRequest;
use App\Http\Requests\Coach\StoreClientRequest;
use App\Http\Requests\Coach\UpdateClientRequest;
use App\Mail\ClientInviteMail;
use App\Models\Client;
use App\Models\ClientProgram;
use App\Services\HealthData;
use App\Services\LoadHistory;
use App\Services\MeasureLog;
use App\Services\PasswordResetLinks;
use App\Services\Photos;
use App\Services\ProgramDefaults;
use App\Services\Retention;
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
        $clients = $request->user()->clients()->withMax('workoutSessionLogs', 'performed_at')->orderBy('updated_at', 'desc')->get();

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

        return response()->json($this->file($client));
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
            'messaging' => 'messaging',
            'photos' => 'photos',
            'coachingEndedOn' => 'coaching_ended_on',
            'noFollowUp' => 'no_follow_up',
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
        // À lire avant tout autre enregistrement, qui ferait oublier ce changement.
        $emailChanged = $client->wasChanged('email');

        // Le délai sans visite part de l'ouverture ; partie fermée, la date n'est pas gardée.
        if ($client->wasChanged('photos')) {
            $client->forceFill(['last_seen_at' => $client->photos ? now() : null])->save();
        }

        // Photos coupées par le coach, ou âge corrigé en mineur : rien n'est gardé.
        if (! Photos::offered($client)) {
            Photos::erase($client);
        }

        // Corrigé en mineur : avis médical dans tous les cas, le questionnaire d'adulte ne compte plus.
        if ($client->isMinor() && $client->health_check !== null) {
            $client->noteHealthCheck(null);
        }

        if (array_key_exists('healthCheck', $data)) {
            $client = $this->updateHealthCheck($client, $data['healthCheck']);
        }

        // Un lien déjà envoyé à l'ancienne adresse ne doit plus servir.
        if ($emailChanged) {
            PasswordResetLinks::forClients()->forget($client);
            $client->update(['invite_token' => null]);
        }

        return response()->json($client->toProfileArray());
    }

    public function destroy(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        DB::transaction(function () use ($client) {
            Retention::delete(Client::lockForUpdate()->findOrFail($client->id));
        });

        return response()->json(null, 204);
    }

    public function saveProgram(SaveProgramRequest $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $data = Arr::except($request->validated(), ['revision', 'draft']);
        $revision = $request->validated('revision');
        $asDraft = $request->boolean('draft');

        return DB::transaction(function () use ($client, $data, $revision, $asDraft) {
            $client = Client::lockForUpdate()->findOrFail($client->id);
            $program = $client->program ?? $client->program()->make(['data' => ProgramDefaults::emptyData(), 'revision' => 0]);

            // Enregistré entre-temps sur un autre écran : au coach de choisir, rien n'est écrasé en silence.
            // Une page d'avant la mise à jour du site n'envoie pas de version : elle ne doit pas publier un brouillon sans le savoir.
            if ($revision === null ? $program->draft !== null : $revision !== $program->revision) {
                return response()->json(['message' => 'Cette fiche a été modifiée sur un autre écran.', 'current' => $this->file($client)], 409);
            }

            $stored = $program->workingData();

            // Niveaux d'activité ou mesures non envoyés : garder ceux déjà enregistrés.
            foreach (['metabolism', 'measureLog'] as $key) {
                if (! isset($data[$key]) && isset($stored[$key])) {
                    $data[$key] = $stored[$key];
                }
            }

            if (! array_key_exists('startDate', $data) && array_key_exists('startDate', $stored)) {
                $data['startDate'] = $stored['startDate'];
            }

            // Sans accord du client, les données de santé envoyées sont ignorées.
            if (! $client->hasHealthConsent()) {
                $data = HealthData::replaceWith($data, $stored);
            } elseif ($client->isMinor()) {
                $data = HealthData::forMinor($data, $stored);
            }

            $visible = $program->visibleData();
            $program->fill([
                'data' => $asDraft ? [...$data, ...$visible] : $data,
                'draft' => $asDraft ? Arr::only($data, ClientProgram::DRAFT_KEYS) : null,
                'revision' => $program->revision + 1,
            ])->save();

            // Le poids se note à un seul endroit : un nouveau relevé met à jour celui du profil, qui sert aux calculs.
            // Supprimer un relevé ne fait pas revenir un poids plus ancien.
            $weight = MeasureLog::latestWeight($data['measureLog'] ?? []);
            $before = MeasureLog::latestWeight($stored['measureLog'] ?? []);

            if ($weight !== null && $weight !== $before && $weight['date'] >= ($before['date'] ?? '') && $client->hasHealthConsent() && ! $client->isMinor()) {
                $client->update(['weight_kg' => $weight['value']]);
            }

            return response()->json([
                ...$data,
                'revision' => $program->revision,
                'weightKg' => $client->toProfileArray()['weightKg'],
                'clientVersion' => $program->clientVersion(),
                // Le coach doit savoir si l'accord a changé pendant sa saisie.
                'healthConsent' => $client->toProfileArray()['healthConsent'],
            ]);
        });
    }

    /** Abandonne le brouillon : le coach repart de ce que voit le client. */
    public function discardDraft(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        $revision = $request->validate(['revision' => ['required', 'integer']])['revision'];

        return DB::transaction(function () use ($client, $revision) {
            $client = Client::lockForUpdate()->findOrFail($client->id);
            $program = $client->program;

            if ($program && $program->revision !== (int) $revision) {
                return response()->json(['message' => 'Ce brouillon a été modifié sur un autre écran.', 'current' => $this->file($client)], 409);
            }

            if ($program?->draft !== null) {
                $program->update(['draft' => null, 'revision' => $program->revision + 1]);
            }

            return response()->json($this->file($client));
        });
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

    public function sessionLoads(Request $request, Client $client)
    {
        $this->authorizeClient($request, $client);

        return response()->json(LoadHistory::lines(
            $client->workoutSessionLogs()->orderByDesc('performed_at')->orderByDesc('id')->limit(60)->get(['id', 'performed_at', 'sets']),
        ));
    }

    private function updateHealthCheck(Client $client, ?string $result): Client
    {
        return DB::transaction(function () use ($client, $result) {
            // Verrou : le client retire peut-être son accord, ou répond, au même instant.
            $client = Client::lockForUpdate()->findOrFail($client->id);

            // Jamais « vu » sans avis demandé, ni sans l'accord santé du client.
            if ($result === null ? $client->healthCheck() !== null : $client->healthCheck() === 'medical') {
                $client->noteHealthCheck($result);
            }

            return $client;
        });
    }

    private function file(Client $client): array
    {
        $program = $client->program;

        return [
            'client' => $client->toProfileArray(),
            'program' => $program?->workingData() ?? ProgramDefaults::emptyData(),
            'revision' => $program->revision ?? 0,
            'clientVersion' => $program?->clientVersion(),
        ];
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
