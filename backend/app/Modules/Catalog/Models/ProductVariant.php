<?php

namespace App\Modules\Catalog\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class ProductVariant extends Model
{
    use LogsActivity;

    protected $fillable = [
        'product_id',
        'sku',
        'name',
        'price_paisa',
        'compare_at_price_paisa',
        'stock_qty',
        'reserved_qty',
        'attributes',
        'image_url',
        'is_default',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'attributes' => 'array',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['sku', 'price_paisa', 'compare_at_price_paisa', 'stock_qty', 'is_active'])
            ->logOnlyDirty();
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function availableQty(): int
    {
        return max(0, $this->stock_qty - $this->reserved_qty);
    }
}
