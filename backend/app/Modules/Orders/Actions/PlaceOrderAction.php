<?php

namespace App\Modules\Orders\Actions;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\Models\OrderStatusHistory;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Services\PaymentGatewayManager;
use App\Modules\Pricing\Models\Coupon;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PlaceOrderAction
{
    public function __construct(private readonly PaymentGatewayManager $gatewayManager) {}

    /**
     * @param  array{
     *   user_id?: int|null,
     *   customer_name: string,
     *   customer_phone: string,
     *   customer_email?: string|null,
     *   payment_method: string,
     *   shipping_zone_id: int,
     *   shipping_address: array,
     *   coupon_code?: string|null,
     *   notes?: string|null,
     *   items: array<int, array{product_variant_id: int, quantity: int}>
     * }  $payload
     * @return array{order: Order, payment: Payment, initiation: \App\Modules\Payments\DTOs\PaymentInitiationResult}
     */
    public function execute(array $payload): array
    {
        return DB::transaction(function () use ($payload) {
            $itemsInput = $payload['items'];
            if (empty($itemsInput)) {
                throw new \InvalidArgumentException('Order must contain at least one item.');
            }

            $variantIds = collect($itemsInput)->pluck('product_variant_id')->unique()->values()->all();
            $variants = ProductVariant::query()
                ->with('product')
                ->whereIn('id', $variantIds)
                ->where('is_active', true)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotalPaisa = 0;
            $preparedItems = [];

            foreach ($itemsInput as $row) {
                $variantId = (int) $row['product_variant_id'];
                $qty = max(1, (int) $row['quantity']);
                /** @var ProductVariant|null $variant */
                $variant = $variants->get($variantId);

                if (! $variant || ! $variant->product || ! $variant->product->is_active) {
                    throw new \RuntimeException("Product variant #{$variantId} is unavailable.");
                }

                if ($variant->availableQty() < $qty) {
                    throw new \RuntimeException("Insufficient stock for {$variant->product->name} ({$variant->name}).");
                }

                $unitPrice = (int) $variant->price_paisa;
                $lineTotal = $unitPrice * $qty;
                $subtotalPaisa += $lineTotal;

                $variant->decrement('stock_qty', $qty);

                $preparedItems[] = [
                    'product_id' => $variant->product_id,
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'variant_name' => $variant->name,
                    'sku' => $variant->sku,
                    'quantity' => $qty,
                    'unit_price_paisa' => $unitPrice,
                    'line_total_paisa' => $lineTotal,
                ];
            }

            $discountPaisa = 0;
            $couponCode = isset($payload['coupon_code']) ? strtoupper(trim((string) $payload['coupon_code'])) : null;
            if ($couponCode) {
                $coupon = Coupon::query()->where('code', $couponCode)->lockForUpdate()->first();
                if (! $coupon) {
                    throw new \RuntimeException('Invalid coupon code.');
                }
                $discountPaisa = $coupon->calculateDiscountPaisa($subtotalPaisa);
                if ($discountPaisa <= 0) {
                    throw new \RuntimeException('Coupon is not applicable to this order.');
                }
                $coupon->increment('used_count');
            }

            $zone = ShippingZone::query()->where('id', $payload['shipping_zone_id'])->where('is_active', true)->firstOrFail();
            $shippingPaisa = $zone->calculateRatePaisa($subtotalPaisa - $discountPaisa);
            $totalPaisa = max(0, $subtotalPaisa - $discountPaisa + $shippingPaisa);

            $paymentMethod = $payload['payment_method'];
            $isCod = $paymentMethod === 'cod';

            $maxSeq = Order::withTrashed()
                ->pluck('order_number')
                ->map(fn ($n) => ctype_digit((string) $n) ? (int) $n : 0)
                ->max() ?? 0;
            $nextOrderNumber = (string) ($maxSeq + 1);

            $order = Order::create([
                'order_number' => $nextOrderNumber,
                'user_id' => $payload['user_id'] ?? null,
                'customer_name' => $payload['customer_name'],
                'customer_phone' => $payload['customer_phone'],
                'customer_email' => $payload['customer_email'] ?? null,
                'status' => 'processing',
                'payment_status' => $isCod ? 'pending' : 'unpaid',
                'payment_method' => $paymentMethod,
                'currency' => $paymentMethod === 'stripe' ? 'USD' : 'BDT',
                'subtotal_paisa' => $subtotalPaisa,
                'discount_paisa' => $discountPaisa,
                'shipping_paisa' => $shippingPaisa,
                'total_paisa' => $totalPaisa,
                'coupon_code' => $discountPaisa > 0 ? $couponCode : null,
                'shipping_zone_id' => $zone->id,
                'shipping_address' => $payload['shipping_address'],
                'notes' => $payload['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($preparedItems as $item) {
                OrderItem::create(['order_id' => $order->id, ...$item]);
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => $order->status,
                'note' => $isCod ? 'Order placed with Cash on Delivery' : 'Order placed, awaiting online payment verification',
                'changed_by' => $payload['user_id'] ?? null,
            ]);

            $isManualMobile = in_array($paymentMethod, ['bkash', 'nagad', 'rocket'], true);
            $txId = isset($payload['payment_transaction_id']) ? trim((string) $payload['payment_transaction_id']) : null;
            $senderNum = isset($payload['payment_sender_number']) ? trim((string) $payload['payment_sender_number']) : null;
            $screenshotUrl = isset($payload['payment_screenshot_url']) ? trim((string) $payload['payment_screenshot_url']) : null;

            $payment = Payment::create([
                'order_id' => $order->id,
                'gateway' => $paymentMethod,
                'idempotency_key' => (string) Str::uuid(),
                'gateway_transaction_id' => $txId ?: null,
                'gateway_reference' => $senderNum ?: null,
                'gateway_payload' => $isManualMobile ? [
                    'transaction_id' => $txId ?: null,
                    'sender_number' => $senderNum ?: null,
                    'screenshot_url' => $screenshotUrl ?: null,
                ] : null,
                'status' => ($isCod || $isManualMobile) ? 'pending' : 'initiated',
                'amount_paisa' => $totalPaisa,
                'currency' => $order->currency,
            ]);

            if ($isManualMobile) {
                $initiation = new PaymentInitiationResult(
                    requiresRedirect: false,
                    redirectUrl: null,
                    gatewayReference: $txId ?: null,
                    rawResponse: $payment->gateway_payload ?? [],
                );
            } else {
                $gateway = $this->gatewayManager->resolve($paymentMethod);
                $initiation = $gateway->initiate($order, $payment);

                if ($initiation->gatewayReference) {
                    $payment->update([
                        'gateway_reference' => $initiation->gatewayReference,
                        'gateway_payload' => $initiation->rawResponse,
                    ]);
                }
            }

            return [
                'order' => $order->load(['items', 'shippingZone', 'payments']),
                'payment' => $payment->fresh(),
                'initiation' => $initiation,
            ];
        });
    }
}
