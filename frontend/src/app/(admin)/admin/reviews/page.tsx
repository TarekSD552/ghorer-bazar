"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle2, EyeOff, Trash2, Star } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

interface AdminReviewRow {
  id: number;
  rating: number;
  title: string | null;
  comment: string | null;
  is_approved: boolean;
  created_at: string;
  product?: { id: number; name: string; slug: string } | null;
  user?: { id: number; name: string; email: string } | null;
}

export default function AdminReviewsPage() {
  const token = useStore((s) => s.token);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);

  const loadReviews = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: AdminReviewRow[] }>("/admin/reviews", { token })
      .then((res) => setReviews(res.data))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const toggleApproval = async (r: AdminReviewRow) => {
    if (!token) return;
    await apiFetch(`/admin/reviews/${r.id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ is_approved: !r.is_approved }),
    });
    loadReviews();
  };

  const deleteReview = async (r: AdminReviewRow) => {
    if (!token || !confirm("Delete this review?")) return;
    await apiFetch(`/admin/reviews/${r.id}`, { method: "DELETE", token });
    loadReviews();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customer Reviews</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Approve, hide, or delete customer reviews across all products
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600 uppercase">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Comment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-gray-500">
                  No reviews submitted yet.
                </td>
              </tr>
            ) : (
              reviews.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">{r.user?.name || "Customer"}</p>
                    <p className="text-[11px] text-gray-500">{r.user?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-gray-700">
                    {r.product?.name || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 max-w-xs truncate">
                    {r.comment || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        r.is_approved ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {r.is_approved ? "Approved" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleApproval(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-semibold hover:bg-gray-100 cursor-pointer"
                      >
                        {r.is_approved ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Approve
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReview(r)}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
