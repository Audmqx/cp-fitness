<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Services\LegacyProgramImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InvoiceRemovalTest extends TestCase
{
    use RefreshDatabase;

    private function createClient(string $name = 'Client Test'): Client
    {
        $coach = Coach::firstOrCreate(['email' => 'coach@example.com'], ['name' => 'Coach', 'password' => 'x']);
        Sanctum::actingAs($coach, ['coach']);

        return $coach->clients()->create(['name' => $name, 'status' => 'active']);
    }

    public function test_the_migration_only_removes_the_invoice(): void
    {
        $before = '{"objectives":{"primary":"Été"},"wellbeing":{},"phases":[],"load":22.0,"invoice":{"number":"TEST-1"}}';
        $untouched = '{"objectives":{"primary":"Autre"}}';
        $first = $this->createClient()->id;
        $second = $this->createClient('Autre')->id;
        DB::table('client_programs')->insert([
            ['client_id' => $first, 'data' => $before, 'updated_at' => '2026-01-01 00:00:00'],
            ['client_id' => $second, 'data' => $untouched, 'updated_at' => '2026-01-01 00:00:00'],
        ]);

        $migration = require database_path('migrations/2026_12_30_180000_remove_invoice_from_client_programs.php');
        $migration->up();
        $migration->up();

        $row = DB::table('client_programs')->where('client_id', $first)->first();
        $expected = json_decode($before);
        unset($expected->invoice);
        $this->assertEquals($expected, json_decode($row->data));
        $this->assertStringContainsString('"wellbeing":{}', $row->data);
        $this->assertSame('2026-01-01 00:00:00', $row->updated_at);
        $this->assertSame($untouched, DB::table('client_programs')->where('client_id', $second)->value('data'));
    }

    public function test_an_invoice_sent_by_an_old_page_is_ignored(): void
    {
        $client = $this->createClient();
        $program = LegacyProgramImporter::emptyData() + ['invoice' => ['number' => 'TEST-1']];

        $this->putJson("/api/coach/clients/{$client->id}/program", $program)->assertOk()->assertJsonMissingPath('invoice');

        $this->assertArrayNotHasKey('invoice', $client->program()->first()->data);
    }
}
