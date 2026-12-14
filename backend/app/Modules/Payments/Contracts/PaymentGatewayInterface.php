<?php

namespace App\Modules\Payments\Contracts;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\DTOs\PaymentInitiationResult;
use App\Modules\Payments\DTOs\PaymentVerificationResult;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    public function gatewayName(): string;

    public function initiate(Order $order, Payment $payment): PaymentInitiationResult;

    public function verifyCallback(Request $request): PaymentVerificationResult;

    public function verifyWebhook(Request $request): PaymentVerificationResult;
}
