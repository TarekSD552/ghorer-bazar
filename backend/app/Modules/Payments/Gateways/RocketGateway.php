<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;

class RocketGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'rocket';
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        if (empty(config('payments.rocket.merchant_id'))) {
            throw new \RuntimeException('Rocket gateway credentials are not configured.');
        }

        return new PaymentInitiationResult(
            requiresRedirect: true,
            redirectUrl: config('payments.rocket.callback_url').'?ref='.$payment->idempotency_key,
            gatewayReference: $payment->idempotency_key,
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        return new PaymentVerificationResult(
            verified: false,
            idempotencyKey: (string) $request->input('ref', ''),
            status: 'failed',
            rawPayload: $request->all(),
            failureReason: 'Rocket gateway verification requires live merchant credentials.',
        );
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        return $this->verifyCallback($request);
    }
}
