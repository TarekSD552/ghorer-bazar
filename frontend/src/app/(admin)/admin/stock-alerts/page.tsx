"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle2, Package, Save, Search } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

interface StockVariant {
  id: number;
  name: string;
  sku: string;
  stock_qty: number;
  product?: {
    id: number;
    name: string;
    slug: string;
    images?: { url: string; is_primary?: boolean }[];
  };
}

export default function AdminStockAlertsPage() {
  const token = useStore((s) => s.token);
  const [variants, setVariants] = useState<StockVariant[]>([]);
  const [filter, setFilter] = useState<"alerts" | "stockout" | "low" | "all">("alerts");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedMsg, setSavedMsg] = useState("");

  const loadVariants = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: StockVariant[] }>(`/admin/stock-alerts?filter=${filter}`, { token })
      .then((res) => {
        const list = res.data ?? [];
        setVariants(list);
        const drafts: Record<number, string> = {};
        list.forEach((v) => {
          drafts[v.id] = String(v.stock_qty);
        });
        setStockDrafts(drafts);
      })
      .catch(() => {});
  }, [token, filter]);

  useEffect(() => {
    loadVariants();
  }, [loadVariants]);

  const handleSaveStock = async (variantId: number) => {
    if (!token) return;
    const qty = Math.max(0, parseInt(stockDrafts[variantId] || "0", 10) || 0);
    setSavingId(variantId);
    setSavedMsg("");
    try {
      await apiFetch(`/admin/variants/${variantId}/stock`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ stock_qty: qty }),
      });
      setSavedMsg("Stock updated successfully.");
      loadVariants();
    } finally {
      setSavingId(null);
    }
  };

  const filtered = variants.filter((v) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (v.product?.name || "").toLowerCase().includes(q) ||
      v.name.toLowerCase().includes(q) ||
      v.sku.toLowerCase().includes(q)
    );
  });

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#F58220]" />
              Stock Alerts &amp; Inventory
            </h1>
            <p className="text-xs text-gray-500">
              View stockout &amp; low-stock products (≤ 5) and update stock quantities directly.
            </p>
          </div>
        </div>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-2xl p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "alerts", label: "Low & Stockout (≤ 5)" },
            { key: "stockout", label: "Stockout Only (0)" },
            { key: "low", label: "Low Stock (1–5)" },
            { key: "all", label: "All Products" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setFilter(tab.key as typeof filter);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                filter === tab.key
                  ? "bg-[#0B2D2A] text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search product or SKU..."
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#F58220]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Stock Status</th>
                <th className="px-4 py-3 text-right">Update Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                    <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
                    No products match this filter.
                  </td>
                </tr>
              ) : (
                paginated.map((v, idx) => {
                  const isStockout = v.stock_qty <= 0;
                  const isLow = v.stock_qty > 0 && v.stock_qty <= 5;
                  const img =
                    v.product?.images?.find((i) => i.is_primary)?.url ||
                    v.product?.images?.[0]?.url;
                  const serial = (safePage - 1) * perPage + idx + 1;

                  return (
                    <tr key={v.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3 font-semibold text-gray-500">{serial}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                            {img ? (
                              <img
                                src={img}
                                alt={v.product?.name || "Product"}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                          <span className="font-bold text-gray-900">
                            {v.product?.name || "Product"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 font-medium">{v.name}</td>
                      <td className="px-4 py-3 font-mono text-gray-500">{v.sku}</td>
                      <td className="px-4 py-3">
                        {isStockout ? (
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-red-100 text-red-700 font-bold text-[11px]">
                            Stockout! (0 left)
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                            Low Stock ({v.stock_qty} left)
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                            In Stock ({v.stock_qty})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={stockDrafts[v.id] ?? String(v.stock_qty)}
                            onChange={(e) =>
                              setStockDrafts((prev) => ({ ...prev, [v.id]: e.target.value }))
                            }
                            className="w-20 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs text-center font-semibold"
                          />
                          <button
                            type="button"
                            disabled={savingId === v.id}
                            onClick={() => handleSaveStock(v.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F58220] hover:bg-[#e07316] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingId === v.id ? "..." : "Save"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {safePage} of {totalPages} ({filtered.length} items)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
