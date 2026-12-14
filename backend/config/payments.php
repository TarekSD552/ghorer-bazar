<?php

return [
    'cod' => [
        'enabled' => true,
        'max_order_paisa' => env('COD_MAX_ORDER_PAISA', 2500000), // 25,000 BDT
    ],
    'bkash' => [
        'sandbox' => env('BKASH_SANDBOX', true),
        'base_url' => env('BKASH_BASE_URL', 'https://tokenized.sandbox.bka.sh/v1.2.0-beta'),
        'app_key' => env('BKASH_APP_KEY'),
        'app_secret' => env('BKASH_APP_SECRET'),
        'username' => env('BKASH_USERNAME'),
        'password' => env('BKASH_PASSWORD'),
        'callback_url' => env('BKASH_CALLBACK_URL', 'http://localhost:3000/checkout/callback/bkash'),
    ],
    'nagad' => [
        'sandbox' => env('NAGAD_SANDBOX', true),
        'base_url' => env('NAGAD_BASE_URL', 'http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs'),
        'merchant_id' => env('NAGAD_MERCHANT_ID'),
        'merchant_private_key' => env('NAGAD_MERCHANT_PRIVATE_KEY'),
        'pg_public_key' => env('NAGAD_PG_PUBLIC_KEY'),
        'callback_url' => env('NAGAD_CALLBACK_URL', 'http://localhost:3000/checkout/callback/nagad'),
    ],
    'sslcommerz' => [
        'sandbox' => env('SSLCOMMERZ_SANDBOX', true),
        'base_url' => env('SSLCOMMERZ_BASE_URL', 'https://sandbox.sslcommerz.com'),
        'store_id' => env('SSLCOMMERZ_STORE_ID'),
        'store_password' => env('SSLCOMMERZ_STORE_PASSWORD'),
        'ipn_url' => env('SSLCOMMERZ_IPN_URL', 'http://localhost:8000/api/v1/payments/webhook/sslcommerz'),
        'success_url' => env('SSLCOMMERZ_SUCCESS_URL', 'http://localhost:3000/checkout/callback/sslcommerz'),
        'fail_url' => env('SSLCOMMERZ_FAIL_URL', 'http://localhost:3000/checkout/failed'),
        'cancel_url' => env('SSLCOMMERZ_CANCEL_URL', 'http://localhost:3000/checkout'),
    ],
    'stripe' => [
        'secret_key' => env('STRIPE_SECRET_KEY'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'currency' => env('STRIPE_CURRENCY', 'usd'),
    ],
];
