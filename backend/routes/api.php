<?php

use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\PaymentWebhookController;
use App\Http\Controllers\Api\V1\WishlistController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        DB::connection()->getPdo();
        return response()->json(['status' => 'ok', 'service' => 'ghorer-bazar-api', 'timestamp' => now()->toIso8601String()]);
    });

    // Public Auth
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    // Public Storefront Catalog
    Route::get('/settings', [CatalogController::class, 'settings']);
    Route::get('/feed/products.csv', [CatalogController::class, 'productFeed']);
    Route::get('/categories', [CatalogController::class, 'categories']);
    Route::get('/products', [CatalogController::class, 'products']);
    Route::get('/products/{slug}', [CatalogController::class, 'show']);

    // Checkout & Order Tracking
    Route::get('/shipping-zones', [CheckoutController::class, 'shippingZones']);
    Route::post('/coupons/validate', [CheckoutController::class, 'validateCoupon']);
    Route::post('/checkout/payment-proof', [CheckoutController::class, 'uploadPaymentProof'])->middleware('throttle:15,1');
    Route::post('/checkout/abandon', [CheckoutController::class, 'saveAbandonedCheckout'])->middleware('throttle:60,1');
    Route::post('/checkout/orders', [CheckoutController::class, 'placeOrder'])->middleware('throttle:15,1');
    Route::post('/orders/track', [CheckoutController::class, 'trackOrder'])->middleware('throttle:20,1');

    // Payment Callbacks & Webhooks (Never simulated)
    Route::match(['get', 'post'], '/payments/callback/{gateway}', [PaymentWebhookController::class, 'callback']);
    Route::post('/payments/webhook/{gateway}', [PaymentWebhookController::class, 'webhook']);

    // Authenticated Customer Routes
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/orders', [CheckoutController::class, 'myOrders']);
        Route::get('/wishlist', [WishlistController::class, 'index']);
        Route::post('/wishlist/toggle', [WishlistController::class, 'toggle']);
        Route::post('/products/{slug}/reviews', [CatalogController::class, 'storeReview']);
    });

    // Admin Routes (Role-Based Access Control)
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:super-admin|store-manager|order-operator'])
        ->group(function () {
            Route::get('/analytics', [AdminController::class, 'analytics']);
            Route::post('/upload', [AdminController::class, 'uploadMedia']);

            // Categories CRUD
            Route::get('/categories', [AdminController::class, 'categories']);
            Route::post('/categories', [AdminController::class, 'storeCategory']);
            Route::put('/categories/{category}', [AdminController::class, 'updateCategory']);
            Route::delete('/categories/{category}', [AdminController::class, 'deleteCategory']);

            // Products CRUD & Stock
            Route::get('/stock-alerts', [AdminController::class, 'stockAlerts']);
            Route::get('/products', [AdminController::class, 'products']);
            Route::post('/products', [AdminController::class, 'storeProduct']);
            Route::put('/products/{product}', [AdminController::class, 'updateProduct']);
            Route::delete('/products/{product}', [AdminController::class, 'deleteProduct']);
            Route::patch('/variants/{variant}/stock', [AdminController::class, 'updateVariantStock']);

            // Orders Management
            Route::get('/orders', [AdminController::class, 'orders']);
            Route::get('/abandoned-checkouts', [AdminController::class, 'abandonedCheckouts']);
            Route::patch('/abandoned-checkouts/{id}', [AdminController::class, 'updateAbandonedCheckout']);
            Route::delete('/abandoned-checkouts/{id}', [AdminController::class, 'deleteAbandonedCheckout']);
            Route::post('/orders/bulk', [AdminController::class, 'bulkActionOrders']);
            Route::patch('/orders/{order}/status', [AdminController::class, 'updateOrderStatus']);
            Route::post('/orders/{order}/book-courier', [AdminController::class, 'bookCourier']);
            Route::post('/orders/{id}/restore', [AdminController::class, 'restoreOrder']);
            Route::delete('/orders/{id}/force', [AdminController::class, 'forceDeleteOrder']);
            Route::delete('/orders/{order}', [AdminController::class, 'deleteOrder']);

            // Coupons CRUD
            Route::get('/coupons', [AdminController::class, 'coupons']);
            Route::post('/coupons', [AdminController::class, 'storeCoupon']);
            Route::put('/coupons/{coupon}', [AdminController::class, 'updateCoupon']);
            Route::delete('/coupons/{coupon}', [AdminController::class, 'deleteCoupon']);

            // Reviews Moderation
            Route::get('/reviews', [AdminController::class, 'reviews']);
            Route::patch('/reviews/{review}', [AdminController::class, 'updateReview']);
            Route::delete('/reviews/{review}', [AdminController::class, 'deleteReview']);

            // Shipping Zones CRUD
            Route::get('/shipping-zones', [AdminController::class, 'shippingZones']);
            Route::post('/shipping-zones', [AdminController::class, 'storeShippingZone']);
            Route::put('/shipping-zones/{zone}', [AdminController::class, 'updateShippingZone']);
            Route::delete('/shipping-zones/{zone}', [AdminController::class, 'deleteShippingZone']);

            // Website CMS & Settings
            Route::get('/settings', [AdminController::class, 'settings']);
            Route::put('/settings', [AdminController::class, 'updateSettings']);
            Route::post('/test-email', [AdminController::class, 'sendTestEmail']);

            // Customers, Staff Roles & Audit Logs
            Route::get('/customers', [AdminController::class, 'customers']);
            Route::get('/users', [AdminController::class, 'users']);
            Route::post('/users', [AdminController::class, 'storeUser']);
            Route::put('/users/{user}', [AdminController::class, 'updateUser']);
            Route::put('/users/{user}/role', [AdminController::class, 'updateUserRole']);
            Route::delete('/users/{user}', [AdminController::class, 'deleteUser']);
            Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
            Route::get('/export/orders', [AdminController::class, 'exportOrders']);
            Route::get('/export/products', [AdminController::class, 'exportProducts']);
        });
});
