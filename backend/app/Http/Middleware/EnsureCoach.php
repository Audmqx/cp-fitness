<?php

namespace App\Http\Middleware;

use App\Models\Coach;
use App\Services\Photos;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCoach
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() instanceof Coach) {
            abort(403, 'Coach account required.');
        }

        Photos::cleanDaily();

        return $next($request);
    }
}
