<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Facturation faite dans Abby : efface les anciens brouillons de devis/facture des dossiers clients.
 * Irréversible, décidé par Charles le 30/12/2026 : ses vraies factures n'ont jamais été faites sur le site.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            foreach (DB::table('client_programs')->lockForUpdate()->get(['id', 'data']) as $row) {
                // Décodé en objets pour ne pas transformer les {} vides en [].
                $data = json_decode($row->data, false, 512, JSON_THROW_ON_ERROR);

                if (! is_object($data) || ! property_exists($data, 'invoice')) {
                    continue;
                }

                unset($data->invoice);

                DB::table('client_programs')->where('id', $row->id)->update([
                    'data' => json_encode($data, JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION),
                ]);
            }
        });
    }

    public function down(): void
    {
        // Rien à restaurer.
    }
};
