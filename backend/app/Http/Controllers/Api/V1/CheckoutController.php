<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCheckout;
use App\Modules\Orders\Actions\PlaceOrderAction;
use App\Services\OrderNotificationMailer;
use App\Modules\Orders\Models\Order;
use App\Modules\Pricing\Models\Coupon;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CheckoutController extends Controller
{
    public function shippingZones(): JsonResponse
    {
        return response()->json([
            'data' => ShippingZone::query()->where('is_active', true)->orderBy('id')->get(),
        ]);
    }

    public function validateCoupon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'subtotal_paisa' => ['required', 'integer', 'min:0'],
        ]);

        $coupon = Coupon::query()->where('code', strtoupper(trim($validated['code'])))->first();
        if (! $coupon) {
            return response()->json(['message' => 'Coupon code not found.'], 404);
        }

        $discountPaisa = $coupon->calculateDiscountPaisa((int) $validated['subtotal_paisa']);
        if ($discountPaisa <= 0) {
            return response()->json(['message' => 'Coupon is expired, inactive, or minimum order not met.'], 422);
        }

        return response()->json([
            'data' => [
                'code' => $coupon->code,
                'discount_paisa' => $discountPaisa,
            ],
        ]);
    }

    public function uploadPaymentProof(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
        ]);

        $file = $request->file('file');
        $dir = public_path('uploads/payment-proofs');
        $ext = $file->getClientOriginalExtension() ?: 'jpg';
        $filename = Str::random(24).'.'.$ext;
        $mime = $file->getMimeType() ?: 'image/jpeg';
        $bytes = @file_get_contents($file->getRealPath());

        try {
            if (! is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            if (is_dir($dir) && is_writable($dir)) {
                $file->move($dir, $filename);
                $baseUrl = $request->getSchemeAndHttpHost();
                if (str_contains($request->getHost(), 'onrender.com')) {
                    $baseUrl = preg_replace('/^http:/i', 'https:', $baseUrl);
                }

                return response()->json([
                    'url' => $baseUrl.'/uploads/payment-proofs/'.$filename,
                ]);
            }
        } catch (\Throwable) {
            // Fall back to Data URI when container filesystem is not writable
        }

        if ($bytes !== false) {
            return response()->json([
                'url' => 'data:'.$mime.';base64,'.base64_encode($bytes),
            ]);
        }

        return response()->json(['message' => 'Could not upload screenshot.'], 500);
    }

    public function saveAbandonedCheckout(Request $request): JsonResponse
    {
        AbandonedCheckout::ensureTable();

        $validated = $request->validate([
            'session_id' => ['required', 'string', 'max:100'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
            'district' => ['nullable', 'string', 'max:80'],
            'address_line' => ['nullable', 'string', 'max:300'],
            'payment_method' => ['nullable', 'string', 'max:30'],
            'cart_items' => ['nullable', 'array'],
            'subtotal_paisa' => ['nullable', 'integer', 'min:0'],
        ]);

        if (empty(trim((string) ($validated['customer_phone'] ?? ''))) && empty(trim((string) ($validated['customer_name'] ?? '')))) {
            return response()->json(['status' => 'ignored']);
        }

        AbandonedCheckout::updateOrCreate(
            ['session_id' => $validated['session_id']],
            [
                'customer_name' => $validated['customer_name'] ?? null,
                'customer_phone' => $validated['customer_phone'] ?? null,
                'district' => $validated['district'] ?? null,
                'address_line' => $validated['address_line'] ?? null,
                'payment_method' => $validated['payment_method'] ?? null,
                'cart_items' => $validated['cart_items'] ?? [],
                'subtotal_paisa' => $validated['subtotal_paisa'] ?? 0,
            ]
        );

        return response()->json(['status' => 'saved']);
    }

    public function placeOrder(Request $request, PlaceOrderAction $placeOrderAction): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:150'],
            'payment_method' => ['required', 'in:cod,bkash,nagad,rocket,sslcommerz,stripe'],
            'payment_transaction_id' => ['nullable', 'required_if:payment_method,bkash,nagad,rocket', 'string', 'max:120'],
            'payment_sender_number' => ['nullable', 'required_if:payment_method,bkash,nagad,rocket', 'string', 'max:40'],
            'payment_screenshot_url' => ['nullable', 'required_if:payment_method,bkash,nagad,rocket', 'string', 'max:500'],
            'shipping_zone_id' => ['required', 'integer', 'exists:shipping_zones,id'],
            'shipping_address' => ['required', 'array'],
            'shipping_address.division' => ['required', 'string', 'max:80'],
            'shipping_address.district' => ['required', 'string', 'max:80'],
            'shipping_address.upazila' => ['nullable', 'string', 'max:80'],
            'shipping_address.address_line' => ['required', 'string', 'max:300'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $validated['user_id'] = $request->user('sanctum')?->id;

        $security = \App\Models\SiteSetting::getAllSettings()['security'] ?? [];
        $blockedPhones = array_map('strval', $security['blocked_phones'] ?? []);
        $blockedIps = array_map('strval', $security['blocked_ips'] ?? []);
        $normalizedPhone = preg_replace('/\s+/', '', (string) $validated['customer_phone']);

        if (in_array($normalizedPhone, $blockedPhones, true) || in_array((string) $request->ip(), $blockedIps, true)) {
            return response()->json([
                'message' => 'Your order could not be processed. Please contact customer support.',
            ], 422);
        }

        try {
            $result = $placeOrderAction->execute($validated);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        if ($sessionId = $request->input('abandoned_session_id')) {
            AbandonedCheckout::ensureTable();
            AbandonedCheckout::query()->where('session_id', (string) $sessionId)->delete();
        }

        $orderModel = $result['order'] ?? null;
        if ($orderModel instanceof \App\Modules\Orders\Models\Order) {
            $integrations = app(\App\Services\IntegrationsService::class);
            $integrations->sendMetaCapiPurchase($orderModel);
            $smsSettings = \App\Models\SiteSetting::getAllSettings()['sms'] ?? [];
            if (! empty($smsSettings['send_on_order_placed'])) {
                $totalBdt = number_format($orderModel->total_paisa / 100, 0);
                $integrations->sendOrderSms(
                    $orderModel->customer_phone,
                    "Thank you for ordering from Ghorer Bazar! Order #{$orderModel->order_number}, Total: BDT {$totalBdt}."
                );
            }
        }

        try {
            OrderNotificationMailer::sendNewOrderEmail($result['order']);
        } catch (\Throwable) {
            // Never block order placement if email notification fails
        }

        return response()->json([
            'data' => [
                'order' => $result['order'],
                'payment' => [
                    'gateway' => $result['payment']->gateway,
                    'status' => $result['payment']->status,
                    'idempotency_key' => $result['payment']->idempotency_key,
                    'requires_redirect' => $result['initiation']->requiresRedirect,
                    'redirect_url' => $result['initiation']->redirectUrl,
                    'client_secret' => $result['initiation']->clientSecret,
                ],
            ],
        ], 201);
    }

    public function trackOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_number' => ['required', 'string', 'max:50'],
        ]);

        $rawOrderNum = strtoupper(trim($validated['order_number']));
        $strippedOrderNum = ltrim($rawOrderNum, '#');

        $order = Order::query()
            ->where(function ($q) use ($rawOrderNum, $strippedOrderNum) {
                $q->where('order_number', $rawOrderNum)
                    ->orWhere('order_number', $strippedOrderNum);
            })
            ->with(['items', 'statusHistories', 'shippingZone'])
            ->first();

        if (! $order) {
            return response()->json(['message' => 'No matching order found for that Order ID.'], 404);
        }

        return response()->json(['data' => $order]);
    }

    public function myOrders(Request $request): JsonResponse
    {
        $user = $request->user();
        $orders = Order::query()
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if (! empty($user->phone)) {
                    $q->orWhere('customer_phone', $user->phone);
                }
            })
            ->with(['items', 'shippingZone'])
            ->latest('placed_at')
            ->paginate(15);

        return response()->json($orders);
    }
}
