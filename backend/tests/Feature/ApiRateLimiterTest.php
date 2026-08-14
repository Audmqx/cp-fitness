<?php

namespace Tests\Feature;

use Tests\TestCase;

class ApiRateLimiterTest extends TestCase
{
    public function test_api_routes_do_not_500_due_to_a_missing_named_rate_limiter(): void
    {
        // Regression test: enabling $middleware->throttleApi() in bootstrap/app.php
        // requires a matching RateLimiter::for('api', ...) definition (e.g. in
        // AppServiceProvider::boot()) or every API route throws
        // MissingRateLimiterException and 500s, including on well-formed requests.
        $response = $this->postJson('/api/coach/login', []);

        $response->assertStatus(422);
    }
}
