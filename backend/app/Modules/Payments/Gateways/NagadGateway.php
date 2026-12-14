<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class NagadGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'nagad';
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        $cfg = config('payments.nagad');
        if (empty($cfg['merchant_id']) || empty($cfg['merchant_private_key']) || empty($cfg['pg_public_key'])) {
            throw new \RuntimeException('Nagad gateway credentials are not configured.');
        }

        $dateTime = now('Asia/Dhaka')->format('YmdHis');
        $sensitive = [
            'merchantId' => $cfg['merchant_id'],
            'datetime' => $dateTime,
            'orderId' => $order->order_number,
            'challenge' => bin2hex(random_bytes(16)),
        ];

        $privateKey = openssl_pkey_get_private($cfg['merchant_private_key']);
        $publicKey = openssl_pkey_get_public($cfg['pg_public_key']);
        if (! $privateKey || ! $publicKey) {
            throw new \RuntimeException('Invalid Nagad RSA keys.');
        }

        $jsonSensitive = json_encode($sensitive, JSON_THROW_ON_ERROR);
        openssl_public_encrypt($jsonSensitive, $encrypted, $publicKey);
        openssl_sign($jsonSensitive, $signature, $privateKey, OPENSSL_ALGO_SHA256);

        $res = Http::withHeaders([
            'X-KM-Api-Version' => 'v-0.2.0',
            'X-KM-IP-V4' => request()->ip() ?? '127.0.0.1',
            'X-KM-Client-Type' => 'PC_WEB',
        ])->post("{$cfg['base_url']}/check-out/initialize/{$cfg['merchant_id']}/{$order->order_number}", [
            'dateTime' => $dateTime,
            'sensitiveData' => base64_encode($encrypted),
            'signature' => base64_encode($signature),
        ]);

        $data = $res->json() ?? [];
        if (! $res->successful() || empty($data['sensitiveData'])) {
            throw new \RuntimeException($data['message'] ?? 'Nagad initialization failed.');
        }

        return new PaymentInitiationResult(
            requiresRedirect: true,
            redirectUrl: $data['callBackUrl'] ?? null,
            gatewayReference: $payment->idempotency_key,
            rawResponse: $data,
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        $paymentRefId = (string) $request->input('payment_ref_id', '');
        $idempotencyKey = (string) $request->input('order_id', '');
        $cfg = config('payments.nagad');

        if ($paymentRefId === '') {
            return new PaymentVerificationResult(
                verified: false,
                idempotencyKey: $idempotencyKey,
                status: 'failed',
                rawPayload: $request->all(),
                failureReason: 'Missing Nagad payment_ref_id.',
            );
        }

        $res = Http::get("{$cfg['base_url']}/verify/payment/{$paymentRefId}");
        $data = $res->json() ?? [];
        $valid = $res->successful() && ($data['status'] ?? null) === 'Success';

        return new PaymentVerificationResult(
            verified: $valid,
            idempotencyKey: $idempotencyKey,
            gatewayTransactionId: $data['issuerPaymentRefNo'] ?? $paymentRefId,
            amountPaisa: isset($data['amount']) ? (int) round(((float) $data['amount']) * 100) : null,
            status: $valid ? 'verified' : 'failed',
            rawPayload: $data,
            failureReason: $valid ? null : 'Nagad verification API rejected transaction.',
        );
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        return $this->verifyCallback($request);
    }
}
