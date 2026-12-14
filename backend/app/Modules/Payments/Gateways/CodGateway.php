<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;

class CodGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'cod';
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        $maxPaisa = (int) config('payments.cod.max_order_paisa', 2500000);
        if ($order->total_paisa > $maxPaisa) {
            throw new \RuntimeException('Order total exceeds maximum Cash on Delivery limit.');
        }

        // COD remains pending until courier collects cash and admin reconciles.
        return new PaymentInitiationResult(
            requiresRedirect: false,
            gatewayReference: $order->order_number,
            rawResponse: ['mode' => 'cash_on_delivery'],
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        return new PaymentVerificationResult(
            verified: false,
            idempotencyKey: (string) $request->input('idempotency_key', ''),
            status: 'pending',
            failureReason: 'COD payments are verified upon delivery reconciliation.',
        );
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        return $this->verifyCallback($request);
    }
}
