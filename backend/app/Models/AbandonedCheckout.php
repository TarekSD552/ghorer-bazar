<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AbandonedCheckout extends Model
{
    protected $fillable = [
        'session_id',
        'customer_name',
        'customer_phone',
        'district',
        'address_line',
        'payment_method',
        'cart_items',
        'subtotal_paisa',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'cart_items' => 'array',
        ];
    }

    public static function ensureTable(): void
    {
        if (! Schema::hasTable('abandoned_checkouts')) {
            Schema::create('abandoned_checkouts', function (Blueprint $table) {
                $table->id();
                $table->string('session_id', 100)->unique();
                $table->string('customer_name', 120)->nullable();
                $table->string('customer_phone', 40)->nullable();
                $table->string('district', 80)->nullable();
                $table->string('address_line', 300)->nullable();
                $table->string('payment_method', 30)->nullable();
                $table->json('cart_items')->nullable();
                $table->integer('subtotal_paisa')->default(0);
                $table->string('status', 30)->default('abandoned');
                $table->string('notes', 300)->nullable();
                $table->timestamps();
            });
        }
    }
}
