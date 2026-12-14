<?php

namespace App\Modules\Payments\DTOs;

readonly class PaymentVerificationResult
{
    public function __construct(
        public bool $verified,
        public string $idempotencyKey,
        public ?string $gatewayTransactionId = null,
        public ?int $amountPaisa = null,
        public string $status = 'failed',
        public array $rawPayload = [],
        public ?string $failureReason = null,
    ) {}
}
