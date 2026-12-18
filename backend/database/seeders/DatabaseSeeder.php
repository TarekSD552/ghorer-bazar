<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductImage;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Pricing\Models\Coupon;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminEmail = config('admin.email');
        $adminPassword = config('admin.password');

        if (! is_string($adminEmail) || $adminEmail === '' || ! is_string($adminPassword) || $adminPassword === '') {
            throw new \RuntimeException('ADMIN_EMAIL and ADMIN_PASSWORD must be set before seeding the database.');
        }

        // Roles & Permissions
        $permissions = [
            'manage-products',
            'manage-orders',
            'manage-customers',
            'manage-coupons',
            'view-analytics',
            'view-audit-logs',
        ];

        foreach ($permissions as $perm) {
            Permission::findOrCreate($perm, 'web');
        }

        $superAdmin = Role::findOrCreate('super-admin', 'web');
        $superAdmin->syncPermissions($permissions);

        $storeManager = Role::findOrCreate('store-manager', 'web');
        $storeManager->syncPermissions(['manage-products', 'manage-orders', 'manage-coupons', 'view-analytics']);

        $orderOperator = Role::findOrCreate('order-operator', 'web');
        $orderOperator->syncPermissions(['manage-orders']);

        Role::findOrCreate('customer', 'web');

        // Default Admin & Customer
        $admin = User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Ghorer Bazar Admin',
                'phone' => '01700000000',
                'password' => Hash::make($adminPassword),
            ]
        );
        $admin->assignRole('super-admin');

        $customer = User::firstOrCreate(
            ['email' => 'customer@ghorerbazar.com'],
            [
                'name' => 'Tariqul Islam',
                'phone' => '01711223344',
                'password' => Hash::make('Customer@2026!'),
            ]
        );
        $customer->assignRole('customer');

        // Shipping Zones (Bangladesh + International)
        $zones = [
            ['name' => 'Inside Dhaka Metro', 'region_code' => 'dhaka_metro', 'base_rate_paisa' => 6000, 'free_shipping_threshold_paisa' => 200000, 'estimated_days' => '1-2 Days'],
            ['name' => 'Outside Dhaka (All Bangladesh)', 'region_code' => 'outside_dhaka', 'base_rate_paisa' => 12000, 'free_shipping_threshold_paisa' => 350000, 'estimated_days' => '2-4 Days'],
            ['name' => 'International Express', 'region_code' => 'international', 'base_rate_paisa' => 150000, 'free_shipping_threshold_paisa' => null, 'estimated_days' => '5-10 Days'],
        ];
        foreach ($zones as $z) {
            ShippingZone::firstOrCreate(['region_code' => $z['region_code']], $z);
        }

        // Sample Coupon
        Coupon::firstOrCreate(
            ['code' => 'GHORER10'],
            [
                'type' => 'percentage',
                'value' => 10,
                'min_order_paisa' => 50000,
                'max_discount_paisa' => 50000,
                'is_active' => true,
            ]
        );

        // Navbar categories shared with the storefront fallback navigation.
        $navCategories = [
            ['name' => 'Offer Zone', 'slug' => 'offer-zone', 'has_dropdown' => false, 'sort_order' => 1],
            ['name' => 'Combos', 'slug' => 'combos', 'has_dropdown' => false, 'sort_order' => 2],
            ['name' => 'Honey', 'slug' => 'honey', 'has_dropdown' => true, 'sort_order' => 3],
            ['name' => 'Oil & Ghee', 'slug' => 'oil-and-ghee', 'has_dropdown' => false, 'sort_order' => 4],
            ['name' => 'Gurr', 'slug' => 'gurr', 'has_dropdown' => false, 'sort_order' => 5],
            ['name' => 'Dates', 'slug' => 'dates', 'has_dropdown' => true, 'sort_order' => 6],
            ['name' => 'Spices', 'slug' => 'spices', 'has_dropdown' => true, 'sort_order' => 7],
            ['name' => 'Nuts & Seeds', 'slug' => 'nuts-and-seeds', 'has_dropdown' => true, 'sort_order' => 8],
            ['name' => 'Beverage', 'slug' => 'beverage', 'has_dropdown' => true, 'sort_order' => 9],
            ['name' => 'Rice', 'slug' => 'rice', 'has_dropdown' => false, 'sort_order' => 10],
            ['name' => 'Flours & Lentils', 'slug' => 'flours-and-lentils', 'has_dropdown' => true, 'sort_order' => 11],
            ['name' => 'Certified', 'slug' => 'certified', 'has_dropdown' => false, 'sort_order' => 12],
            ['name' => 'Pickle', 'slug' => 'pickle', 'has_dropdown' => false, 'sort_order' => 13],
        ];

        $catModels = [];
        foreach ($navCategories as $cat) {
            $catModels[$cat['slug']] = Category::firstOrCreate(['slug' => $cat['slug']], $cat);
        }

        // Authentic Ghorer Bazar Products matching the uploaded banners & categories
        $products = [
            [
                'category' => 'oil-and-ghee',
                'name' => 'Pure Mustard Oil (Deshi Cold-Pressed)',
                'name_bn' => 'খাঁটি সরিষার তেল',
                'slug' => 'pure-mustard-oil',
                'short_description' => '100% pure cold-pressed deshi mustard oil. Save ৳40 on 2L and ৳100 on 5L.',
                'badge' => 'Save ৳100',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 312,
                'image' => '/images/hero-mustard-oil.jpg',
                'variants' => [
                    ['sku' => 'GB-OIL-1L', 'name' => '1 Litre', 'price_paisa' => 32000, 'compare_at_price_paisa' => 35000, 'stock_qty' => 120, 'is_default' => true],
                    ['sku' => 'GB-OIL-2L', 'name' => '2 Litre', 'price_paisa' => 60000, 'compare_at_price_paisa' => 64000, 'stock_qty' => 95, 'is_default' => false],
                    ['sku' => 'GB-OIL-5L', 'name' => '5 Litre', 'price_paisa' => 145000, 'compare_at_price_paisa' => 155000, 'stock_qty' => 60, 'is_default' => false],
                ],
            ],
            [
                'category' => 'gurr',
                'name' => 'Khejuri Patali Gurr (Date Palm Jaggery)',
                'name_bn' => 'খেজুরের পাটালি গুড়',
                'slug' => 'khejuri-patali-gurr',
                'short_description' => 'Authentic seasonal Jessore Khejuri Patali Gurr — pure, aromatic, chemical-free.',
                'badge' => 'Pre-Order',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.95,
                'rating_count' => 245,
                'image' => '/images/promo-khejuri-gurr.jpg',
                'variants' => [
                    ['sku' => 'GB-GUR-1KG', 'name' => '1 Kg Box', 'price_paisa' => 48000, 'compare_at_price_paisa' => 54000, 'stock_qty' => 85, 'is_default' => true],
                    ['sku' => 'GB-GUR-2KG', 'name' => '2 Kg Family Pack', 'price_paisa' => 92000, 'compare_at_price_paisa' => 105000, 'stock_qty' => 40, 'is_default' => false],
                ],
            ],
            [
                'category' => 'gurr',
                'name' => 'Khejuri Liquid & Granulated Date Jaggery',
                'name_bn' => 'ঝোলা ও দানাদার খেজুরের গুড়',
                'slug' => 'khejuri-liquid-date-jaggery',
                'short_description' => 'Fresh winter harvest Jhola & Danadar Khejuri Gurr.',
                'badge' => 'Seasonal',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.85,
                'rating_count' => 164,
                'image' => '/images/hero-gurr-banner.jpg',
                'variants' => [
                    ['sku' => 'GB-JHOLA-1KG', 'name' => 'Liquid 1 Kg', 'price_paisa' => 46000, 'compare_at_price_paisa' => 52000, 'stock_qty' => 70, 'is_default' => true],
                    ['sku' => 'GB-DANA-1KG', 'name' => 'Granulated 1 Kg', 'price_paisa' => 49000, 'compare_at_price_paisa' => 55000, 'stock_qty' => 55, 'is_default' => false],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Sundarbans Raw Forest Honey',
                'name_bn' => 'সুন্দরবনের খাঁটি মধু',
                'slug' => 'sundarbans-raw-forest-honey',
                'short_description' => 'Unfiltered raw wildflower honey harvested directly from the Sundarbans.',
                'badge' => 'Best Seller',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 410,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-HNY-500G', 'name' => '500g Jar', 'price_paisa' => 65000, 'compare_at_price_paisa' => 72000, 'stock_qty' => 110, 'is_default' => true],
                    ['sku' => 'GB-HNY-1KG', 'name' => '1 Kg Jar', 'price_paisa' => 125000, 'compare_at_price_paisa' => 140000, 'stock_qty' => 75, 'is_default' => false],
                ],
            ],
            [
                'category' => 'oil-and-ghee',
                'name' => 'Premium Gaowa Ghee (Pure Cow Ghee)',
                'name_bn' => 'খাঁটি গাওয়া ঘি',
                'slug' => 'premium-gaowa-ghee',
                'short_description' => 'Traditional slow-simmered pure cow ghee with rich aroma.',
                'badge' => 'Certified',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 198,
                'image' => '/images/hero-mustard-oil.jpg',
                'variants' => [
                    ['sku' => 'GB-GHEE-400G', 'name' => '400g Jar', 'price_paisa' => 78000, 'compare_at_price_paisa' => 85000, 'stock_qty' => 64, 'is_default' => true],
                    ['sku' => 'GB-GHEE-900G', 'name' => '900g Jar', 'price_paisa' => 169000, 'compare_at_price_paisa' => 185000, 'stock_qty' => 35, 'is_default' => false],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Saudi Ajwa Dates (Premium Grade A)',
                'name_bn' => 'সৌদি আজওয়া খেজুর',
                'slug' => 'saudi-ajwa-dates',
                'short_description' => 'Soft, fresh Madinah Ajwa dates packed hygienically.',
                'badge' => 'Imported',
                'is_featured' => true,
                'is_certified' => false,
                'rating_avg' => 4.82,
                'rating_count' => 142,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-AJWA-500G', 'name' => '500g Box', 'price_paisa' => 75000, 'compare_at_price_paisa' => 85000, 'stock_qty' => 80, 'is_default' => true],
                    ['sku' => 'GB-AJWA-1KG', 'name' => '1 Kg Box', 'price_paisa' => 145000, 'compare_at_price_paisa' => 165000, 'stock_qty' => 45, 'is_default' => false],
                ],
            ],
            [
                'category' => 'nuts-and-seeds',
                'name' => 'Organic Chia Seeds & Mixed Nuts',
                'name_bn' => 'অর্গানিক চিয়া সিড',
                'slug' => 'organic-chia-seeds-mixed-nuts',
                'short_description' => 'Cleaned, triple-sorted superfood chia seeds for daily nutrition.',
                'badge' => 'Organic',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.78,
                'rating_count' => 96,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-CHIA-500G', 'name' => '500g Pack', 'price_paisa' => 42000, 'compare_at_price_paisa' => 48000, 'stock_qty' => 140, 'is_default' => true],
                    ['sku' => 'GB-CHIA-1KG', 'name' => '1 Kg Pack', 'price_paisa' => 79000, 'compare_at_price_paisa' => 90000, 'stock_qty' => 65, 'is_default' => false],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Winter Pitha & Gurr Family Combo',
                'name_bn' => 'শীতের পিঠা ও গুড় কম্বো',
                'slug' => 'winter-pitha-gurr-combo',
                'short_description' => '1 Kg Patali Gurr + 1 Kg Liquid Gurr + 500g Pure Ghee combo offer.',
                'badge' => 'Combo Deal',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.92,
                'rating_count' => 87,
                'image' => '/images/promo-khejuri-gurr.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-WINTER', 'name' => 'Full Family Combo', 'price_paisa' => 165000, 'compare_at_price_paisa' => 191000, 'stock_qty' => 30, 'is_default' => true],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Black Seed Honey 500g',
                'name_bn' => 'কালোজিরা ফুলের মধু ৫০০ গ্রাম',
                'slug' => 'black-seed-honey-500g',
                'short_description' => '100% pure natural Black Seed (Kalojira) flower honey.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 185,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-BSH-500G', 'name' => '500g Jar', 'price_paisa' => 80000, 'compare_at_price_paisa' => null, 'stock_qty' => 90, 'is_default' => true],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Honey Nuts 800gm',
                'name_bn' => 'হানি নাটস ৮০০ গ্রাম',
                'slug' => 'honey-nuts-800gm',
                'short_description' => 'Premium dry fruits & nuts infused in pure Sundarbans honey.',
                'badge' => 'Best Selling',
                'is_featured' => true,
                'is_certified' => true,
                'rating_avg' => 4.95,
                'rating_count' => 230,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-HN-800G', 'name' => '800gm Jar', 'price_paisa' => 160000, 'compare_at_price_paisa' => 170000, 'stock_qty' => 65, 'is_default' => true],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Lychee Flower Honey 500g',
                'name_bn' => 'লিচু ফুলের মধু ৫০০ গ্রাম',
                'slug' => 'lychee-flower-honey-500g',
                'short_description' => 'Fresh Dinajpur Lychee blossom natural honey.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.85,
                'rating_count' => 112,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-LFH-500G', 'name' => '500g Jar', 'price_paisa' => 70000, 'compare_at_price_paisa' => null, 'stock_qty' => 80, 'is_default' => true],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Mixed Flower Honey with comb 500g',
                'name_bn' => 'চাকসহ মিশ্র ফুলের মধু ৫০০ গ্রাম',
                'slug' => 'mixed-flower-honey-comb-500g',
                'short_description' => 'Raw mixed flower honey with natural honeycomb.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 94,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-MFH-500G', 'name' => '500g Jar', 'price_paisa' => 100000, 'compare_at_price_paisa' => null, 'stock_qty' => 50, 'is_default' => true],
                ],
            ],
            [
                'category' => 'honey',
                'name' => 'Sundarban Honey 15g X 24 pcs (BOX)',
                'name_bn' => 'সুন্দরবনের মধু সাশেট বক্স',
                'slug' => 'sundarban-honey-sachet-box',
                'short_description' => 'Convenient 15g x 24 sachet box of pure Sundarbans honey.',
                'badge' => 'New Arrival',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.8,
                'rating_count' => 64,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-SHB-24', 'name' => '24 pcs Box', 'price_paisa' => 76800, 'compare_at_price_paisa' => null, 'stock_qty' => 75, 'is_default' => true],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Patali Danadar Combo Pack',
                'name_bn' => 'পাটালি দানাদার কম্বো প্যাক',
                'slug' => 'patali-danadar-combo-pack',
                'short_description' => 'Authentic Patali Gurr + Danadar Gurr winter combo pack.',
                'badge' => 'Combo Offer',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 120,
                'image' => '/images/promo-khejuri-gurr.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-PD', 'name' => 'Combo Pack', 'price_paisa' => 145000, 'compare_at_price_paisa' => 165000, 'stock_qty' => 45, 'is_default' => true],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Patali Jhola Combo Pack',
                'name_bn' => 'পাটালি ঝোলা কম্বো প্যাক',
                'slug' => 'patali-jhola-combo-pack',
                'short_description' => 'Authentic Patali Gurr + Liquid Jhola Gurr combo pack.',
                'badge' => 'Combo Offer',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 98,
                'image' => '/images/promo-khejuri-gurr.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-PJ', 'name' => 'Combo Pack', 'price_paisa' => 143000, 'compare_at_price_paisa' => 163000, 'stock_qty' => 50, 'is_default' => true],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Khejuri Gurr Special Combo Pack',
                'name_bn' => 'খেজুরি গুড় স্পেশাল কম্বো প্যাক',
                'slug' => 'khejuri-gurr-special-combo-pack',
                'short_description' => 'Complete Khejuri Patali, Jhola & Danadar Gurr special combo.',
                'badge' => 'Combo Offer',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.95,
                'rating_count' => 154,
                'image' => '/images/hero-gurr-banner.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-KGS', 'name' => 'Special Combo', 'price_paisa' => 210000, 'compare_at_price_paisa' => 243000, 'stock_qty' => 40, 'is_default' => true],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Patali Winter Combo Pack',
                'name_bn' => 'পাটালি উইন্টার কম্বো প্যাক',
                'slug' => 'patali-winter-combo-pack',
                'short_description' => 'Patali Gurr + Premium Chashi Rice winter pitha combo.',
                'badge' => 'Combo Offer',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.85,
                'rating_count' => 76,
                'image' => '/images/promo-khejuri-gurr.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-PWC', 'name' => 'Winter Combo', 'price_paisa' => 175000, 'compare_at_price_paisa' => 190000, 'stock_qty' => 35, 'is_default' => true],
                ],
            ],
            [
                'category' => 'combos',
                'name' => 'Ghee & Gurr Winter Combo Pack',
                'name_bn' => 'ঘি ও গুড় উইন্টার কম্বো প্যাক',
                'slug' => 'ghee-and-gurr-winter-combo-pack',
                'short_description' => 'Pure Gaowa Ghee + Patali Gurr + Winter Essentials combo.',
                'badge' => 'Combo Offer',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.92,
                'rating_count' => 110,
                'image' => '/images/hero-gurr-banner.jpg',
                'variants' => [
                    ['sku' => 'GB-CMB-GGW', 'name' => 'Family Combo', 'price_paisa' => 259999, 'compare_at_price_paisa' => 290000, 'stock_qty' => 30, 'is_default' => true],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Ajwa Premium Fresh Dates 500gm',
                'name_bn' => 'আজওয়া প্রিমিয়াম ফ্রেশ খেজুর ৫০০ গ্রাম',
                'slug' => 'ajwa-premium-fresh-dates-500gm',
                'short_description' => 'Fresh Madinah Ajwa dates packed hygienically in 500gm box.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 132,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-DT-AJ500', 'name' => '500gm Box', 'price_paisa' => 110000, 'compare_at_price_paisa' => null, 'stock_qty' => 80, 'is_default' => true],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Egyptian Medjool Large 1kg',
                'name_bn' => 'ইজিপশিয়ান মেডজুল লার্জ ১ কেজি',
                'slug' => 'egyptian-medjool-large-1kg',
                'short_description' => 'Large, soft, caramel-rich Egyptian Medjool dates 1kg box.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.92,
                'rating_count' => 118,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-DT-MED1K', 'name' => '1kg Box', 'price_paisa' => 220000, 'compare_at_price_paisa' => null, 'stock_qty' => 55, 'is_default' => true],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Ajwa Premium Fresh Dates 1kg (Large)',
                'name_bn' => 'আজওয়া প্রিমিয়াম ফ্রেশ খেজুর ১ কেজি (লার্জ)',
                'slug' => 'ajwa-premium-fresh-dates-1kg-large',
                'short_description' => 'Large Grade-A Madinah Ajwa dates 1kg family pack.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.95,
                'rating_count' => 210,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-DT-AJ1KL', 'name' => '1kg Large', 'price_paisa' => 220000, 'compare_at_price_paisa' => 250000, 'stock_qty' => 70, 'is_default' => true],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Safawi/kalmi (A Grade) 500g',
                'name_bn' => 'সাফাওয়ি/কালমি খেজুর ৫০০ গ্রাম',
                'slug' => 'safawi-kalmi-a-grade-500g',
                'short_description' => 'Sweet dark brown Safawi/Kalmi A-Grade dates.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.82,
                'rating_count' => 88,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-DT-SAF500', 'name' => '500g Box', 'price_paisa' => 70000, 'compare_at_price_paisa' => null, 'stock_qty' => 95, 'is_default' => true],
                ],
            ],
            [
                'category' => 'dates',
                'name' => 'Ajwa Premium Fresh Dates 500g (Large)',
                'name_bn' => 'আজওয়া প্রিমিয়াম ফ্রেশ খেজুর ৫০০ গ্রাম (লার্জ)',
                'slug' => 'ajwa-premium-fresh-dates-500g-large',
                'short_description' => 'Premium Large Madinah Ajwa dates 500g gift box.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 104,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-DT-AJ500L', 'name' => '500g Large', 'price_paisa' => 125000, 'compare_at_price_paisa' => null, 'stock_qty' => 60, 'is_default' => true],
                ],
            ],
            [
                'category' => 'spices',
                'name' => 'Kala Bhuna Masala-250gm',
                'name_bn' => 'কালা ভুনা মসলা ২৫০ গ্রাম',
                'slug' => 'kala-bhuna-masala-250gm',
                'short_description' => 'Authentic Chattogram style Kala Bhuna spice mix 250gm.',
                'badge' => 'Offered Items',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 84,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-SP-KBM250', 'name' => '250gm Jar', 'price_paisa' => 75000, 'compare_at_price_paisa' => null, 'stock_qty' => 70, 'is_default' => true],
                ],
            ],
            [
                'category' => 'spices',
                'name' => 'Cumin (Jira) Powder 500gm',
                'name_bn' => 'জিরা গুঁড়া ৫০০ গ্রাম',
                'slug' => 'cumin-jira-powder-500gm',
                'short_description' => '100% pure aromatic roasted cumin powder 500gm.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.86,
                'rating_count' => 92,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-SP-JIRA500', 'name' => '500gm Jar', 'price_paisa' => 88000, 'compare_at_price_paisa' => null, 'stock_qty' => 85, 'is_default' => true],
                ],
            ],
            [
                'category' => 'spices',
                'name' => 'Deshi Mustard Oil 5 liter',
                'name_bn' => 'দেশি সরিষার তেল ৫ লিটার',
                'slug' => 'deshi-mustard-oil-5-liter',
                'short_description' => 'Cold-pressed pure Deshi Mustard Oil 5 liter family jar.',
                'badge' => 'Best Selling',
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.95,
                'rating_count' => 310,
                'image' => '/images/hero-mustard-oil.jpg',
                'variants' => [
                    ['sku' => 'GB-SP-MO5L', 'name' => '5 Litre', 'price_paisa' => 170000, 'compare_at_price_paisa' => 180000, 'stock_qty' => 65, 'is_default' => true],
                ],
            ],
            [
                'category' => 'spices',
                'name' => 'Shahi Masala Combo',
                'name_bn' => 'শাহী মসলা কম্বো',
                'slug' => 'shahi-masala-combo',
                'short_description' => 'Complete 5-jar Shahi Masala spice combo pack.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 73,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-SP-SHAHI', 'name' => '5 Jar Combo', 'price_paisa' => 170000, 'compare_at_price_paisa' => null, 'stock_qty' => 40, 'is_default' => true],
                ],
            ],
            [
                'category' => 'spices',
                'name' => 'Masoor Dal 1 Kg',
                'name_bn' => 'দেশি মসুর ডাল ১ কেজি',
                'slug' => 'masoor-dal-1-kg',
                'short_description' => 'Clean, stone-free Deshi Masoor Dal 1 Kg pack.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.82,
                'rating_count' => 140,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-SP-DAL1K', 'name' => '1 Kg Pack', 'price_paisa' => 18500, 'compare_at_price_paisa' => null, 'stock_qty' => 150, 'is_default' => true],
                ],
            ],
            [
                'category' => 'certified',
                'name' => 'Discovery Organic Apple Cider Vinegar 250ml',
                'name_bn' => 'ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ২৫০ মিলি',
                'slug' => 'discovery-organic-apple-cider-vinegar-250ml',
                'short_description' => 'Raw unfiltered organic apple cider vinegar with the mother (250ml).',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.88,
                'rating_count' => 64,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-ORG-ACV250', 'name' => '250ml Bottle', 'price_paisa' => 52000, 'compare_at_price_paisa' => null, 'stock_qty' => 80, 'is_default' => true],
                ],
            ],
            [
                'category' => 'certified',
                'name' => 'Karkuma Organic Apple Cider Vinegar (480ml)',
                'name_bn' => 'কারকুমা অর্গানিক অ্যাপল সিডার ভিনেগার ৪৮০ মিলি',
                'slug' => 'karkuma-organic-apple-cider-vinegar-480ml',
                'short_description' => 'USDA Organic certified Karkuma Apple Cider Vinegar 480ml.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.92,
                'rating_count' => 112,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-ORG-KACV480', 'name' => '480ml Bottle', 'price_paisa' => 90000, 'compare_at_price_paisa' => null, 'stock_qty' => 65, 'is_default' => true],
                ],
            ],
            [
                'category' => 'certified',
                'name' => 'Discovery Organic Apple Cider Vinegar 1 litter',
                'name_bn' => 'ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ১ লিটার',
                'slug' => 'discovery-organic-apple-cider-vinegar-1-liter',
                'short_description' => 'Family size 1 liter raw organic apple cider vinegar.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.9,
                'rating_count' => 78,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-ORG-ACV1L', 'name' => '1 Litre Bottle', 'price_paisa' => 139500, 'compare_at_price_paisa' => null, 'stock_qty' => 50, 'is_default' => true],
                ],
            ],
            [
                'category' => 'certified',
                'name' => 'Discovery Organic Apple Cider Vinegar (500ml)',
                'name_bn' => 'ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ৫০০ মিলি',
                'slug' => 'discovery-organic-apple-cider-vinegar-500ml',
                'short_description' => 'Organic apple cider vinegar with mother 500ml bottle.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.85,
                'rating_count' => 90,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-ORG-ACV500', 'name' => '500ml Bottle', 'price_paisa' => 79500, 'compare_at_price_paisa' => null, 'stock_qty' => 75, 'is_default' => true],
                ],
            ],
            [
                'category' => 'certified',
                'name' => 'Karkuma Immune Plus (120 capsule)',
                'name_bn' => 'কারকুমা ইমিউন প্লাস (১২০ ক্যাপসুল)',
                'slug' => 'karkuma-immune-plus-120-capsule',
                'short_description' => 'Organic herbal immunity booster 120 capsules.',
                'badge' => null,
                'is_featured' => false,
                'is_certified' => true,
                'rating_avg' => 4.91,
                'rating_count' => 56,
                'image' => '/images/hero-sobar-jonno-valo.jpg',
                'variants' => [
                    ['sku' => 'GB-ORG-KIP120', 'name' => '120 Capsules', 'price_paisa' => 85000, 'compare_at_price_paisa' => null, 'stock_qty' => 45, 'is_default' => true],
                ],
            ],
        ];

        foreach ($products as $p) {
            $category = $catModels[$p['category']];
            $product = Product::firstOrCreate(
                ['slug' => $p['slug']],
                [
                    'category_id' => $category->id,
                    'name' => $p['name'],
                    'name_bn' => $p['name_bn'],
                    'short_description' => $p['short_description'],
                    'description' => $p['short_description'],
                    'badge' => $p['badge'],
                    'is_featured' => $p['is_featured'],
                    'is_certified' => $p['is_certified'],
                    'is_active' => true,
                    'rating_avg' => $p['rating_avg'],
                    'rating_count' => $p['rating_count'],
                ]
            );

            foreach ($p['variants'] as $v) {
                ProductVariant::firstOrCreate(
                    ['sku' => $v['sku']],
                    [
                        'product_id' => $product->id,
                        'name' => $v['name'],
                        'price_paisa' => $v['price_paisa'],
                        'compare_at_price_paisa' => $v['compare_at_price_paisa'],
                        'stock_qty' => $v['stock_qty'],
                        'is_default' => $v['is_default'],
                        'is_active' => true,
                    ]
                );
            }

            ProductImage::firstOrCreate(
                ['product_id' => $product->id, 'url' => $p['image']],
                ['alt_text' => $p['name'], 'sort_order' => 0, 'is_primary' => true]
            );
        }
    }
}
