"use client";

import { useEffect, useState } from "react";
import { PackageSearch, CheckCircle2 } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import type { Order } from "@/lib/types";

const PLACEHOLDER_TEXT = "Type your order id";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Typewriter placeholder animation state
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (orderNumber.length > 0) return;

    const delay = isDeleting ? 55 : charIndex === PLACEHOLDER_TEXT.length ? 1200 : 95;
    const timer = setTimeout(() => {
      if (!isDeleting) {
        if (charIndex < PLACEHOLDER_TEXT.length) {
          setCharIndex((c) => c + 1);
        } else {
          setIsDeleting(true);
        }
      } else {
        if (charIndex > 0) {
          setCharIndex((c) => c - 1);
        } else {
          setIsDeleting(false);
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, orderNumber]);

  const animatedPlaceholder = `${PLACEHOLDER_TEXT.slice(0, charIndex)}|`;

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ data: Order }>("/orders/track", {
        method: "POST",
        body: JSON.stringify({ order_number: orderNumber }),
      });
      setOrder(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order not found");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <PackageSearch className="w-10 h-10 text-[#F58220] mx-auto mb-2" />
        <h1 className="text-2xl font-bold text-gray-900">Track Your Order</h1>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-xs"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder={animatedPlaceholder}
          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#F58220]"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-[#F58220] hover:bg-[#0B2D2A] text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          {loading ? "Searching..." : "Track Order"}
        </button>
        {error && <p className="text-xs text-red-600 text-center">{error}</p>}
      </form>

      {order && (
        <div className="mt-6 bg-white border border-gray-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
            <div>
              <p className="text-xs text-gray-500">Order ID</p>
              <p className="font-bold text-lg text-gray-900">{order.order_number}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#0B2D2A] text-white text-xs font-bold uppercase">
              {order.status}
            </span>
          </div>

          <div className="space-y-2 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  {item.product_name} ({item.variant_name}) &times; {item.quantity}
                </span>
                <span className="font-semibold">{formatBDT(item.line_total_paisa, true)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold pt-2 border-t border-gray-100">
              <span>Total</span>
              <span className="text-[#F58220]">{formatBDT(order.total_paisa, true)}</span>
            </div>
          </div>

          {order.status_histories && order.status_histories.length > 0 && (
            <div className="pt-3 border-t border-gray-100 space-y-2">
              <p className="text-xs font-bold uppercase text-gray-500">Timeline</p>
              {order.status_histories.map((h) => (
                <div key={h.id} className="flex items-start gap-2 text-xs text-gray-700">
                  <CheckCircle2 className="w-4 h-4 text-[#F58220] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold uppercase">{h.to_status}</span>
                    {h.note && <span className="text-gray-500"> — {h.note}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
