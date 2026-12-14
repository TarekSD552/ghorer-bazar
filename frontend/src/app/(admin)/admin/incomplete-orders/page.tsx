"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Phone, Search, Trash2, UserX } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";

interface AbandonedRecord {
  id: number;
  session_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  district: string | null;
  address_line: string | null;
  payment_method: string | null;
  cart_items: { name: string; variant?: string; qty: number; price_paisa: number }[] | null;
  subtotal_paisa: number;
  status: string;
  notes: string | null;
  updated_at: string;
}

export default function AdminIncompleteOrdersPage() {
  const token = useStore((s) => s.token);
  const [records, setRecords] = useState<AbandonedRecord[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadRecords = useCallback(() => {
    if (!token) return;
    const params = new URLSearchParams({
      page: String(page),
      per_page: "10",
      ...(search.trim() ? { q: search.trim() } : {}),
    });
    apiFetch<{ data: AbandonedRecord[]; last_page: number; total: number }>(
      `/admin/abandoned-checkouts?${params.toString()}`,
      { token }
    )
      .then((res) => {
        setRecords(res.data ?? []);
        setLastPage(res.last_page ?? 1);
        setTotal(res.total ?? 0);
      })
      .catch(() => {});
  }, [token, page, search]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleMarkContacted = async (id: number, currentStatus: string) => {
    if (!token) return;
    const nextStatus = currentStatus === "contacted" ? "abandoned" : "contacted";
    await apiFetch(`/admin/abandoned-checkouts/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: nextStatus }),
    });
    loadRecords();
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    await apiFetch(`/admin/abandoned-checkouts/${id}`, {
      method: "DELETE",
      token,
    });
    window.dispatchEvent(new Event("admin-orders-updated"));
    loadRecords();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <UserX className="w-5 h-5 text-[#F58220]" />
            Incomplete Orders (Abandoned Checkouts)
          </h1>
          <p className="text-xs text-gray-500">
            Customers who entered their phone/name on checkout but left before placing the order.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadRecords();
          }}
          className="relative w-full sm:w-72"
        >
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search phone, name, address..."
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs bg-white focus:outline-none focus:border-[#F58220]"
          />
        </form>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">Customer &amp; Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Cart Items</th>
                <th className="px-4 py-3">Subtotal</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-500">
                    No incomplete checkouts found.
                  </td>
                </tr>
              ) : (
                records.map((rec, idx) => {
                  const serial = (page - 1) * 10 + idx + 1;
                  const dt = new Date(rec.updated_at);
                  return (
                    <tr key={rec.id} className="hover:bg-gray-50/70 align-top">
                      <td className="px-4 py-3 font-semibold text-gray-500">{serial}</td>
                      <td className="px-4 py-3 space-y-1">
                        <p className="font-bold text-gray-900">
                          {rec.customer_name || "Unnamed Customer"}
                        </p>
                        {rec.customer_phone && (
                          <a
                            href={`tel:${rec.customer_phone}`}
                            className="inline-flex items-center gap-1 text-[#F58220] font-semibold hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {rec.customer_phone}
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-[200px]">
                        {[rec.address_line, rec.district].filter(Boolean).join(", ") || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-700 space-y-0.5 max-w-[240px]">
                        {(rec.cart_items ?? []).map((item, i) => (
                          <p key={i} className="truncate">
                            • {item.name} {item.variant ? `(${item.variant})` : ""} × {item.qty}
                          </p>
                        ))}
                      </td>
                      <td className="px-4 py-3 font-bold text-gray-900">
                        {formatBDT(rec.subtotal_paisa || 0)}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {dt.toLocaleDateString()}{" "}
                        <span className="block text-[10px]">
                          {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {rec.status === "contacted" ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[11px]">
                            Contacted
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                            Incomplete
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMarkContacted(rec.id, rec.status)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:border-[#F58220] text-[11px] font-semibold text-gray-700 cursor-pointer"
                            title="Toggle Contacted status"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {rec.status === "contacted" ? "Reset" : "Contacted"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(rec.id)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {lastPage > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {page} of {lastPage} ({total} items)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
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
