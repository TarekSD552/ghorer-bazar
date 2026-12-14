<?php

namespace App\Modules\Payments\Models;

use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    protected $fillable = [
        'order_id',
        'gateway',
        'idempotency_key',
        'gateway_transaction_id',
        'gateway_reference',
        'status',
        'amount_paisa',
        'currency',
        'gateway_payload',
        'verified_at',
    ];

    protected function casts(): array
    {
        return [
            'gateway_payload' => 'array',
            'verified_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
