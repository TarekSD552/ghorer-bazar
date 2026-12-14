<?php

namespace App\Modules\Payments\Actions;

use App\Modules\Orders\Models\OrderStatusHistory;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Models\PaymentWebhookLog;
use App\Modules\Payments\Services\PaymentGatewayManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VerifyPaymentAction
{
    public function __construct(private readonly PaymentGatewayManager $gatewayManager) {}

    public function handleCallback(string $gatewayName, Request $request): PaymentVerificationResult
    {
        $gateway = $this->gatewayManager->resolve($gatewayName);
        $result = $gateway->verifyCallback($request);

        return $this->recordAndApply($gatewayName, 'callback', $request, $result);
    }

    public function handleWebhook(string $gatewayName, Request $request): PaymentVerificationResult
    {
        $gateway = $this->gatewayManager->resolve($gatewayName);
        $result = $gateway->verifyWebhook($request);

        return $this->recordAndApply($gatewayName, 'webhook', $request, $result);
    }

    private function recordAndApply(
        string $gatewayName,
        string $eventType,
        Request $request,
        PaymentVerificationResult $result,
    ): PaymentVerificationResult {
        $log = PaymentWebhookLog::create([
            'gateway' => $gatewayName,
            'event_type' => $eventType,
            'idempotency_key' => $result->idempotencyKey ?: null,
            'headers' => $request->headers->all(),
            'payload' => $request->all(),
            'signature_valid' => $result->verified,
            'processing_status' => 'received',
            'error_message' => $result->failureReason,
        ]);

        if (! $result->verified || $result->idempotencyKey === '') {
            $log->update(['processing_status' => $result->status === 'ignored' ? 'ignored' : 'failed']);
            return $result;
        }

        DB::transaction(function () use ($result, $log) {
            $payment = Payment::query()
                ->with('order')
                ->where('idempotency_key', $result->idempotencyKey)
                ->lockForUpdate()
                ->first();

            if (! $payment) {
                $log->update(['processing_status' => 'failed', 'error_message' => 'Payment record not found.']);
                return;
            }

            if ($payment->status === 'verified') {
                $log->update(['processing_status' => 'ignored']);
                return;
            }

            if ($result->amountPaisa !== null && $result->amountPaisa < $payment->amount_paisa) {
                $log->update(['processing_status' => 'failed', 'error_message' => 'Paid amount is less than order total.']);
                return;
            }

            $payment->update([
                'status' => 'verified',
                'gateway_transaction_id' => $result->gatewayTransactionId,
                'gateway_payload' => $result->rawPayload,
                'verified_at' => now(),
            ]);

            $order = $payment->order;
            $fromStatus = $order->status;
            $order->update([
                'payment_status' => 'paid',
                'status' => $fromStatus === 'awaiting_payment' ? 'confirmed' : $fromStatus,
            ]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => $fromStatus,
                'to_status' => $order->status,
                'note' => "Payment verified via {$payment->gateway} ({$result->gatewayTransactionId})",
            ]);

            $log->update(['processing_status' => 'processed']);
        });

        return $result;
    }
}
