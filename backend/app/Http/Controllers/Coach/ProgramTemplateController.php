<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use App\Models\ProgramTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ProgramTemplateController extends Controller
{
    public function index(Request $request)
    {
        return response()->json($request->user()->programTemplates()->orderBy('name')->get()->map->toApiArray());
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $template = $request->user()->programTemplates()->create(['name' => $data['name'], 'data' => Arr::except($data, 'name'), 'revision' => 1]);

        return response()->json($template->toApiArray());
    }

    public function update(Request $request, int $template)
    {
        $data = $this->validated($request);
        $revision = $request->validate(['revision' => ['required', 'integer']])['revision'];

        return DB::transaction(function () use ($request, $template, $data, $revision) {
            $stored = $this->find($request, $template, lock: true);

            if ($stored->revision !== $revision) {
                return response()->json(['message' => 'Ce modèle a été modifié sur un autre écran.', 'current' => $stored->toApiArray()], 409);
            }

            $stored->update(['name' => $data['name'], 'data' => Arr::except($data, 'name'), 'revision' => $revision + 1]);

            return response()->json($stored->toApiArray());
        });
    }

    public function destroy(Request $request, int $template)
    {
        $this->find($request, $template)->delete();

        return response()->json(null, 204);
    }

    private function find(Request $request, int $id, bool $lock = false): ProgramTemplate
    {
        return $request->user()->programTemplates()->when($lock, fn ($query) => $query->lockForUpdate())->findOrFail($id);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'level' => ['nullable', 'string', 'max:60'],
            'sessions' => ['present', 'array', 'max:30'],
            'phases' => ['present', 'array', 'max:60'],
            'weeklySchedule' => ['present', 'array', 'max:60'],
        ]);

        return [...$data, 'description' => $data['description'] ?? '', 'level' => $data['level'] ?? ''];
    }
}
