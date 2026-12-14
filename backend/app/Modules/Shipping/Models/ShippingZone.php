<?php

namespace App\Modules\Shipping\Models;

use Illuminate\Database\Eloquent\Model;

class ShippingZone extends Model
{
    protected $fillable = [
        'name',
        'region_code',
        'base_rate_paisa',
        'free_shipping_threshold_paisa',
        'estimated_days',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function calculateRatePaisa(int $subtotalPaisa): int
    {
        if ($this->free_shipping_threshold_paisa !== null && $subtotalPaisa >= $this->free_shipping_threshold_paisa) {
            return 0;
        }

        return (int) $this->base_rate_paisa;
    }
}
