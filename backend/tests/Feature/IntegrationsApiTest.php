<?php

use App\Models\SiteSetting;
use App\Models\User;
use App\Modules\Catalog\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(\Database\Seeders\DatabaseSeeder::class);
});

function createAdminUser(): User
{
    $user = User::create([
        'name' => 'Test Admin',
        'email' => 'test-admin@ghorerbazar.test',
        'password' => Hash::make('secret123'),
    ]);
    $user->assignRole('super-admin');

    return $user;
}

it('hides secret integration keys on public settings endpoint', function () {
    SiteSetting::setMany([
        'tracking' => [
            'fb_pixel_id' => '1234567890',
            'fb_capi_token' => 'SECRET_CAPI_TOKEN',
            'gtm_id' => 'GTM-TEST123',
        ],
        'sms' => [
            'enabled' => true,
            'api_key' => 'SECRET_SMS_KEY',
        ],
    ]);

    $response = $this->getJson('/api/v1/settings')->assertOk();

    $response->assertJsonPath('data.tracking.fb_pixel_id', '1234567890')
        ->assertJsonPath('data.tracking.gtm_id', 'GTM-TEST123')
        ->assertJsonMissingPath('data.tracking.fb_capi_token')
        ->assertJsonMissingPath('data.courier')
        ->assertJsonMissingPath('data.sms')
        ->assertJsonMissingPath('data.payment_gateways')
        ->assertJsonMissingPath('data.security');
});

it('serves a valid CSV product feed for catalogs', function () {
    $response = $this->get('/api/v1/feed/products.csv')->assertOk();

    expect($response->headers->get('Content-Type'))->toContain('text/csv');
    expect($response->getContent())->toContain('id,title,description,availability,condition,price,link,image_link,brand');
});

it('allows admin to update integrations and export CSVs', function () {
    $admin = createAdminUser();

    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/admin/settings', [
            'settings' => [
                'tracking' => ['fb_pixel_id' => '99887766', 'fb_capi_token' => 'EAAG_TEST'],
                'security' => ['blocked_phones' => ['01799999999'], 'blocked_ips' => []],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('data.tracking.fb_pixel_id', '99887766')
        ->assertJsonPath('data.tracking.fb_capi_token', 'EAAG_TEST');

    $ordersCsv = $this->actingAs($admin, 'sanctum')
        ->get('/api/v1/admin/export/orders')
        ->assertOk();
    expect($ordersCsv->getContent())->toContain('order_number,customer_name,customer_phone');

    $productsCsv = $this->actingAs($admin, 'sanctum')
        ->get('/api/v1/admin/export/products')
        ->assertOk();
    expect($productsCsv->getContent())->toContain('id,name,slug,category,is_active');
});

it('rejects checkout orders from blocked phone numbers', function () {
    SiteSetting::setMany([
        'security' => [
            'blocked_phones' => ['01799999999'],
            'blocked_ips' => [],
        ],
    ]);

    $variant = ProductVariant::query()->firstOrFail();

    $this->postJson('/api/v1/checkout/orders', [
        'customer_name' => 'Blocked User',
        'customer_phone' => '01799999999',
        'payment_method' => 'cod',
        'shipping_zone_id' => 1,
        'shipping_address' => [
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'address_line' => 'Test Address',
        ],
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ])->assertStatus(422);
});
