<?php

namespace App\Services;

use App\Models\SiteSetting;
use App\Modules\Orders\Models\Order;
use Illuminate\Support\Facades\Mail;

class OrderNotificationMailer
{
    private static function configureMailer(array $settings): string
    {
        $siteName = trim((string) ($settings['site_name'] ?? 'Ghorer Bazar')) ?: 'Ghorer Bazar';
        $smtpEmail = trim((string) ($settings['smtp_email'] ?? ''));
        $smtpPass = str_replace(' ', '', trim((string) ($settings['smtp_app_password'] ?? '')));

        if ($smtpEmail !== '' && $smtpPass !== '') {
            config([
                'mail.default' => 'smtp',
                'mail.mailers.smtp.host' => 'smtp.gmail.com',
                'mail.mailers.smtp.port' => 587,
                'mail.mailers.smtp.scheme' => 'smtp',
                'mail.mailers.smtp.username' => $smtpEmail,
                'mail.mailers.smtp.password' => $smtpPass,
                'mail.from.address' => $smtpEmail,
                'mail.from.name' => $siteName,
            ]);
            Mail::purge('smtp');
        }

        return $siteName;
    }

    public static function sendNewOrderEmail(Order $order): void
    {
        $settings = SiteSetting::getAllSettings();
        $toEmail = trim((string) ($settings['order_notification_email'] ?? ''));
        if ($toEmail === '' || ! filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        $siteName = self::configureMailer($settings);
        $totalBdt = number_format($order->total_paisa / 100, 0);
        $addr = is_array($order->shipping_address)
            ? implode(', ', array_filter([
                $order->shipping_address['address_line'] ?? null,
                $order->shipping_address['district'] ?? null,
            ]))
            : '';

        $itemsHtml = '';
        foreach ($order->items as $item) {
            $lineBdt = number_format($item->line_total_paisa / 100, 0);
            $itemsHtml .= "<li><strong>{$item->product_name}</strong> ({$item->variant_name}) &times; {$item->quantity} &mdash; ৳{$lineBdt}</li>";
        }

        $payment = $order->payments->first();
        $txId = $payment?->gateway_transaction_id ?: ($payment?->gateway_payload['transaction_id'] ?? null);
        $txRow = $txId ? "<p><strong>Transaction ID:</strong> {$txId}</p>" : '';

        $html = "
            <div style='font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;'>
                <div style='background:#0B2D2A;color:#fff;padding:18px 24px;'>
                    <h2 style='margin:0;font-size:18px;'>New Order #{$order->order_number} &mdash; {$siteName}</h2>
                </div>
                <div style='padding:20px 24px;color:#1f2937;font-size:14px;line-height:1.6;'>
                    <p><strong>Customer:</strong> {$order->customer_name} ({$order->customer_phone})</p>
                    <p><strong>Address:</strong> {$addr}</p>
                    <p><strong>Payment Method:</strong> " . strtoupper($order->payment_method) . "</p>
                    {$txRow}
                    <p style='margin-bottom:6px;'><strong>Items:</strong></p>
                    <ul style='margin-top:0;padding-left:18px;'>{$itemsHtml}</ul>
                    <hr style='border:none;border-top:1px solid #e5e7eb;margin:16px 0;'>
                    <p style='font-size:16px;font-weight:bold;color:#F58220;margin:0;'>Total: ৳{$totalBdt}</p>
                </div>
            </div>
        ";

        Mail::html($html, function ($message) use ($toEmail, $order, $siteName) {
            $message->to($toEmail)
                ->subject("New Order #{$order->order_number} - {$siteName}");
        });
    }

    public static function sendTestEmail(string $toEmail): void
    {
        $settings = SiteSetting::getAllSettings();
        $siteName = self::configureMailer($settings);

        Mail::html(
            "<div style='font-family:Arial,sans-serif;padding:20px;border:1px solid #e5e7eb;border-radius:10px;'>
                <h3 style='color:#0B2D2A;margin-top:0;'>Test Email Successful &mdash; {$siteName}</h3>
                <p>Your free order notification email is configured properly. New orders will be sent to <strong>{$toEmail}</strong>.</p>
            </div>",
            function ($message) use ($toEmail, $siteName) {
                $message->to($toEmail)
                    ->subject("Test Order Notification - {$siteName}");
            }
        );
    }
}
