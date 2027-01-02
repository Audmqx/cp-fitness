<?php

namespace App\Http\Middleware;

use App\Services\DailyCleanup;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CleanDaily
{
    public function handle(Request $request, Closure $next): Response
    {
        DailyCleanup::afterResponse();

        return $next($request);
    }
}
