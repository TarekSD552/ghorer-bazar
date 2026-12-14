<?php

namespace App\Modules\Catalog\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Product extends Model
{
    use LogsActivity;

    protected $fillable = [
        'category_id',
        'display_slugs',
        'name',
        'name_bn',
        'slug',
        'sku_prefix',
        'short_description',
        'description',
        'badge',
        'is_featured',
        'is_certified',
        'is_active',
        'rating_avg',
        'rating_count',
        'meta_title',
        'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'display_slugs' => 'array',
            'is_featured' => 'boolean',
            'is_certified' => 'boolean',
            'is_active' => 'boolean',
            'rating_avg' => 'float',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['name', 'category_id', 'badge', 'is_featured', 'is_active'])
            ->logOnlyDirty();
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}
