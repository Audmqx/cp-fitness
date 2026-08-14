<?php

namespace Tests\Feature;

use Tests\TestCase;

class UnauthenticatedApiRequestTest extends TestCase
{
    public function test_unauthenticated_api_request_without_accept_header_returns_json_401_not_500(): void
    {
        // Regression test: this API-only backend has no named "login" route.
        // Laravel's default unauthenticated() handler redirects to route('login')
        // whenever the request doesn't explicitly send Accept: application/json
        // (e.g. a bare curl/fetch call) — RouteNotFoundException, 500. The real
        // frontend is unaffected (axios always sends the JSON Accept header), but
        // any other client hitting a protected route without it would hit this.
        $response = $this->get('/api/coach/clients');

        $response->assertStatus(401);
        $response->assertHeader('content-type', 'application/json');
    }
}
