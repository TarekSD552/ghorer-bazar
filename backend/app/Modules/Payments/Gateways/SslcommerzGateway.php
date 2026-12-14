<?php

namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class SslcommerzGateway implements PaymentGatewayInterface
{
    public function gatewayName(): string
    {
        return 'sslcommerz';
    }

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult
    {
        $cfg = config('payments.sslcommerz');
        if (empty($cfg['store_id']) || empty($cfg['store_password'])) {
            throw new \RuntimeException('SSLCommerz credentials are not configured.');
        }

        $res = Http::asForm()->post("{$cfg['base_url']}/gwprocess/v4/api.php", [
            'store_id' => $cfg['store_id'],
            'store_passwd' => $cfg['store_password'],
            'total_amount' => number_format($order->total_paisa / 100, 2, '.', ''),
            'currency' => 'BDT',
            'tran_id' => $payment->idempotency_key,
            'success_url' => $cfg['success_url'],
            'fail_url' => $cfg['fail_url'],
            'cancel_url' => $cfg['cancel_url'],
            'ipn_url' => $cfg['ipn_url'],
            'cus_name' => $order->customer_name,
            'cus_email' => $order->customer_email ?: 'customer@ghorerbazar.local',
            'cus_phone' => $order->customer_phone,
            'cus_add1' => $order->shipping_address['address_line'] ?? 'Dhaka',
            'cus_city' => $order->shipping_address['district'] ?? 'Dhaka',
            'cus_country' => 'Bangladesh',
            'shipping_method' => 'Courier',
            'product_name' => 'Ghorer Bazar Order '.$order->order_number,
            'product_category' => 'Grocery',
            'product_profile' => 'physical-goods',
        ]);

        $data = $res->json() ?? [];
        if (! $res->successful() || ($data['status'] ?? null) !== 'SUCCESS' || empty($data['GatewayPageURL'])) {
            throw new \RuntimeException($data['failedreason'] ?? 'SSLCommerz session initialization failed.');
        }

        return new PaymentInitiationResult(
            requiresRedirect: true,
            redirectUrl: $data['GatewayPageURL'],
            gatewayReference: $data['sessionkey'] ?? null,
            rawResponse: $data,
        );
    }

    public function verifyCallback(Request $request): PaymentVerificationResult
    {
        $valId = (string) $request->input('val_id', '');
        $tranId = (string) $request->input('tran_id', '');
        $cfg = config('payments.sslcommerz');

        if ($valId === '' || $tranId === '' || empty($cfg['store_id']) || empty($cfg['store_password'])) {
            return new PaymentVerificationResult(
                verified: false,
                idempotencyKey: $tranId,
                status: 'failed',
                rawPayload: $request->all(),
                failureReason: 'Missing SSLCommerz validation parameters or credentials.',
            );
        }

        $res = Http::get("{$cfg['base_url']}/validator/api/validationserverAPI.php", [
            'val_id' => $valId,
            'store_id' => $cfg['store_id'],
            'store_passwd' => $cfg['store_password'],
            'format' => 'json',
        ]);

        $data = $res->json() ?? [];
        $valid = $res->successful() && in_array($data['status'] ?? '', ['VALID', 'VALIDATED'], true);

        return new PaymentVerificationResult(
            verified: $valid,
            idempotencyKey: $tranId,
            gatewayTransactionId: $data['bank_tran_id'] ?? $valId,
            amountPaisa: isset($data['amount']) ? (int) round(((float) $data['amount']) * 100) : null,
            status: $valid ? 'verified' : 'failed',
            rawPayload: $data,
            failureReason: $valid ? null : 'SSLCommerz validation API rejected transaction.',
        );
    }

    public function verifyWebhook(Request $request): PaymentVerificationResult
    {
        return $this->verifyCallback($request);
    }
}
