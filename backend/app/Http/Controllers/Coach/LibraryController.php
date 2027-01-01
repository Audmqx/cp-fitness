<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Models\Coach;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class LibraryController extends Controller
{
    public function show(Request $request)
    {
        return response()->json($this->payload($request->user()));
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'exercises' => ['present', 'array'],
            'foods' => ['present', 'array'],
            // Absente d'une page restée ouverte pendant une mise à jour du site.
            'revision' => ['sometimes', 'nullable', 'integer'],
        ]);

        return DB::transaction(function () use ($request, $data) {
            $coach = Coach::lockForUpdate()->findOrFail($request->user()->id);

            if (isset($data['revision']) && $data['revision'] !== (int) $coach->library_revision) {
                return response()->json(['message' => 'La bibliothèque a été modifiée sur un autre écran.', 'current' => $this->payload($coach)], 409);
            }

            $coach->update(['library' => Arr::except($data, 'revision'), 'library_revision' => $coach->library_revision + 1]);

            return response()->json($this->payload($coach));
        });
    }

    private function payload(Coach $coach): array
    {
        return [...($coach->library ?? ['exercises' => [], 'foods' => []]), 'revision' => (int) $coach->library_revision];
    }
}
