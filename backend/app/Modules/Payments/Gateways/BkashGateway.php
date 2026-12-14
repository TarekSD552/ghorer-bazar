<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class BkashGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'bkash';
    }

    private function grantToken(): string
    {
        $cfg = config('payments.bkash');
        if (empty($cfg['app_key']) || empty($cfg['app_secret']) || empty($cfg['username']) || empty($cfg['password'])) {
            throw new \RuntimeException('bKash gateway credentials are not configured.');
        }

        $res = Http::withHeaders([
            'username' => $cfg['username'],
            'password' => $cfg['password'],
        ])->post("{$cfg['base_url']}/tokenized/checkout/token/grant", [
            'app_key' => $cfg['app_key'],
            'app_secret' => $cfg['app_secret'],
        ]);

        if (! $res->successful() || empty($res->json('id_token'))) {
            throw new \RuntimeException('Failed to authenticate with bKash API.');
        }

        return $res->json('id_token');
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        $cfg = config('payments.bkash');
        $token = $this->grantToken();
        $amountBdt = number_format($order->total_paisa / 100, 2, '.', '');

        $res = Http::withHeaders([
            'authorization' => $token,
            'x-app-key' => $cfg['app_key'],
        ])->post("{$cfg['base_url']}/tokenized/checkout/create", [
            'mode' => '0011',
            'payerReference' => $order->customer_phone,
            'callbackURL' => $cfg['callback_url'].'?ref='.$payment->idempotency_key,
            'amount' => $amountBdt,
            'currency' => 'BDT',
            'intent' => 'sale',
            'merchantInvoiceNumber' => $order->order_number,
        ]);

        $data = $res->json() ?? [];
        if (! $res->successful() || empty($data['bkashURL']) || empty($data['paymentID'])) {
            throw new \RuntimeException($data['statusMessage'] ?? 'bKash payment creation failed.');
        }

        return new PaymentInitiationResult(
            requiresRedirect: true,
            redirectUrl: $data['bkashURL'],
            gatewayReference: $data['paymentID'],
            rawResponse: $data,
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        $paymentId = (string) $request->input('paymentID', '');
        $idempotencyKey = (string) $request->input('ref', '');
        if ($paymentId === '' || $request->input('status') !== 'success') {
            return new PaymentVerificationResult(
                verified: false,
                idempotencyKey: $idempotencyKey,
                status: 'failed',
                rawPayload: $request->all(),
                failureReason: 'bKash callback status was not successful.',
            );
        }

        $cfg = config('payments.bkash');
        $token = $this->grantToken();

        $res = Http::withHeaders([
            'authorization' => $token,
            'x-app-key' => $cfg['app_key'],
        ])->post("{$cfg['base_url']}/tokenized/checkout/execute", [
            'paymentID' => $paymentId,
        ]);

        $data = $res->json() ?? [];
        $completed = $res->successful()
            && ($data['statusCode'] ?? null) === '0000'
            && ($data['transactionStatus'] ?? null) === 'Completed';

        return new PaymentVerificationResult(
            verified: $completed,
            idempotencyKey: $idempotencyKey,
            gatewayTransactionId: $data['trxID'] ?? null,
            amountPaisa: isset($data['amount']) ? (int) round(((float) $data['amount']) * 100) : null,
            status: $completed ? 'verified' : 'failed',
            rawPayload: $data,
            failureReason: $completed ? null : ($data['statusMessage'] ?? 'bKash execute verification failed.'),
        );
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        return $this->verifyCallback($request);
    }
}
