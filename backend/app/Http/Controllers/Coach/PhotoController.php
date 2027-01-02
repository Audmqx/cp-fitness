<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\Photos;
use Illuminate\Http\Request;

/** Le coach regarde et peut retirer une photo inadaptée. Il n'en ajoute pas. */
class PhotoController extends Controller
{
    public function index(Request $request, int $client)
    {
        return response()->json(Photos::list($this->own($request, $client)));
    }

    public function show(Request $request, int $client, int $photo)
    {
        return Photos::response($this->own($request, $client), $photo);
    }

    public function destroy(Request $request, int $client, int $photo)
    {
        $owned = $this->own($request, $client);
        Photos::delete([$owned->progressPhotos()->findOrFail($photo)]);

        return response()->json(Photos::list($owned));
    }

    private function own(Request $request, int $client): Client
    {
        return $request->user()->clients()->findOrFail($client);
    }
}
