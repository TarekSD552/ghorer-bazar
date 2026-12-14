"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Save, CheckCircle2, X } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";

interface ShippingZoneRow {
  id: number;
  name: string;
  region_code: string;
  base_rate_paisa: number;
  free_shipping_threshold_paisa: number | null;
  estimated_days: string;
  is_active: boolean;
}

interface PaymentSettings {
  payment_numbers: { bkash: string; nagad: string; rocket: string };
  payment_methods: { cod: boolean; bkash: boolean; nagad: boolean; rocket: boolean };
}

export default function AdminSettingsPage() {
  const token = useStore((s) => s.token);
  const [zones, setZones] = useState<ShippingZoneRow[]>([]);
  const [payment, setPayment] = useState<PaymentSettings>({
    payment_numbers: { bkash: "01700-000000", nagad: "01700-000000", rocket: "01700-000000" },
    payment_methods: { cod: true, bkash: true, nagad: true, rocket: true },
  });
  const [savedToast, setSavedToast] = useState(false);

  // Zone modal
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [editingZone, setEditingZone] = useState<ShippingZoneRow | null>(null);
  const [zName, setZName] = useState("");
  const [zCode, setZCode] = useState("");
  const [zRateBdt, setZRateBdt] = useState("60");
  const [zFreeBdt, setZFreeBdt] = useState("2000");
  const [zDays, setZDays] = useState("1-2 Days");
  const [zActive, setZActive] = useState(true);

  const loadAll = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: ShippingZoneRow[] }>("/admin/shipping-zones", { token })
      .then((res) => setZones(res.data))
      .catch(() => {});
    apiFetch<{ data: PaymentSettings }>("/admin/settings", { token })
      .then((res) => {
        if (res.data?.payment_numbers && res.data?.payment_methods) {
          setPayment({
            payment_numbers: res.data.payment_numbers,
            payment_methods: res.data.payment_methods,
          });
        }
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/admin/settings", {
      method: "PUT",
      token,
      body: JSON.stringify({ settings: payment }),
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const openCreateZone = () => {
    setEditingZone(null);
    setZName("");
    setZCode("");
    setZRateBdt("60");
    setZFreeBdt("2000");
    setZDays("1-2 Days");
    setZActive(true);
    setShowZoneModal(true);
  };

  const openEditZone = (z: ShippingZoneRow) => {
    setEditingZone(z);
    setZName(z.name);
    setZCode(z.region_code);
    setZRateBdt(String(Math.round(z.base_rate_paisa / 100)));
    setZFreeBdt(
      z.free_shipping_threshold_paisa ? String(Math.round(z.free_shipping_threshold_paisa / 100)) : ""
    );
    setZDays(z.estimated_days);
    setZActive(Boolean(z.is_active));
    setShowZoneModal(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const payload = {
      name: zName.trim(),
      region_code: zCode.trim(),
      base_rate_paisa: Math.round(Number(zRateBdt) * 100),
      free_shipping_threshold_paisa: zFreeBdt ? Math.round(Number(zFreeBdt) * 100) : null,
      estimated_days: zDays.trim(),
      is_active: zActive,
    };

    if (editingZone) {
      await apiFetch(`/admin/shipping-zones/${editingZone.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch("/admin/shipping-zones", {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });
    }
    setShowZoneModal(false);
    loadAll();
  };

  const handleDeleteZone = async (z: ShippingZoneRow) => {
    if (!token || !confirm(`Delete shipping zone "${z.name}"?`)) return;
    await apiFetch(`/admin/shipping-zones/${z.id}`, { method: "DELETE", token });
    loadAll();
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Shipping &amp; Payment Settings</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage delivery charges, free shipping thresholds, and bKash/Nagad/Rocket merchant numbers
        </p>
      </div>

      {/* Payment Settings */}
      <form onSubmit={handleSavePayment} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <h2 className="text-sm font-bold text-gray-900">Payment Methods &amp; Merchant Numbers</h2>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F58220] text-white text-xs font-semibold cursor-pointer"
          >
            {savedToast ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {savedToast ? "Saved!" : "Save Payment Settings"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold">
          {(["cod", "bkash", "nagad", "rocket"] as const).map((m) => (
            <label
              key={m}
              className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg cursor-pointer"
            >
              <input
                type="checkbox"
                checked={payment.payment_methods[m]}
                onChange={(e) =>
                  setPayment({
                    ...payment,
                    payment_methods: { ...payment.payment_methods, [m]: e.target.checked },
                  })
                }
              />
              <span className="uppercase">{m === "cod" ? "Cash on Delivery" : m}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(["bkash", "nagad", "rocket"] as const).map((wallet) => (
            <div key={wallet}>
              <label className="text-xs font-semibold text-gray-700 capitalize">
                {wallet} Personal / Merchant Number
              </label>
              <input
                value={payment.payment_numbers[wallet]}
                onChange={(e) =>
                  setPayment({
                    ...payment,
                    payment_numbers: { ...payment.payment_numbers, [wallet]: e.target.value },
                  })
                }
                className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          ))}
        </div>
      </form>

      {/* Shipping Zones */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Shipping Zones &amp; Delivery Charges</h2>
          <button
            type="button"
            onClick={openCreateZone}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Zone
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-4 py-3">Zone Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Delivery Charge</th>
                <th className="px-4 py-3">Free Above</th>
                <th className="px-4 py-3">Est. Days</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {zones.map((z) => (
                <tr key={z.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 font-semibold text-gray-900">{z.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{z.region_code}</td>
                  <td className="px-4 py-3 font-bold text-[#F58220]">{formatBDT(z.base_rate_paisa)}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {z.free_shipping_threshold_paisa ? formatBDT(z.free_shipping_threshold_paisa) : "None"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">{z.estimated_days}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditZone(z)}
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteZone(z)}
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
      </div>

      {showZoneModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">
                {editingZone ? `Edit Zone: ${editingZone.name}` : "Add Shipping Zone"}
              </h2>
              <button type="button" onClick={() => setShowZoneModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveZone} className="space-y-3">
              <input
                required
                value={zName}
                onChange={(e) => setZName(e.target.value)}
                placeholder="Zone Name (e.g. Inside Dhaka Metro)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                required
                value={zCode}
                onChange={(e) => setZCode(e.target.value)}
                placeholder="Region Code (e.g. dhaka_metro)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  value={zRateBdt}
                  onChange={(e) => setZRateBdt(e.target.value)}
                  placeholder="Charge (৳)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <input
                  type="number"
                  value={zFreeBdt}
                  onChange={(e) => setZFreeBdt(e.target.value)}
                  placeholder="Free Threshold (৳)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <input
                required
                value={zDays}
                onChange={(e) => setZDays(e.target.value)}
                placeholder="Estimated Days (e.g. 1-2 Days)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={zActive} onChange={(e) => setZActive(e.target.checked)} />
                Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowZoneModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F58220] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingZone ? "Update Zone" : "Create Zone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
