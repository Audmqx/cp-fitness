<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\HealthConsent;
use App\Services\HealthData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class HealthConsentController extends Controller
{
    public function show(Request $request)
    {
        return response()->json($request->user()->healthConsentArray());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'granted' => ['required', 'boolean'],
            'textVersion' => ['required', 'string', Rule::in([HealthConsent::TEXT_VERSION])],
        ]);

        $client = DB::transaction(function () use ($request, $data) {
            $client = Client::lockForUpdate()->findOrFail($request->user()->id);

            $client->healthConsents()->create([
                'granted' => $data['granted'],
                'text_version' => $data['textVersion'],
            ]);

            if (! $data['granted']) {
                HealthData::erase($client);
            }

            return $client;
        });

        return response()->json($client->healthConsentArray());
    }
}
