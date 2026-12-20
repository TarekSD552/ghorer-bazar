<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class CatalogController extends Controller
{
    public function categories(): JsonResponse
    {
        $categories = Category::query()
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->with(['children' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->get();

        return response()->json(['data' => $categories]);
    }

    public function products(Request $request): JsonResponse
    {
        $query = Product::query()
            ->where('is_active', true)
            ->with([
                'category:id,name,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderByDesc('is_default')->orderBy('price_paisa'),
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            ]);

        if ($categorySlug = $request->string('category')->toString()) {
            $hasDisplaySlugs = Schema::hasColumn('products', 'display_slugs');
            $query->where(function ($q) use ($categorySlug, $hasDisplaySlugs) {
                $q->whereHas('category', fn ($cq) => $cq->where('slug', $categorySlug));
                if ($hasDisplaySlugs) {
                    $q->orWhereJsonContains('display_slugs', $categorySlug);
                }
            });
        }

        if ($search = trim($request->string('q')->toString())) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_bn', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%")
                    ->orWhereHas('variants', fn ($vq) => $vq->where('sku', 'like', "%{$search}%"));
            });
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($request->boolean('certified')) {
            $query->where('is_certified', true);
        }

        if ($request->boolean('offer')) {
            $query->whereHas('variants', fn ($vq) => $vq->whereNotNull('compare_at_price_paisa'));
        }

        $sort = $request->string('sort', 'featured')->toString();
        match ($sort) {
            'newest' => $query->orderByDesc('created_at'),
            'rating' => $query->orderByDesc('rating_avg'),
            'price_asc' => $query->orderBy(
                \App\Modules\Catalog\Models\ProductVariant::select('price_paisa')
                    ->whereColumn('product_id', 'products.id')
                    ->orderBy('price_paisa')
                    ->limit(1)
            ),
            'price_desc' => $query->orderByDesc(
                \App\Modules\Catalog\Models\ProductVariant::select('price_paisa')
                    ->whereColumn('product_id', 'products.id')
                    ->orderBy('price_paisa')
                    ->limit(1)
            ),
            default => $query->orderByDesc('is_featured')->orderBy('id'),
        };

        $perPage = min(48, max(1, (int) $request->integer('per_page', 16)));
        $products = $query->paginate($perPage);

        return response()->json($products);
    }

    public function show(string $slug): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with([
                'category:id,name,slug',
                'variants' => fn ($q) => $q->where('is_active', true)->orderByDesc('is_default')->orderBy('price_paisa'),
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
                'reviews' => fn ($q) => $q->where('is_approved', true)->with('user:id,name')->latest(),
            ])
            ->firstOrFail();

        return response()->json(['data' => $product]);
    }

    public function storeReview(Request $request, string $slug): JsonResponse
    {
        $product = Product::query()->where('slug', $slug)->where('is_active', true)->firstOrFail();

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:120'],
            'comment' => ['required', 'string', 'max:1500'],
        ]);

        $review = Review::create([
            'product_id' => $product->id,
            'user_id' => $request->user()->id,
            'rating' => $validated['rating'],
            'title' => $validated['title'] ?? null,
            'comment' => $validated['comment'],
            'is_verified_purchase' => $request->user()
                ? \App\Modules\Orders\Models\Order::where('user_id', $request->user()->id)
                    ->whereHas('items', fn ($q) => $q->where('product_id', $product->id))
                    ->exists()
                : false,
            'is_approved' => true,
        ]);

        $stats = Review::where('product_id', $product->id)->where('is_approved', true)
            ->selectRaw('COUNT(*) as cnt, COALESCE(AVG(rating), 0) as avg_rating')
            ->first();

        $product->update([
            'rating_count' => (int) ($stats->cnt ?? 0),
            'rating_avg' => round((float) ($stats->avg_rating ?? 0), 2),
        ]);

        return response()->json(['data' => $review->load('user:id,name')], 201);
    }

    public function settings(): JsonResponse
    {
        return response()->json(['data' => SiteSetting::getPublicSettings()]);
    }

    public function productFeed(Request $request)
    {
        $frontendBase = rtrim((string) config('app.frontend_url', 'http://localhost:3000'), '/');
        $products = Product::query()
            ->where('is_active', true)
            ->with([
                'variants' => fn ($q) => $q->where('is_active', true)->orderByDesc('is_default')->orderBy('price_paisa'),
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            ])
            ->get();

        $lines = ['id,title,description,availability,condition,price,link,image_link,brand'];
        foreach ($products as $product) {
            $variant = $product->variants->first();
            $priceBdt = $variant ? number_format($variant->price_paisa / 100, 2, '.', '') : '0.00';
            $inStock = $variant && $variant->stock_qty > 0 ? 'in stock' : 'out of stock';
            $image = $product->images->first()?->url ?? '/images/logo.png';
            if (str_starts_with($image, '/')) {
                $image = $frontendBase . $image;
            }
            $desc = strip_tags((string) ($product->short_description ?: $product->name));
            $row = [
                $product->id,
                $product->name,
                $desc,
                $inStock,
                'new',
                "{$priceBdt} BDT",
                "{$frontendBase}/products/{$product->slug}",
                $image,
                'Ghorer Bazar',
            ];
            $escaped = array_map(fn ($v) => '"' . str_replace('"', '""', (string) $v) . '"', $row);
            $lines[] = implode(',', $escaped);
        }

        return response(implode("\n", $lines), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'inline; filename="ghorer-bazar-product-feed.csv"',
        ]);
    }
}
