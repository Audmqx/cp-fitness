<?php

namespace App\Http\Controllers\Coach;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class LibraryController extends Controller
{
    public function show(Request $request)
    {
        return response()->json($request->user()->library ?? ['exercises' => [], 'foods' => []]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'exercises' => ['present', 'array'],
            'foods' => ['present', 'array'],
        ]);

        $coach = $request->user();
        $coach->update(['library' => $data]);

        return response()->json($coach->library);
    }
}
