<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;
use Stripe\PaymentIntent;
use Stripe\Stripe;
use Stripe\Webhook;

class StripeGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'stripe';
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        $secret = config('payments.stripe.secret_key');
        if (empty($secret)) {
            throw new \RuntimeException('Stripe secret key is not configured.');
        }

        Stripe::setApiKey($secret);
        $intent = PaymentIntent::create([
            'amount' => $order->total_paisa,
            'currency' => strtolower($order->currency ?: config('payments.stripe.currency', 'usd')),
            'metadata' => [
                'order_number' => $order->order_number,
                'idempotency_key' => $payment->idempotency_key,
            ],
        ], ['idempotency_key' => $payment->idempotency_key]);

        return new PaymentInitiationResult(
            requiresRedirect: false,
            gatewayReference: $intent->id,
            clientSecret: $intent->client_secret,
            rawResponse: ['id' => $intent->id, 'status' => $intent->status],
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        return $this->verifyWebhook($request);
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        $webhookSecret = config('payments.stripe.webhook_secret');
        $sigHeader = (string) $request->header('Stripe-Signature', '');
        if (empty($webhookSecret) || $sigHeader === '') {
            return new PaymentVerificationResult(
                verified: false,
                idempotencyKey: '',
                status: 'failed',
                failureReason: 'Missing Stripe webhook secret or signature.',
            );
        }

        try {
            $event = Webhook::constructEvent($request->getContent(), $sigHeader, $webhookSecret);
        } catch (\Throwable $e) {
            return new PaymentVerificationResult(
                verified: false,
                idempotencyKey: '',
                status: 'failed',
                failureReason: $e->getMessage(),
            );
        }

        if ($event->type === 'payment_intent.succeeded') {
            $intent = $event->data->object;
            return new PaymentVerificationResult(
                verified: true,
                idempotencyKey: (string) ($intent->metadata->idempotency_key ?? ''),
                gatewayTransactionId: $intent->id,
                amountPaisa: (int) $intent->amount_received,
                status: 'verified',
                rawPayload: $event->toArray(),
            );
        }

        return new PaymentVerificationResult(
            verified: false,
            idempotencyKey: '',
            status: 'ignored',
            rawPayload: $event->toArray(),
            failureReason: 'Unhandled Stripe event type: '.$event->type,
        );
    }
}
