"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";

interface CouponRow {
  id: number;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  min_order_paisa: number;
  max_discount_paisa: number | null;
  usage_limit: number | null;
  used_count: number;
  is_active: boolean;
}

export default function AdminCouponsPage() {
  const token = useStore((s) => s.token);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CouponRow | null>(null);

  const [code, setCode] = useState("");
  const [type, setType] = useState<"percentage" | "fixed">("percentage");
  const [value, setValue] = useState("10");
  const [minOrderBdt, setMinOrderBdt] = useState("500");
  const [maxDiscountBdt, setMaxDiscountBdt] = useState("500");
  const [usageLimit, setUsageLimit] = useState("");
  const [isActive, setIsActive] = useState(true);

  const loadCoupons = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: CouponRow[] }>("/admin/coupons", { token })
      .then((res) => setCoupons(res.data))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setType("percentage");
    setValue("10");
    setMinOrderBdt("500");
    setMaxDiscountBdt("500");
    setUsageLimit("");
    setIsActive(true);
    setShowModal(true);
  };

  const openEdit = (c: CouponRow) => {
    setEditing(c);
    setCode(c.code);
    setType(c.type);
    setValue(c.type === "fixed" ? String(Math.round(c.value / 100)) : String(c.value));
    setMinOrderBdt(String(Math.round(c.min_order_paisa / 100)));
    setMaxDiscountBdt(c.max_discount_paisa ? String(Math.round(c.max_discount_paisa / 100)) : "");
    setUsageLimit(c.usage_limit ? String(c.usage_limit) : "");
    setIsActive(Boolean(c.is_active));
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const payload = {
      code: code.trim().toUpperCase(),
      type,
      value: type === "fixed" ? Math.round(Number(value) * 100) : Number(value),
      min_order_paisa: Math.round(Number(minOrderBdt || 0) * 100),
      max_discount_paisa: maxDiscountBdt ? Math.round(Number(maxDiscountBdt) * 100) : null,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      is_active: isActive,
    };

    if (editing) {
      await apiFetch(`/admin/coupons/${editing.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch("/admin/coupons", {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });
    }
    setShowModal(false);
    loadCoupons();
  };

  const handleDelete = async (c: CouponRow) => {
    if (!token || !confirm(`Delete coupon "${c.code}"?`)) return;
    await apiFetch(`/admin/coupons/${c.id}`, { method: "DELETE", token });
    loadCoupons();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Coupons &amp; Discounts</h1>
          <p className="text-xs text-gray-500 mt-0.5">Create, edit, enable/disable, or delete promo codes</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F58220] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Coupon
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600 uppercase">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50/70">
                <td className="px-4 py-3 font-mono font-bold text-[#0B2D2A]">{c.code}</td>
                <td className="px-4 py-3 font-semibold text-[#F58220]">
                  {c.type === "percentage" ? `${c.value}%` : formatBDT(c.value)}
                </td>
                <td className="px-4 py-3 text-gray-600">{formatBDT(c.min_order_paisa)}</td>
                <td className="px-4 py-3 text-xs text-gray-600">
                  {c.used_count} / {c.usage_limit ?? "∞"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      c.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {c.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">
                {editing ? `Edit Coupon: ${editing.code}` : "Create Coupon"}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-700">Coupon Code *</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="EID20"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as "percentage" | "fixed")}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (৳ BDT)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700">
                    Value ({type === "percentage" ? "%" : "৳"}) *
                  </label>
                  <input
                    required
                    type="number"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700">Min Order (৳)</label>
                  <input
                    type="number"
                    value={minOrderBdt}
                    onChange={(e) => setMinOrderBdt(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700">Max Disc. (৳)</label>
                  <input
                    type="number"
                    value={maxDiscountBdt}
                    onChange={(e) => setMaxDiscountBdt(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700">Usage Limit</label>
                  <input
                    type="number"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder="∞"
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F58220] text-white text-xs font-semibold cursor-pointer"
                >
                  {editing ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
