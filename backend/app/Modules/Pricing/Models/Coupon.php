<?php

namespace App\Modules\Pricing\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = [
        'code',
        'type',
        'value',
        'min_order_paisa',
        'max_discount_paisa',
        'usage_limit',
        'used_count',
        'starts_at',
        'ends_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function calculateDiscountPaisa(int $subtotalPaisa): int
    {
        if (! $this->is_active) {
            return 0;
        }
        $now = now();
        if ($this->starts_at && $now->lt($this->starts_at)) {
            return 0;
        }
        if ($this->ends_at && $now->gt($this->ends_at)) {
            return 0;
        }
        if ($this->usage_limit !== null && $this->used_count >= $this->usage_limit) {
            return 0;
        }
        if ($subtotalPaisa < $this->min_order_paisa) {
            return 0;
        }

        $discount = $this->type === 'percentage'
            ? (int) round($subtotalPaisa * ($this->value / 100))
            : (int) $this->value;

        if ($this->max_discount_paisa !== null) {
            $discount = min($discount, (int) $this->max_discount_paisa);
        }

        return min($discount, $subtotalPaisa);
    }
}
