<?php

namespace App\Http\Controllers\ClientPortal;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ProgramController extends Controller
{
    public function show(Request $request)
    {
        $client = $request->user();
        $data = optional($client->program)->data ?? [];

        return response()->json([
            'client' => ['name' => $client->name],
            'coach' => ['name' => $client->coach->name, 'phone' => $client->coach->phone],
            'sessions' => $data['sessions'] ?? [],
        ]);
    }
}
