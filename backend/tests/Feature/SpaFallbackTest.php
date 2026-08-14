<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class SpaFallbackTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        File::put(public_path('index.html'), '<!doctype html><title>SPA marker</title>');
    }

    protected function tearDown(): void
    {
        File::delete(public_path('index.html'));
        parent::tearDown();
    }

    public function test_unknown_spa_route_serves_built_index_html(): void
    {
        $response = $this->get('/recettes');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_root_path_serves_built_index_html(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_multi_segment_spa_route_serves_built_index_html(): void
    {
        $response = $this->get('/entrainement/resume');

        $response->assertOk();
        $response->assertSee('SPA marker', false);
    }

    public function test_unknown_api_path_returns_json_not_spa_html(): void
    {
        $response = $this->getJson('/api/this-route-does-not-exist');

        $response->assertStatus(404);
        $response->assertHeader('content-type', 'application/json');
    }

    public function test_health_check_route_still_works(): void
    {
        $response = $this->get('/up');

        $response->assertOk();
    }
}
