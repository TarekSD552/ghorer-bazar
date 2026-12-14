<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Payments\Actions\VerifyPaymentAction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentWebhookController extends Controller
{
    public function callback(string $gateway, Request $request, VerifyPaymentAction $action): JsonResponse
    {
        $result = $action->handleCallback($gateway, $request);

        return response()->json([
            'verified' => $result->verified,
            'status' => $result->status,
            'transaction_id' => $result->gatewayTransactionId,
            'message' => $result->failureReason,
        ], $result->verified ? 200 : 422);
    }

    public function webhook(string $gateway, Request $request, VerifyPaymentAction $action): JsonResponse
    {
        $result = $action->handleWebhook($gateway, $request);

        return response()->json([
            'verified' => $result->verified,
            'status' => $result->status,
        ], $result->verified || $result->status === 'ignored' ? 200 : 400);
    }
}
