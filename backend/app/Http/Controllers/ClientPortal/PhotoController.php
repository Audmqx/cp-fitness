<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\PhotoConsent;
use App\Models\ProgressPhoto;
use App\Services\JpegCleaner;
use App\Services\Photos;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PhotoController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Photos::list($request->user()));
    }

    public function consent(Request $request)
    {
        $data = $request->validate([
            'granted' => ['required', 'boolean'],
            'textVersion' => ['required', 'string', Rule::in([PhotoConsent::TEXT_VERSION])],
            // « J'ai 18 ans ou plus et je serai seul(e) sur mes photos ».
            'adultAlone' => $request->boolean('granted') ? ['accepted'] : ['exclude'],
        ]);

        return DB::transaction(function () use ($request, $data) {
            $client = Client::lockForUpdate()->findOrFail($request->user()->id);

            // Un refus passe toujours ; un accord, seulement si la partie photos est proposée.
            if ($data['granted'] && ! in_array($closed = Photos::closed($client), [null, 'consent'], true)) {
                return response()->json(['message' => 'Les photos sont fermées.', 'closed' => $closed], 403);
            }

            $client->photoConsents()->create(['granted' => $data['granted'], 'text_version' => $data['textVersion']]);

            if (! $data['granted']) {
                Photos::erase($client);
            }

            return response()->json(Photos::list($client));
        });
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            // Demain : il peut déjà être minuit passé chez le client.
            'takenOn' => ['required', 'date_format:Y-m-d', 'after:2000-01-01', 'before_or_equal:tomorrow'],
            'view' => ['required', Rule::in(ProgressPhoto::VIEWS)],
            'photo' => ['required', 'file', 'max:2048'],
        ]);

        $jpeg = JpegCleaner::clean($request->file('photo')->getContent());

        if ($jpeg === null) {
            throw ValidationException::withMessages(['photo' => ['Cette image ne peut pas être lue.']]);
        }

        return DB::transaction(function () use ($request, $data, $jpeg) {
            // Verrou : une photo ne doit pas arriver juste après un retrait d'accord.
            $client = Client::lockForUpdate()->findOrFail($request->user()->id);

            if (! Photos::list($client)['canAdd']) {
                return response()->json(['message' => 'Les photos sont fermées.', 'closed' => Photos::closed($client) ?? 'ended'], 403);
            }

            if ($client->progressPhotos()->count() >= Photos::MAX_PER_CLIENT) {
                return response()->json(['message' => 'Trop de photos.', 'closed' => 'full'], 403);
            }

            Photos::add($client, $data['takenOn'], $data['view'], $jpeg);

            return response()->json(Photos::list($client));
        });
    }

    public function show(Request $request, int $photo)
    {
        return Photos::response($request->user(), $photo);
    }

    public function destroy(Request $request, int $photo)
    {
        Photos::delete([$request->user()->progressPhotos()->findOrFail($photo)]);

        return response()->json(Photos::list($request->user()));
    }
}
