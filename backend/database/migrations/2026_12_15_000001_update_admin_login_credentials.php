<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Hash;

return new class extends Migration
{
    public function up(): void
    {
        $admin = User::query()
            ->where('email', 'admin@ghorerbazar.com')
            ->orWhere('email', 'admin')
            ->first();

        if (! $admin) {
            $admin = User::query()
                ->whereHas('roles', fn ($query) => $query
                    ->where('name', 'super-admin')
                    ->where('guard_name', 'web'))
                ->first();
        }

        if (! $admin) {
            return;
        }

        $adminEmail = config('admin.email');
        $adminPassword = config('admin.password');

        if (! is_string($adminEmail) || $adminEmail === '' || ! is_string($adminPassword) || $adminPassword === '') {
            throw new \RuntimeException('ADMIN_EMAIL and ADMIN_PASSWORD must be set before running the admin credential migration.');
        }

        $admin->update([
            'email' => $adminEmail,
            'password' => Hash::make($adminPassword),
            'is_active' => true,
        ]);
    }

    public function down(): void
    {
        // No destructive rollback for credentials
    }
};
