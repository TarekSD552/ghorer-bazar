<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class SiteSetting extends Model
{
    protected $fillable = ['key', 'value'];

    public static function defaults(): array
    {
        return [
            'site_name' => 'Ghorer Bazar',
            'site_tagline' => 'Pure, authentic & organic food products sourced directly from trusted farmers across Bangladesh. সবার জন্য ভালো।',
            'logo_url' => '/images/logo.png',
            'favicon_url' => '/favicon.ico',
            'hotline' => '+880 1700-000000',
            'support_email' => 'support@ghorerbazar.com',
            'office_address' => 'House 14, Road 6, Dhanmondi, Dhaka 1205',
            'announcement_text' => 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা! যেকোনো প্রয়োজনে কল করুন: +880 1700-000000',
            'show_announcement' => true,
            'hero_banners' => [
                ['id' => 1, 'title' => 'Mustard Oil', 'image_url' => '/images/hero-mustard-oil.jpg', 'is_active' => true],
                ['id' => 2, 'title' => 'Sobar Jonno Valo', 'image_url' => '/images/hero-sobar-jonno-valo.jpg', 'is_active' => true],
                ['id' => 3, 'title' => 'Khejuri Gurr', 'image_url' => '/images/hero-gurr-banner.jpg', 'is_active' => true],
            ],
            'promo_banners' => [
                'khejuri_gurr' => '/images/promo-khejuri-gurr.jpg',
                'shosti_food' => '/images/banner-shosti-food.jpg',
            ],
            'home_sections' => [
                'show_categories' => true,
                'show_top_selling' => true,
                'show_brands' => true,
                'show_combos' => true,
                'show_just_for_you' => true,
                'show_reviews' => true,
            ],
            'payment_numbers' => [
                'bkash' => '01700-000000',
                'nagad' => '01700-000000',
                'rocket' => '01700-000000',
            ],
            'payment_methods' => [
                'cod' => true,
                'bkash' => true,
                'nagad' => true,
                'rocket' => true,
            ],
            'social_links' => [
                'facebook' => 'https://facebook.com',
                'instagram' => 'https://instagram.com',
                'youtube' => 'https://youtube.com',
                'whatsapp' => 'https://wa.me/8801700000000',
            ],
            'nav_menus' => [
                ['id' => 1, 'label' => 'Offer Zone', 'href' => '/category/offer-zone', 'slug' => 'offer-zone', 'sort_order' => 1, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 2, 'label' => 'Combos', 'href' => '/category/combos', 'slug' => 'combos', 'sort_order' => 2, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 3, 'label' => 'Honey', 'href' => '/category/honey', 'slug' => 'honey', 'sort_order' => 3, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 4, 'label' => 'Oil & Ghee', 'href' => '/category/oil-and-ghee', 'slug' => 'oil-and-ghee', 'sort_order' => 4, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 5, 'label' => 'Gurr', 'href' => '/category/gurr', 'slug' => 'gurr', 'sort_order' => 5, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 6, 'label' => 'Dates', 'href' => '/category/dates', 'slug' => 'dates', 'sort_order' => 6, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 7, 'label' => 'Spices', 'href' => '/category/spices', 'slug' => 'spices', 'sort_order' => 7, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 8, 'label' => 'Nuts & Seeds', 'href' => '/category/nuts-and-seeds', 'slug' => 'nuts-and-seeds', 'sort_order' => 8, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 9, 'label' => 'Beverage', 'href' => '/category/beverage', 'slug' => 'beverage', 'sort_order' => 9, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 10, 'label' => 'Rice', 'href' => '/category/rice', 'slug' => 'rice', 'sort_order' => 10, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 11, 'label' => 'Flours & Lentils', 'href' => '/category/flours-and-lentils', 'slug' => 'flours-and-lentils', 'sort_order' => 11, 'is_active' => true, 'has_dropdown' => true],
                ['id' => 12, 'label' => 'Certified', 'href' => '/category/certified', 'slug' => 'certified', 'sort_order' => 12, 'is_active' => true, 'has_dropdown' => false],
                ['id' => 13, 'label' => 'Pickle', 'href' => '/category/pickle', 'slug' => 'pickle', 'sort_order' => 13, 'is_active' => true, 'has_dropdown' => false],
            ],
            'custom_pages' => [
                [
                    'id' => 1,
                    'title' => 'About Us',
                    'slug' => 'about-us',
                    'content' => 'Ghorer Bazar brings 100% pure, authentic and organic food products directly from trusted farmers across Bangladesh.',
                    'is_active' => true,
                ],
                [
                    'id' => 2,
                    'title' => 'Return & Refund Policy',
                    'slug' => 'return-policy',
                    'content' => 'If any product is damaged or does not match your expectation upon delivery, you can return it within 3 days for a full replacement or refund.',
                    'is_active' => true,
                ],
            ],
        ];
    }

    public static function ensureTable(): void
    {
        if (! Schema::hasTable('site_settings')) {
            Schema::create('site_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key')->unique();
                $table->longText('value')->nullable();
                $table->timestamps();
            });
        }
    }

    public static function getAllSettings(): array
    {
        self::ensureTable();
        $defaults = self::defaults();
        $rows = self::query()->pluck('value', 'key')->all();

        $merged = $defaults;
        foreach ($rows as $key => $raw) {
            $decoded = json_decode((string) $raw, true);
            $merged[$key] = json_last_error() === JSON_ERROR_NONE ? $decoded : $raw;
        }

        return $merged;
    }

    public static function setMany(array $settings): array
    {
        self::ensureTable();
        foreach ($settings as $key => $value) {
            self::updateOrCreate(
                ['key' => (string) $key],
                ['value' => is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE)]
            );
        }

        return self::getAllSettings();
    }
}
