<?php

namespace App\Modules\Payments\Services;

use App\Modules\Payments\Contracts\PaymentGatewayInterface;
use App\Modules\Payments\Gateways\BkashGateway;
use App\Modules\Payments\Gateways\CodGateway;
use App\Modules\Payments\Gateways\NagadGateway;
use App\Modules\Payments\Gateways\RocketGateway;
use App\Modules\Payments\Gateways\SslcommerzGateway;
use App\Modules\Payments\Gateways\StripeGateway;

class PaymentGatewayManager
{
    public function resolve(string $gateway): PaymentGatewayInterface
    {
        return match ($gateway) {
            'cod' => new CodGateway,
            'bkash' => new BkashGateway,
            'nagad' => new NagadGateway,
            'rocket' => new RocketGateway,
            'sslcommerz' => new SslcommerzGateway,
            'stripe' => new StripeGateway,
            default => throw new \InvalidArgumentException("Unsupported payment gateway: {$gateway}"),
        };
    }
}
