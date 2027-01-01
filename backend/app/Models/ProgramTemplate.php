<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Programme type du coach : aucune donnée de client. */
class ProgramTemplate extends Model
{
    protected $fillable = ['name', 'data', 'revision'];

    protected function casts(): array
    {
        return ['data' => 'array', 'revision' => 'integer'];
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            ...$this->data,
            'revision' => $this->revision,
            'updatedAt' => $this->updated_at?->toJSON(),
        ];
    }
}
