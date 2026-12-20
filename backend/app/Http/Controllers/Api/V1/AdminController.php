<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCheckout;
use App\Models\SiteSetting;
use App\Models\User;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductImage;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Models\Review;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderStatusHistory;
use App\Modules\Pricing\Models\Coupon;
use App\Modules\Shipping\Models\ShippingZone;
use App\Services\OrderNotificationMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Str;
use Spatie\Activitylog\Models\Activity;

class AdminController extends Controller
{
    public function analytics(): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $totalRevenuePaisa = (int) Order::query()
            ->whereNotIn('status', ['cancelled', 'refunded'])
            ->sum('total_paisa');
        $totalOrders = Order::query()->count();
        $pendingOrders = Order::query()->whereIn('status', ['pending', 'awaiting_payment', 'confirmed'])->count();
        $activeOrdersCount = Order::query()->whereNotIn('status', ['delivered', 'cancelled', 'refunded'])->count();
        $totalCustomers = User::query()->role('customer')->count();
        $totalProducts = Product::query()->count();
        $totalCategories = Category::query()->count();
        $pendingReviews = Review::query()->where('is_approved', false)->count();
        AbandonedCheckout::ensureTable();
        $incompleteOrdersCount = AbandonedCheckout::query()->where('status', '!=', 'converted')->count();

        $lowStockVariants = ProductVariant::query()
            ->with('product:id,name,slug')
            ->where('stock_qty', '<=', 5)
            ->orderBy('stock_qty')
            ->limit(20)
            ->get();

        $recentOrders = Order::query()
            ->with('items')
            ->latest('placed_at')
            ->limit(5)
            ->get();

        $dailyRevenue = Order::query()
            ->whereNotIn('status', ['cancelled', 'refunded'])
            ->where('placed_at', '>=', now()->subDays(30))
            ->selectRaw('DATE(placed_at) as day, COUNT(*) as orders, SUM(total_paisa) as revenue_paisa')
            ->groupBy('day')
            ->orderBy('day')
            ->get();

        $ordersByStatus = Order::query()
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get();

        $paymentBreakdown = Order::query()
            ->selectRaw('payment_method, COUNT(*) as count, SUM(total_paisa) as total_paisa')
            ->groupBy('payment_method')
            ->get();

        return response()->json([
            'data' => [
                'kpis' => [
                    'total_revenue_paisa' => $totalRevenuePaisa,
                    'total_orders' => $totalOrders,
                    'pending_orders' => $pendingOrders,
                    'active_orders_count' => $activeOrdersCount,
                    'incomplete_orders_count' => $incompleteOrdersCount,
                    'total_customers' => $totalCustomers,
                    'total_products' => $totalProducts,
                    'total_categories' => $totalCategories,
                    'pending_reviews' => $pendingReviews,
                    'avg_order_value_paisa' => $totalOrders > 0 ? (int) round($totalRevenuePaisa / $totalOrders) : 0,
                ],
                'daily_revenue' => $dailyRevenue,
                'orders_by_status' => $ordersByStatus,
                'payment_breakdown' => $paymentBreakdown,
                'low_stock_variants' => $lowStockVariants,
                'recent_orders' => $recentOrders,
            ],
        ]);
    }

    public function uploadMedia(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif,ico,svg', 'max:5120'],
        ]);

        $file = $request->file('file');
        $folder = 'uploads/'.now()->format('Ym');
        $ext = $file->getClientOriginalExtension() ?: 'png';
        $filename = Str::uuid()->toString().'.'.$ext;
        $destination = public_path($folder);
        $mime = $file->getMimeType() ?: 'image/png';
        $bytes = @file_get_contents($file->getRealPath());

        try {
            if (! is_dir($destination)) {
                @mkdir($destination, 0775, true);
            }
            if (is_dir($destination) && is_writable($destination)) {
                $file->move($destination, $filename);
                $baseUrl = $request->getSchemeAndHttpHost();
                if (str_contains($request->getHost(), 'onrender.com')) {
                    $baseUrl = preg_replace('/^http:/i', 'https:', $baseUrl);
                }

                return response()->json([
                    'url' => "{$baseUrl}/{$folder}/{$filename}",
                    'path' => "/{$folder}/{$filename}",
                ]);
            }
        } catch (\Throwable) {
            // Fall back to Data URI when container filesystem is not writable
        }

        if ($bytes !== false) {
            return response()->json([
                'url' => 'data:'.$mime.';base64,'.base64_encode($bytes),
                'path' => null,
            ]);
        }

        return response()->json(['message' => 'Could not store uploaded file.'], 500);
    }

    // --- PRODUCTS CRUD ---
    public function products(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->integer('per_page', 10)));
        $products = Product::query()
            ->with(['category:id,name,slug', 'variants', 'images'])
            ->when($request->string('q')->toString(), fn ($q, $s) => $q->where('name', 'like', "%{$s}%")->orWhere('name_bn', 'like', "%{$s}%"))
            ->when($request->integer('category_id'), fn ($q, $cid) => $q->where('category_id', $cid))
            ->latest()
            ->paginate($perPage);

        return response()->json($products);
    }

    private function ensureProductDisplaySlugsColumn(): void
    {
        if (! Schema::hasColumn('products', 'display_slugs')) {
            Schema::table('products', function (Blueprint $table) {
                $table->json('display_slugs')->nullable()->after('category_id');
            });
        }
    }

    public function storeProduct(Request $request): JsonResponse
    {
        $this->ensureProductDisplaySlugsColumn();
        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'display_slugs' => ['nullable', 'array'],
            'display_slugs.*' => ['string', 'max:140'],
            'name' => ['required', 'string', 'max:200'],
            'name_bn' => ['nullable', 'string', 'max:200'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'badge' => ['nullable', 'string', 'max:50'],
            'is_featured' => ['boolean'],
            'is_certified' => ['boolean'],
            'is_active' => ['boolean'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'gallery_urls' => ['nullable', 'array'],
            'gallery_urls.*' => ['string', 'max:500'],
            'variants' => ['required', 'array', 'min:1'],
            'variants.*.sku' => ['required', 'string', 'max:80', 'unique:product_variants,sku'],
            'variants.*.name' => ['required', 'string', 'max:100'],
            'variants.*.price_paisa' => ['required', 'integer', 'min:100'],
            'variants.*.compare_at_price_paisa' => ['nullable', 'integer', 'min:100'],
            'variants.*.stock_qty' => ['required', 'integer', 'min:0'],
        ]);

        $product = DB::transaction(function () use ($validated) {
            $slug = Str::slug($validated['name']).'-'.Str::lower(Str::random(4));
            $displaySlugs = array_values(array_unique(array_filter($validated['display_slugs'] ?? [])));
            $fallbackCatId = $validated['category_id']
                ?? Category::query()->whereIn('slug', $displaySlugs)->value('id')
                ?? Category::query()->value('id');
            $product = Product::create([
                'category_id' => $fallbackCatId,
                'display_slugs' => $displaySlugs,
                'name' => $validated['name'],
                'name_bn' => $validated['name_bn'] ?? null,
                'slug' => $slug,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'badge' => $validated['badge'] ?? null,
                'is_featured' => $validated['is_featured'] ?? false,
                'is_certified' => $validated['is_certified'] ?? false,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            foreach ($validated['variants'] as $idx => $v) {
                ProductVariant::create([
                    'product_id' => $product->id,
                    'sku' => $v['sku'],
                    'name' => $v['name'],
                    'price_paisa' => $v['price_paisa'],
                    'compare_at_price_paisa' => $v['compare_at_price_paisa'] ?? null,
                    'stock_qty' => $v['stock_qty'],
                    'is_default' => $idx === 0,
                    'is_active' => true,
                ]);
            }

            if (! empty($validated['image_url'])) {
                ProductImage::create([
                    'product_id' => $product->id,
                    'url' => $validated['image_url'],
                    'alt_text' => $product->name,
                    'sort_order' => 0,
                    'is_primary' => true,
                ]);
            }

            foreach ($validated['gallery_urls'] ?? [] as $gIdx => $gUrl) {
                if (trim((string) $gUrl) === '') {
                    continue;
                }
                ProductImage::create([
                    'product_id' => $product->id,
                    'url' => trim((string) $gUrl),
                    'alt_text' => $product->name,
                    'sort_order' => $gIdx + 1,
                    'is_primary' => false,
                ]);
            }

            return $product->load(['category', 'variants', 'images']);
        });

        return response()->json(['data' => $product], 201);
    }

    public function updateProduct(Request $request, Product $product): JsonResponse
    {
        $this->ensureProductDisplaySlugsColumn();
        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'display_slugs' => ['nullable', 'array'],
            'display_slugs.*' => ['string', 'max:140'],
            'name' => ['required', 'string', 'max:200'],
            'name_bn' => ['nullable', 'string', 'max:200'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'badge' => ['nullable', 'string', 'max:50'],
            'is_featured' => ['boolean'],
            'is_certified' => ['boolean'],
            'is_active' => ['boolean'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'gallery_urls' => ['nullable', 'array'],
            'gallery_urls.*' => ['string', 'max:500'],
            'variants' => ['required', 'array', 'min:1'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.sku' => ['required', 'string', 'max:80'],
            'variants.*.name' => ['required', 'string', 'max:100'],
            'variants.*.price_paisa' => ['required', 'integer', 'min:100'],
            'variants.*.compare_at_price_paisa' => ['nullable', 'integer', 'min:100'],
            'variants.*.stock_qty' => ['required', 'integer', 'min:0'],
        ]);

        $updated = DB::transaction(function () use ($product, $validated) {
            $displaySlugs = array_values(array_unique(array_filter($validated['display_slugs'] ?? [])));
            $fallbackCatId = $validated['category_id']
                ?? Category::query()->whereIn('slug', $displaySlugs)->value('id')
                ?? $product->category_id;
            $product->update([
                'category_id' => $fallbackCatId,
                'display_slugs' => $displaySlugs,
                'name' => $validated['name'],
                'name_bn' => $validated['name_bn'] ?? null,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'badge' => $validated['badge'] ?? null,
                'is_featured' => $validated['is_featured'] ?? false,
                'is_certified' => $validated['is_certified'] ?? false,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            $keepIds = [];
            foreach ($validated['variants'] as $idx => $v) {
                $variantData = [
                    'sku' => $v['sku'],
                    'name' => $v['name'],
                    'price_paisa' => $v['price_paisa'],
                    'compare_at_price_paisa' => $v['compare_at_price_paisa'] ?? null,
                    'stock_qty' => $v['stock_qty'],
                    'is_default' => $idx === 0,
                    'is_active' => true,
                ];

                if (! empty($v['id'])) {
                    $existing = ProductVariant::query()
                        ->where('product_id', $product->id)
                        ->find($v['id']);
                    if ($existing) {
                        $existing->update($variantData);
                        $keepIds[] = $existing->id;
                        continue;
                    }
                }

                $created = ProductVariant::create(array_merge($variantData, ['product_id' => $product->id]));
                $keepIds[] = $created->id;
            }

            ProductVariant::query()
                ->where('product_id', $product->id)
                ->whereNotIn('id', $keepIds)
                ->delete();

            if (! empty($validated['image_url'])) {
                $primary = $product->images()->where('is_primary', true)->first();
                if ($primary) {
                    $primary->update([
                        'url' => $validated['image_url'],
                        'alt_text' => $product->name,
                    ]);
                } else {
                    ProductImage::create([
                        'product_id' => $product->id,
                        'url' => $validated['image_url'],
                        'alt_text' => $product->name,
                        'sort_order' => 0,
                        'is_primary' => true,
                    ]);
                }
            }

            if (array_key_exists('gallery_urls', $validated)) {
                $product->images()->where('is_primary', false)->delete();
                foreach ($validated['gallery_urls'] ?? [] as $gIdx => $gUrl) {
                    if (trim((string) $gUrl) === '') {
                        continue;
                    }
                    ProductImage::create([
                        'product_id' => $product->id,
                        'url' => trim((string) $gUrl),
                        'alt_text' => $product->name,
                        'sort_order' => $gIdx + 1,
                        'is_primary' => false,
                    ]);
                }
            }

            return $product->fresh(['category', 'variants', 'images']);
        });

        return response()->json(['data' => $updated]);
    }

    public function deleteProduct(Product $product): JsonResponse
    {
        DB::transaction(function () use ($product) {
            $product->images()->delete();
            $product->variants()->delete();
            $product->reviews()->delete();
            $product->delete();
        });

        return response()->json(['message' => 'Product deleted']);
    }

    public function stockAlerts(Request $request): JsonResponse
    {
        $filter = $request->string('filter', 'alerts')->toString();

        $query = ProductVariant::query()
            ->with(['product:id,name,slug', 'product.images'])
            ->orderBy('stock_qty');

        if ($filter === 'stockout') {
            $query->where('stock_qty', '<=', 0);
        } elseif ($filter === 'low') {
            $query->where('stock_qty', '>', 0)->where('stock_qty', '<=', 5);
        } elseif ($filter !== 'all') {
            $query->where('stock_qty', '<=', 5);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function updateVariantStock(Request $request, ProductVariant $variant): JsonResponse
    {
        $validated = $request->validate([
            'stock_qty' => ['required', 'integer', 'min:0'],
            'price_paisa' => ['sometimes', 'integer', 'min:100'],
        ]);

        $variant->update($validated);

        return response()->json(['data' => $variant]);
    }

    // --- CATEGORIES CRUD ---
    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()->withCount('products')->orderBy('sort_order')->get(),
        ]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'name_bn' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:140', 'unique:categories,slug'],
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:500'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['integer', 'min:0'],
            'has_dropdown' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : Str::slug($validated['name']).'-'.Str::lower(Str::random(3));

        $category = Category::create([
            'name' => $validated['name'],
            'name_bn' => $validated['name_bn'] ?? null,
            'slug' => $slug,
            'parent_id' => $validated['parent_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'image_url' => $validated['image_url'] ?? null,
            'sort_order' => $validated['sort_order'] ?? 0,
            'has_dropdown' => $validated['has_dropdown'] ?? false,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json(['data' => $category], 201);
    }

    public function updateCategory(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'name_bn' => ['nullable', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:140', 'unique:categories,slug,'.$category->id],
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:500'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['integer', 'min:0'],
            'has_dropdown' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $category->update([
            'name' => $validated['name'],
            'name_bn' => $validated['name_bn'] ?? null,
            'slug' => ! empty($validated['slug']) ? Str::slug($validated['slug']) : $category->slug,
            'parent_id' => $validated['parent_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'image_url' => $validated['image_url'] ?? null,
            'sort_order' => $validated['sort_order'] ?? $category->sort_order,
            'has_dropdown' => $validated['has_dropdown'] ?? $category->has_dropdown,
            'is_active' => $validated['is_active'] ?? $category->is_active,
        ]);

        return response()->json(['data' => $category->fresh()]);
    }

    public function deleteCategory(Category $category): JsonResponse
    {
        if ($category->products()->exists()) {
            return response()->json([
                'message' => 'Cannot delete category with existing products. Reassign or delete its products first.',
            ], 422);
        }

        $category->delete();

        return response()->json(['message' => 'Category deleted']);
    }

    private function ensureOrderSoftDeletes(): void
    {
        if (! Schema::hasColumn('orders', 'deleted_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->softDeletes();
            });
        }
    }

    // --- ORDERS MANAGEMENT ---
    public function orders(Request $request): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $perPage = min(50, max(1, (int) $request->integer('per_page', 10)));
        $status = $request->string('status')->toString();

        $query = $status === 'trashed' ? Order::onlyTrashed() : Order::query();

        $orders = $query
            ->with(['items', 'payments', 'statusHistories'])
            ->when($status && $status !== 'trashed', fn ($q) => $q->where('status', $status))
            ->when($request->string('q')->toString(), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('order_number', 'like', "%{$s}%")
                        ->orWhere('customer_phone', 'like', "%{$s}%")
                        ->orWhere('customer_name', 'like', "%{$s}%");
                });
            })
            ->latest('placed_at')
            ->paginate($perPage);

        $response = $orders->toArray();
        $statusCounts = Order::query()
            ->selectRaw('status, COUNT(*) as cnt')
            ->groupBy('status')
            ->pluck('cnt', 'status')
            ->all();
        $response['status_counts'] = $statusCounts;
        $response['all_count'] = array_sum($statusCounts);
        $response['trash_count'] = Order::onlyTrashed()->count();

        return response()->json($response);
    }

    public function updateOrderStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,awaiting_payment,confirmed,processing,shipped,delivered,cancelled,refunded'],
            'payment_status' => ['sometimes', 'in:unpaid,pending,paid,failed,refunded'],
            'note' => ['nullable', 'string', 'max:300'],
        ]);

        $fromStatus = $order->status;
        $order->update([
            'status' => $validated['status'],
            'payment_status' => $validated['payment_status'] ?? $order->payment_status,
        ]);

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'from_status' => $fromStatus,
            'to_status' => $validated['status'],
            'note' => $validated['note'] ?? 'Updated by admin',
            'changed_by' => $request->user()->id,
        ]);

        return response()->json(['data' => $order->fresh(['items', 'statusHistories', 'payments'])]);
    }

    public function deleteOrder(Order $order): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $order->delete();

        return response()->json(['message' => 'Order moved to trash']);
    }

    public function restoreOrder(int $id): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $order = Order::onlyTrashed()->findOrFail($id);
        $order->restore();

        return response()->json(['message' => 'Order restored']);
    }

    public function forceDeleteOrder(int $id): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $order = Order::withTrashed()->findOrFail($id);

        DB::transaction(function () use ($order) {
            $order->items()->delete();
            $order->statusHistories()->delete();
            $order->payments()->delete();
            $order->forceDelete();
        });

        return response()->json(['message' => 'Order permanently deleted']);
    }

    public function bulkActionOrders(Request $request): JsonResponse
    {
        $this->ensureOrderSoftDeletes();
        $validated = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer'],
            'action' => ['required', 'in:processing,confirmed,delivered,cancelled,delete,restore,force_delete'],
        ]);

        if ($validated['action'] === 'restore') {
            Order::onlyTrashed()->whereIn('id', $validated['order_ids'])->restore();
            return response()->json(['message' => 'Orders restored']);
        }

        if ($validated['action'] === 'force_delete') {
            $orders = Order::withTrashed()->whereIn('id', $validated['order_ids'])->get();
            DB::transaction(function () use ($orders) {
                foreach ($orders as $order) {
                    $order->items()->delete();
                    $order->statusHistories()->delete();
                    $order->payments()->delete();
                    $order->forceDelete();
                }
            });
            return response()->json(['message' => 'Orders permanently deleted']);
        }

        $orders = Order::query()->whereIn('id', $validated['order_ids'])->get();

        DB::transaction(function () use ($orders, $validated, $request) {
            foreach ($orders as $order) {
                if ($validated['action'] === 'delete') {
                    $order->delete();
                    continue;
                }

                $fromStatus = $order->status;
                $order->update([
                    'status' => $validated['action'],
                    'payment_status' => $validated['action'] === 'delivered' ? 'paid' : $order->payment_status,
                ]);

                OrderStatusHistory::create([
                    'order_id' => $order->id,
                    'from_status' => $fromStatus,
                    'to_status' => $validated['action'],
                    'note' => 'Bulk updated by admin',
                    'changed_by' => $request->user()->id,
                ]);
            }
        });

        return response()->json(['message' => 'Bulk action applied']);
    }

    // --- ABANDONED / INCOMPLETE CHECKOUTS ---
    public function abandonedCheckouts(Request $request): JsonResponse
    {
        AbandonedCheckout::ensureTable();
        $perPage = min(50, max(1, (int) $request->integer('per_page', 10)));
        $search = trim($request->string('q')->toString());

        $query = AbandonedCheckout::query()
            ->where('status', '!=', 'converted')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('customer_phone', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('address_line', 'like', "%{$search}%");
                });
            })
            ->latest('updated_at');

        return response()->json($query->paginate($perPage));
    }

    public function updateAbandonedCheckout(Request $request, int $id): JsonResponse
    {
        AbandonedCheckout::ensureTable();
        $record = AbandonedCheckout::query()->findOrFail($id);

        $validated = $request->validate([
            'status' => ['sometimes', 'in:abandoned,contacted,converted'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $record->update($validated);

        return response()->json(['data' => $record->fresh()]);
    }

    public function deleteAbandonedCheckout(int $id): JsonResponse
    {
        AbandonedCheckout::ensureTable();
        AbandonedCheckout::query()->where('id', $id)->delete();

        return response()->json(['message' => 'Deleted']);
    }

    // --- COUPONS CRUD ---
    public function coupons(): JsonResponse
    {
        return response()->json(['data' => Coupon::query()->latest()->get()]);
    }

    public function storeCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:coupons,code'],
            'type' => ['required', 'in:percentage,fixed'],
            'value' => ['required', 'integer', 'min:1'],
            'min_order_paisa' => ['integer', 'min:0'],
            'max_discount_paisa' => ['nullable', 'integer', 'min:1'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['boolean'],
        ]);

        $validated['code'] = strtoupper(trim($validated['code']));
        $validated['is_active'] = $validated['is_active'] ?? true;
        $coupon = Coupon::create($validated);

        return response()->json(['data' => $coupon], 201);
    }

    public function updateCoupon(Request $request, Coupon $coupon): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:coupons,code,'.$coupon->id],
            'type' => ['required', 'in:percentage,fixed'],
            'value' => ['required', 'integer', 'min:1'],
            'min_order_paisa' => ['integer', 'min:0'],
            'max_discount_paisa' => ['nullable', 'integer', 'min:1'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['boolean'],
        ]);

        $validated['code'] = strtoupper(trim($validated['code']));
        $coupon->update($validated);

        return response()->json(['data' => $coupon->fresh()]);
    }

    public function deleteCoupon(Coupon $coupon): JsonResponse
    {
        $coupon->delete();

        return response()->json(['message' => 'Coupon deleted']);
    }

    // --- REVIEWS MODERATION ---
    public function reviews(): JsonResponse
    {
        $reviews = Review::query()
            ->with(['product:id,name,slug', 'user:id,name,email'])
            ->latest()
            ->paginate(30);

        return response()->json($reviews);
    }

    public function updateReview(Request $request, Review $review): JsonResponse
    {
        $validated = $request->validate([
            'is_approved' => ['sometimes', 'boolean'],
            'rating' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'comment' => ['sometimes', 'string', 'max:1000'],
        ]);

        $review->update($validated);

        return response()->json(['data' => $review->fresh(['product:id,name,slug', 'user:id,name,email'])]);
    }

    public function deleteReview(Review $review): JsonResponse
    {
        $review->delete();

        return response()->json(['message' => 'Review deleted']);
    }

    // --- SHIPPING ZONES CRUD ---
    public function shippingZones(): JsonResponse
    {
        return response()->json(['data' => ShippingZone::query()->orderBy('id')->get()]);
    }

    public function storeShippingZone(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'region_code' => ['required', 'string', 'max:60', 'unique:shipping_zones,region_code'],
            'base_rate_paisa' => ['required', 'integer', 'min:0'],
            'free_shipping_threshold_paisa' => ['nullable', 'integer', 'min:0'],
            'estimated_days' => ['required', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        $zone = ShippingZone::create(array_merge($validated, [
            'is_active' => $validated['is_active'] ?? true,
        ]));

        return response()->json(['data' => $zone], 201);
    }

    public function updateShippingZone(Request $request, ShippingZone $zone): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'region_code' => ['required', 'string', 'max:60', 'unique:shipping_zones,region_code,'.$zone->id],
            'base_rate_paisa' => ['required', 'integer', 'min:0'],
            'free_shipping_threshold_paisa' => ['nullable', 'integer', 'min:0'],
            'estimated_days' => ['required', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        $zone->update($validated);

        return response()->json(['data' => $zone->fresh()]);
    }

    public function deleteShippingZone(ShippingZone $zone): JsonResponse
    {
        $zone->delete();

        return response()->json(['message' => 'Shipping zone deleted']);
    }

    // --- WEBSITE CMS & SETTINGS ---
    public function settings(): JsonResponse
    {
        return response()->json(['data' => SiteSetting::getAllSettings()]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $payload = $request->validate([
            'settings' => ['required', 'array'],
        ]);

        $updated = SiteSetting::setMany($payload['settings']);

        return response()->json(['data' => $updated]);
    }

    public function sendTestEmail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        try {
            OrderNotificationMailer::sendTestEmail($validated['email']);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Failed to send email: '.$e->getMessage(),
            ], 422);
        }

        return response()->json(['message' => 'Test email sent to '.$validated['email']]);
    }

    // --- CUSTOMERS, STAFF & AUDIT ---
    public function customers(): JsonResponse
    {
        $customers = User::query()
            ->role('customer')
            ->latest()
            ->paginate(25);

        return response()->json($customers);
    }

    public function users(): JsonResponse
    {
        $users = User::query()
            ->with('roles:id,name')
            ->latest()
            ->get()
            ->map(function (User $u) {
                return [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'phone' => $u->phone,
                    'roles' => $u->getRoleNames(),
                    'created_at' => $u->created_at,
                ];
            });

        return response()->json(['data' => $users]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'max:150', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', 'in:super-admin,store-manager,order-operator,customer'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
        ]);
        $user->assignRole($validated['role']);

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'roles' => $user->getRoleNames(),
                'created_at' => $user->created_at,
            ],
        ], 201);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'max:150', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:6'],
            'role' => ['required', 'in:super-admin,store-manager,order-operator,customer'],
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            ...(! empty($validated['password']) ? ['password' => Hash::make($validated['password'])] : []),
        ]);

        if ($request->user()->id !== $user->id) {
            $user->syncRoles([$validated['role']]);
        }

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'roles' => $user->getRoleNames(),
                'created_at' => $user->created_at,
            ],
        ]);
    }

    public function updateUserRole(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'role' => ['required', 'in:super-admin,store-manager,order-operator,customer'],
        ]);

        $user->syncRoles([$validated['role']]);

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'roles' => $user->getRoleNames(),
            ],
        ]);
    }

    public function deleteUser(Request $request, User $user): JsonResponse
    {
        if ($request->user()->id === $user->id) {
            return response()->json(['message' => 'Cannot delete your own account'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'User deleted']);
    }

    public function auditLogs(): JsonResponse
    {
        return response()->json([
            'data' => Activity::query()->with('causer:id,name,email')->latest()->limit(50)->get(),
        ]);
    }

    public function exportOrders()
    {
        $orders = Order::query()->with('items')->latest()->limit(2000)->get();
        $lines = ['order_number,customer_name,customer_phone,status,payment_method,payment_status,total_bdt,created_at'];
        foreach ($orders as $order) {
            $row = [
                $order->order_number,
                $order->customer_name,
                $order->customer_phone,
                $order->status,
                $order->payment_method,
                $order->payment_status,
                number_format($order->total_paisa / 100, 2, '.', ''),
                $order->created_at?->toIso8601String() ?? '',
            ];
            $escaped = array_map(fn ($v) => '"' . str_replace('"', '""', (string) $v) . '"', $row);
            $lines[] = implode(',', $escaped);
        }

        return response(implode("\n", $lines), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="orders-export.csv"',
        ]);
    }

    public function exportProducts()
    {
        $products = Product::query()->with(['category:id,name', 'variants'])->latest()->get();
        $lines = ['id,name,slug,category,is_active,variant_name,sku,price_bdt,stock_qty'];
        foreach ($products as $product) {
            $variants = $product->variants->isEmpty() ? [null] : $product->variants;
            foreach ($variants as $variant) {
                $row = [
                    $product->id,
                    $product->name,
                    $product->slug,
                    $product->category?->name ?? '',
                    $product->is_active ? 'active' : 'inactive',
                    $variant?->name ?? 'Default',
                    $variant?->sku ?? '',
                    $variant ? number_format($variant->price_paisa / 100, 2, '.', '') : '0.00',
                    $variant?->stock_qty ?? 0,
                ];
                $escaped = array_map(fn ($v) => '"' . str_replace('"', '""', (string) $v) . '"', $row);
                $lines[] = implode(',', $escaped);
            }
        }

        return response(implode("\n", $lines), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="products-export.csv"',
        ]);
    }

    public function bookCourier(Order $order, \App\Services\IntegrationsService $integrations): JsonResponse
    {
        try {
            $result = $integrations->bookSteadfastCourier($order);

            return response()->json([
                'data' => $order->fresh(['items', 'user:id,name,email']),
                'courier' => $result,
                'message' => $result['message'],
            ]);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
