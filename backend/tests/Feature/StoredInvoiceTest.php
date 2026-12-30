<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Services\LegacyProgramImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Les devis/factures ne sont plus proposés, mais ceux déjà enregistrés ne doivent pas disparaître en silence.
 */
class StoredInvoiceTest extends TestCase
{
    use RefreshDatabase;

    private const INVOICE = ['number' => 'TEST-1', 'lines' => [['description' => 'Séance', 'qty' => 1, 'unitPrice' => 10]]];

    private function clientWithProgram(array $program): Client
    {
        $coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $client = $coach->clients()->create(['name' => 'Client Test', 'status' => 'active']);
        $client->program()->create(['data' => $program]);
        Sanctum::actingAs($coach, ['coach']);

        return $client;
    }

    public function test_a_stored_invoice_is_hidden_but_survives_a_save(): void
    {
        $client = $this->clientWithProgram(LegacyProgramImporter::emptyData() + ['invoice' => self::INVOICE]);

        $this->getJson("/api/coach/clients/{$client->id}")->assertOk()->assertJsonMissingPath('program.invoice');

        $program = LegacyProgramImporter::emptyData();
        $program['objectives']['primary'] = 'Prise de muscle';
        // Un navigateur resté sur l'ancienne page peut encore envoyer une facture : elle est ignorée.
        $program['invoice'] = ['number' => 'AUTRE'];

        $this->putJson("/api/coach/clients/{$client->id}/program", $program)->assertOk()->assertJsonMissingPath('invoice');

        $stored = $client->program()->first()->data;
        $this->assertSame('Prise de muscle', $stored['objectives']['primary']);
        $this->assertEquals(self::INVOICE, $stored['invoice']);
    }

    public function test_a_program_without_invoice_never_gets_one(): void
    {
        $client = $this->clientWithProgram(LegacyProgramImporter::emptyData());

        $this->putJson("/api/coach/clients/{$client->id}/program", LegacyProgramImporter::emptyData() + ['invoice' => self::INVOICE])
            ->assertOk();

        $this->assertArrayNotHasKey('invoice', $client->program()->first()->data);
    }
}
