<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('orders') && ! Schema::hasColumn('orders', 'deleted_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->softDeletes();
            });
        }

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

    public function down(): void
    {
        if (Schema::hasTable('orders') && Schema::hasColumn('orders', 'deleted_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropSoftDeletes();
            });
        }
        Schema::dropIfExists('abandoned_checkouts');
    }
};
