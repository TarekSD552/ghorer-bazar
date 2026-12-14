<?php

namespace App\Modules\Cart\Models;

use App\Modules\Catalog\Models\ProductVariant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cart extends Model
{
    protected $fillable = ['user_id', 'guest_token', 'coupon_code'];

    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }
}
