<?php

namespace App\Modules\Payments\DTOs;

readonly class PaymentInitiationResult
{
    public function __construct(
        public bool $requiresRedirect,
        public ?string $redirectUrl = null,
        public ?string $gatewayReference = null,
        public ?string $clientSecret = null,
        public array $rawResponse = [],
    ) {}
}
