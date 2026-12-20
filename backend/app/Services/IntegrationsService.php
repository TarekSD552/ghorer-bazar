<?php

namespace App\Services;

use App\Models\SiteSetting;
use App\Modules\Orders\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class IntegrationsService
{
    public function sendMetaCapiPurchase(Order $order): void
    {
        $tracking = SiteSetting::getAllSettings()['tracking'] ?? [];
        $pixelId = trim((string) ($tracking['fb_pixel_id'] ?? ''));
        $token = trim((string) ($tracking['fb_capi_token'] ?? ''));

        if ($pixelId === '' || $token === '') {
            return;
        }

        $payload = [
            'data' => [
                [
                    'event_name' => 'Purchase',
                    'event_time' => time(),
                    'event_id' => 'order_' . $order->order_number,
                    'action_source' => 'website',
                    'user_data' => array_filter([
                        'ph' => $order->customer_phone
                            ? [hash('sha256', preg_replace('/[^0-9]/', '', $order->customer_phone))]
                            : null,
                        'em' => $order->customer_email
                            ? [hash('sha256', strtolower(trim($order->customer_email)))]
                            : null,
                    ]),
                    'custom_data' => [
                        'currency' => 'BDT',
                        'value' => round($order->total_paisa / 100, 2),
                        'order_id' => $order->order_number,
                    ],
                ],
            ],
        ];

        if (! empty($tracking['fb_test_event_code'])) {
            $payload['test_event_code'] = (string) $tracking['fb_test_event_code'];
        }

        try {
            Http::timeout(4)->post("https://graph.facebook.com/v20.0/{$pixelId}/events?access_token={$token}", $payload);
        } catch (\Throwable $e) {
            Log::warning('Meta CAPI Purchase failed', ['order' => $order->order_number, 'error' => $e->getMessage()]);
        }
    }

    public function sendOrderSms(string $phone, string $message): void
    {
        $sms = SiteSetting::getAllSettings()['sms'] ?? [];
        if (empty($sms['enabled']) || empty($sms['api_key'])) {
            return;
        }

        $provider = (string) ($sms['provider'] ?? 'bulksmsbd');
        $apiKey = (string) $sms['api_key'];
        $senderId = (string) ($sms['sender_id'] ?? '8809617611066');

        try {
            match ($provider) {
                'bulksmsbd' => Http::timeout(4)->get('http://bulksmsbd.net/api/smsapi', [
                    'api_key' => $apiKey,
                    'type' => 'text',
                    'number' => $phone,
                    'senderid' => $senderId,
                    'message' => $message,
                ]),
                'greenweb' => Http::timeout(4)->asForm()->post('http://api.greenweb.com.bd/api.php', [
                    'token' => $apiKey,
                    'to' => $phone,
                    'message' => $message,
                ]),
                default => null,
            };
        } catch (\Throwable $e) {
            Log::warning('SMS dispatch failed', ['provider' => $provider, 'error' => $e->getMessage()]);
        }
    }

    /**
     * @return array{consignment_id?: string|int, tracking_code?: string, message: string}
     */
    public function bookSteadfastCourier(Order $order): array
    {
        $courier = SiteSetting::getAllSettings()['courier']['steadfast'] ?? [];
        $apiKey = trim((string) ($courier['api_key'] ?? ''));
        $secretKey = trim((string) ($courier['secret_key'] ?? ''));

        if (empty($courier['enabled']) || $apiKey === '' || $secretKey === '') {
            throw new \RuntimeException('Please enable Steadfast Courier and set API Key & Secret Key in Admin -> Courier, SMS & WhatsApp.');
        }

        $address = is_array($order->shipping_address)
            ? implode(', ', array_filter([
                $order->shipping_address['address_line'] ?? null,
                $order->shipping_address['upazila'] ?? null,
                $order->shipping_address['district'] ?? null,
            ]))
            : '';

        $codAmount = $order->payment_status === 'paid' ? 0 : round($order->total_paisa / 100);

        $response = Http::timeout(10)
            ->withHeaders([
                'Api-Key' => $apiKey,
                'Secret-Key' => $secretKey,
                'Content-Type' => 'application/json',
            ])
            ->post('https://portal.steadfast.com.bd/api/v1/create_order', [
                'invoice' => $order->order_number,
                'recipient_name' => $order->customer_name,
                'recipient_phone' => $order->customer_phone,
                'recipient_address' => $address ?: 'Dhaka, Bangladesh',
                'cod_amount' => $codAmount,
                'note' => (string) ($order->notes ?? ''),
            ]);

        $json = $response->json();
        if (! $response->successful() || ($json['status'] ?? null) !== 200) {
            throw new \RuntimeException($json['message'] ?? 'Steadfast API error (' . $response->status() . ')');
        }

        $consignment = $json['consignment'] ?? [];
        $trackingCode = (string) ($consignment['tracking_code'] ?? '');
        $consignmentId = $consignment['consignment_id'] ?? '';

        $order->update([
            'status' => 'shipped',
            'notes' => trim(($order->notes ? $order->notes . "\n" : '') . "Steadfast Tracking: {$trackingCode} (ID: {$consignmentId})"),
        ]);

        return [
            'consignment_id' => $consignmentId,
            'tracking_code' => $trackingCode,
            'message' => "Booked with Steadfast (Tracking: {$trackingCode})",
        ];
    }
}
