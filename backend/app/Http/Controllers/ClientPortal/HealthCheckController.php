<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Questionnaire de santé avant la première séance. Les réponses restent sur l'appareil : seul le résultat arrive ici. */
class HealthCheckController extends Controller
{
    public function store(Request $request)
    {
        $result = $request->validate(['result' => ['required', Rule::in(['clear', 'medical'])]])['result'];

        return DB::transaction(function () use ($request, $result) {
            // Verrou : le résultat ne doit pas arriver juste après un retrait d'accord.
            $client = Client::lockForUpdate()->findOrFail($request->user()->id);

            // Un avis médical demandé se lève avec le coach, pas en répondant de nouveau.
            if (in_array($client->healthCheck(), [null, 'medical'], true)) {
                return response()->json(['message' => 'Le questionnaire n’est pas demandé.', ...$client->healthConsentArray()], 409);
            }

            $client->noteHealthCheck($result);

            return response()->json($client->healthConsentArray());
        });
    }
}
