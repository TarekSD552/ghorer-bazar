"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/store/useCartStore";
import type { User } from "@/lib/types";

export default function AuthPage() {
  const router = useRouter();
  const setAuth = useStore((s) => s.setAuth);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : { name, phone, email, password, password_confirmation: passwordConfirmation };

      const res = await apiFetch<{ user: User; token: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      setAuth(res.user, res.token);
      if (res.user.roles.some((r) => ["super-admin", "store-manager", "order-operator"].includes(r))) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
        <div className="flex border-b border-gray-100 mb-6">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 cursor-pointer ${
              mode === "login"
                ? "border-[#F58220] text-[#F58220]"
                : "border-transparent text-gray-500"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 pb-3 text-sm font-bold border-b-2 cursor-pointer ${
              mode === "register"
                ? "border-[#F58220] text-[#F58220]"
                : "border-transparent text-gray-500"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm"
              />
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (017XXXXXXXX)"
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm"
              />
            </>
          )}
          <input
            type="text"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Username or Email"
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm"
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 pr-10 border border-gray-300 rounded-lg text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {mode === "register" && (
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Confirm Password"
                className="w-full px-3.5 py-2.5 pr-10 border border-gray-300 rounded-lg text-sm"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#F58220] hover:bg-[#df6f10] text-white font-bold text-sm cursor-pointer"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Register"}
          </button>
        </form>
      </div>
    </div>
  );
}
