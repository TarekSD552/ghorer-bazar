<?php

use App\Models\User;
use App\Modules\Catalog\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(\Database\Seeders\DatabaseSeeder::class);
});

it('returns health status', function () {
    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJsonPath('status', 'ok');
});

it('lists all 14 storefront navigation categories and seeded products', function () {
    $this->getJson('/api/v1/categories')
        ->assertOk()
        ->assertJsonCount(14, 'data');

    $this->getJson('/api/v1/products')
        ->assertOk()
        ->assertJsonStructure(['data' => [['id', 'name', 'slug', 'variants', 'images']]]);
});

it('places a transactional COD order and deducts variant stock', function () {
    $variant = ProductVariant::query()->where('sku', 'GB-OIL-2L')->firstOrFail();
    $initialStock = $variant->stock_qty;

    $response = $this->postJson('/api/v1/checkout/orders', [
        'customer_name' => 'Rahim Uddin',
        'customer_phone' => '01712345678',
        'payment_method' => 'cod',
        'shipping_zone_id' => 1,
        'shipping_address' => [
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'upazila' => 'Dhanmondi',
            'address_line' => 'House 12, Road 5',
        ],
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 2],
        ],
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.order.payment_method', 'cod')
        ->assertJsonPath('data.order.payment_status', 'pending');

    expect($variant->fresh()->stock_qty)->toBe($initialStock - 2);
});

it('never simulates online payment success and rolls back transaction when gateway is unconfigured', function () {
    $variant = ProductVariant::query()->where('sku', 'GB-GUR-1KG')->firstOrFail();
    $initialStock = $variant->stock_qty;

    $this->postJson('/api/v1/checkout/orders', [
        'customer_name' => 'Karim',
        'customer_phone' => '01812345678',
        'payment_method' => 'bkash',
        'shipping_zone_id' => 1,
        'shipping_address' => [
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'address_line' => 'Mirpur 10',
        ],
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ])->assertStatus(422);

    // Stock must be rolled back atomically
    expect($variant->fresh()->stock_qty)->toBe($initialStock);
});

it('enforces RBAC on admin analytics endpoint', function () {
    $customer = User::where('email', 'customer@ghorerbazar.com')->firstOrFail();
    $admin = User::where('email', 'admin@ghorerbazar.com')->firstOrFail();

    expect(Hash::check(config('admin.password'), $admin->password))->toBeTrue();

    $this->actingAs($customer, 'sanctum')
        ->getJson('/api/v1/admin/analytics')
        ->assertForbidden();

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/admin/analytics')
        ->assertOk()
        ->assertJsonStructure(['data' => ['kpis', 'daily_revenue', 'low_stock_variants']]);
});
