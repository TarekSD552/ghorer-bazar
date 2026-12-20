"use client";

import { useEffect, useState, useCallback } from "react";
import { Eye, Printer, Trash2, X, CheckCircle2, Download, Truck } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";
import type { Order } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  awaiting_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const STATUS_PILL: Record<string, string> = {
  pending: "bg-[#f0f0f1] text-[#50575e]",
  awaiting_payment: "bg-[#fcf0e3] text-[#996800]",
  confirmed: "bg-[#e5f0ff] text-[#135e96]",
  processing: "bg-[#c6e1c6] text-[#5b841b]",
  shipped: "bg-[#e0f7fa] text-[#006064]",
  delivered: "bg-[#c8d7e1] text-[#2e4453]",
  cancelled: "bg-[#eba3a3] text-[#761919]",
  refunded: "bg-[#e5e5e5] text-[#777]",
};

function formatAddress(addr: unknown): string {
  if (!addr) return "—";
  if (typeof addr === "string") return addr;
  if (typeof addr === "object") {
    const a = addr as { address_line?: string; upazila?: string; district?: string; division?: string };
    return [a.address_line, a.upazila, a.district, a.division].filter(Boolean).join(", ") || "—";
  }
  return String(addr);
}

function formatDistrict(order: Order): string {
  if (order.shipping_district) return String(order.shipping_district);
  const addr = order.shipping_address as unknown;
  if (addr && typeof addr === "object") {
    const a = addr as { district?: string; division?: string };
    return a.district || a.division || "Bangladesh";
  }
  return "Bangladesh";
}

export default function AdminOrdersPage() {
  const token = useStore((s) => s.token);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [allCount, setAllCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [trashCount, setTrashCount] = useState(0);

  // Bulk selection & actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState("");
  const [applyingBulk, setApplyingBulk] = useState(false);

  // Quick Preview / Invoice modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => setNoticeMsg(""), 4000);
  };

  const loadOrders = useCallback(() => {
    if (!token) return;
    const params = new URLSearchParams();
    params.set("per_page", "10");
    params.set("page", String(page));
    if (statusFilter) params.set("status", statusFilter);
    if (globalFilter.trim()) params.set("q", globalFilter.trim());
    apiFetch<{
      data: Order[];
      last_page?: number;
      total?: number;
      all_count?: number;
      status_counts?: Record<string, number>;
      trash_count?: number;
    }>(
      `/admin/orders?${params.toString()}`,
      { token }
    )
      .then((res) => {
        setOrders(res.data);
        setLastPage(res.last_page ?? 1);
        setTotalOrders(res.total ?? res.data.length);
        if (typeof res.all_count === "number") setAllCount(res.all_count);
        if (res.status_counts) setStatusCounts(res.status_counts);
        if (typeof res.trash_count === "number") setTrashCount(res.trash_count);
        setSelectedIds([]);
      })
      .catch(() => {});
  }, [token, page, statusFilter, globalFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = useCallback(
    async (orderId: number, status: string, paymentStatus?: string, note?: string) => {
      if (!token) return;
      const res = await apiFetch<{ data: Order }>(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          status,
          ...(paymentStatus ? { payment_status: paymentStatus } : {}),
          ...(note?.trim() ? { note: note.trim() } : {}),
        }),
      });
      if (selectedOrder?.id === orderId && res?.data) {
        setSelectedOrder(res.data);
        setAdminNote("");
      }
      showNotice(`Order status updated to ${STATUS_LABEL[status] || status}.`);
      window.dispatchEvent(new Event("admin-orders-updated"));
      loadOrders();
    },
    [token, loadOrders, selectedOrder]
  );

  const handleDeleteOrder = useCallback(
    async (order: Order) => {
      if (!token) return;
      if (statusFilter === "trashed") {
        if (!confirm(`Permanently delete order #${order.order_number}? This cannot be undone.`)) return;
        await apiFetch(`/admin/orders/${order.id}/force`, { method: "DELETE", token });
      } else {
        if (!confirm(`Move order #${order.order_number} to Trash?`)) return;
        await apiFetch(`/admin/orders/${order.id}`, { method: "DELETE", token });
      }
      if (selectedOrder?.id === order.id) setSelectedOrder(null);
      window.dispatchEvent(new Event("admin-orders-updated"));
      loadOrders();
    },
    [token, loadOrders, selectedOrder, statusFilter]
  );

  const handleBookCourier = useCallback(
    async (order: Order) => {
      if (!token) return;
      try {
        const res = await apiFetch<{ message?: string }>(`/admin/orders/${order.id}/book-courier`, {
          method: "POST",
          token,
        });
        showNotice(res.message || "Booked with Steadfast Courier.");
        window.dispatchEvent(new Event("admin-orders-updated"));
        loadOrders();
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to book courier.");
      }
    },
    [token, loadOrders]
  );

  const handleRestoreOrder = useCallback(
    async (order: Order) => {
      if (!token) return;
      await apiFetch(`/admin/orders/${order.id}/restore`, { method: "POST", token });
      window.dispatchEvent(new Event("admin-orders-updated"));
      loadOrders();
    },
    [token, loadOrders]
  );

  const visibleOrders = orders.filter((o) => {
    if (paymentFilter && o.payment_method !== paymentFilter) return false;
    if (dateFilter) {
      const placed = new Date(o.placed_at).getTime();
      const now = Date.now();
      const diffDays = (now - placed) / (1000 * 60 * 60 * 24);
      if (dateFilter === "today" && diffDays > 1) return false;
      if (dateFilter === "7d" && diffDays > 7) return false;
      if (dateFilter === "30d" && diffDays > 30) return false;
    }
    return true;
  });

  const toggleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? visibleOrders.map((o) => o.id) : []);
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyBulk = async () => {
    if (!token || !bulkAction) return;
    if (selectedIds.length === 0) {
      alert("আগে বাম পাশের চেকবক্স থেকে অন্তত ১টি অর্ডার সিলেক্ট করুন।");
      return;
    }
    if (
      bulkAction === "delete" &&
      !confirm(`Delete ${selectedIds.length} selected order(s)?`)
    ) {
      return;
    }
    setApplyingBulk(true);
    try {
      await apiFetch("/admin/orders/bulk", {
        method: "POST",
        token,
        body: JSON.stringify({ order_ids: selectedIds, action: bulkAction }),
      });
      const count = selectedIds.length;
      const actionUsed = bulkAction;
      setBulkAction("");
      showNotice(
        actionUsed === "delete"
          ? `${count} order(s) moved to Trash.`
          : actionUsed === "restore"
          ? `${count} order(s) restored.`
          : actionUsed === "force_delete"
          ? `${count} order(s) permanently deleted.`
          : `${count} order status changed.`
      );
      window.dispatchEvent(new Event("admin-orders-updated"));
      loadOrders();
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ["Order #", "Customer", "Phone", "Address", "District", "Payment", "Payment Status", "Order Status", "Total (BDT)", "Date"],
      ...visibleOrders.map((o) => [
        o.order_number,
        o.customer_name,
        o.customer_phone,
        formatAddress(o.shipping_address),
        formatDistrict(o),
        o.payment_method.toUpperCase(),
        o.payment_status,
        STATUS_LABEL[o.status] || o.status,
        String(Math.round(o.total_paisa / 100)),
        new Date(o.placed_at).toLocaleDateString(),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ghorer-bazar-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allSelected = visibleOrders.length > 0 && selectedIds.length === visibleOrders.length;

  const renderBulkBar = () => (
    <div className="flex items-center gap-1.5">
      <select
        value={bulkAction}
        onChange={(e) => setBulkAction(e.target.value)}
        className="px-2.5 py-1 border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338] h-[30px]"
      >
        <option value="">Bulk actions</option>
        {statusFilter === "trashed" ? (
          <>
            <option value="restore">Restore</option>
            <option value="force_delete">Delete permanently</option>
          </>
        ) : (
          <>
            <option value="processing">Change status to processing</option>
            <option value="confirmed">Change status to confirmed</option>
            <option value="delivered">Change status to completed</option>
            <option value="cancelled">Change status to cancelled</option>
            <option value="delete">Move to Trash</option>
          </>
        )}
      </select>
      <button
        type="button"
        disabled={applyingBulk}
        onClick={handleApplyBulk}
        className={`px-3 h-[30px] rounded-[3px] border text-xs font-medium cursor-pointer transition-colors ${
          bulkAction && selectedIds.length > 0
            ? "border-[#2271b1] bg-[#2271b1] text-white"
            : "border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1]"
        }`}
      >
        {applyingBulk ? "Applying..." : "Apply"}
      </button>
    </div>
  );

  const tableHeaderCols = (
    <tr>
      <th className="px-3 py-2.5 w-9">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={(e) => toggleSelectAll(e.target.checked)}
          className="cursor-pointer rounded-[2px]"
        />
      </th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Order</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Date</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338]">Status</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Total</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338]">Payment</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338] text-right">Actions</th>
    </tr>
  );

  return (
    <div className="space-y-3 text-[#3c434a]">
      {/* Top Title Row (WooCommerce Style) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[23px] font-normal text-[#1d2327]">Orders</h1>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            <Download className="w-3 h-3" /> Export CSV
          </button>
        </div>
      </div>

      {noticeMsg && (
        <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#00a32a] px-3 py-2 text-xs text-[#1d2327] flex items-center justify-between">
          <span>{noticeMsg}</span>
          <button
            type="button"
            onClick={() => setNoticeMsg("")}
            className="text-[#646970] hover:text-[#1d2327] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sub-navigation + Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "", label: "All", count: allCount },
            { key: "pending", label: "Pending", count: statusCounts.pending ?? 0 },
            { key: "confirmed", label: "Confirmed", count: statusCounts.confirmed ?? 0 },
            { key: "processing", label: "Processing", count: statusCounts.processing ?? 0 },
            { key: "delivered", label: "Completed", count: statusCounts.delivered ?? 0 },
            { key: "cancelled", label: "Cancelled", count: statusCounts.cancelled ?? 0 },
            { key: "trashed", label: "Trash", count: trashCount },
          ].map((tab, i, arr) => (
            <span key={tab.key || "all"} className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setBulkAction("");
                  setPage(1);
                }}
                className={`cursor-pointer ${
                  statusFilter === tab.key
                    ? "font-semibold text-[#1d2327]"
                    : "text-[#2271b1] hover:text-[#135e96]"
                }`}
              >
                {tab.label}
                <span className="text-[#50575e] font-normal ml-0.5">({tab.count})</span>
              </button>
              {i < arr.length - 1 && <span className="text-[#c3c4c7]">|</span>}
            </span>
          ))}
        </div>

        {/* Right Search Box (Exact WooCommerce Style) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setGlobalFilter(searchInput);
            setPage(1);
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search order # or phone..."
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white w-48"
          />
          <button
            type="submit"
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Search orders
          </button>
        </form>
      </div>

      {/* Bulk Actions & Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {renderBulkBar()}

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338]"
          >
            <option value="">All dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338]"
          >
            <option value="">All payment methods</option>
            <option value="cod">Cash on Delivery</option>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="rocket">Rocket</option>
          </select>

          <button
            type="button"
            onClick={loadOrders}
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Filter
          </button>
        </div>

        <span className="text-xs text-[#646970]">{totalOrders} items</span>
      </div>

      {/* WooCommerce-Style Orders Table */}
      <div className="bg-white border border-[#c3c4c7] shadow-2xs overflow-x-auto">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="bg-white border-b border-[#c3c4c7] text-xs">
            {tableHeaderCols}
          </thead>
          <tbody className="divide-y divide-[#f0f0f1]">
            {visibleOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#646970]">
                  No orders found.
                </td>
              </tr>
            ) : (
              visibleOrders.map((order, idx) => (
                <tr
                  key={order.id}
                  className={idx % 2 === 0 ? "bg-[#f6f7f7]/60 hover:bg-[#f0f6fc]" : "bg-white hover:bg-[#f0f6fc]"}
                >
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleSelectOne(order.id)}
                      className="cursor-pointer rounded-[2px]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-between gap-3 max-w-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="font-semibold text-[#2271b1] hover:text-[#135e96] text-left cursor-pointer"
                      >
                        #{order.order_number} {order.customer_name}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        title="Quick View Order"
                        className="text-[#2271b1] hover:text-[#135e96] cursor-pointer shrink-0"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-[#50575e] whitespace-nowrap">
                    <div>
                      {new Date(order.placed_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                    <div className="text-[11px] text-[#646970]">
                      {new Date(order.placed_at).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-[3px] text-xs font-medium whitespace-nowrap ${
                        STATUS_PILL[order.status] || "bg-[#f0f0f1] text-[#50575e]"
                      }`}
                    >
                      {STATUS_LABEL[order.status] || order.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[#50575e] whitespace-nowrap font-medium">
                    {formatBDT(order.total_paisa)}
                  </td>
                  <td className="px-3 py-3 text-xs text-[#50575e] uppercase">
                    {order.payment_method}{" "}
                    <span className="lowercase text-[#646970]">({order.payment_status})</span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {statusFilter === "trashed" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestoreOrder(order)}
                            className="text-xs text-[#2271b1] hover:underline cursor-pointer font-medium"
                          >
                            Restore
                          </button>
                          <span className="text-[#c3c4c7]">|</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order)}
                            className="text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            Delete permanently
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="text-xs text-[#2271b1] hover:underline cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookCourier(order)}
                            className="text-emerald-700 hover:text-emerald-800 cursor-pointer"
                            title="Send to Steadfast Courier"
                          >
                            <Truck className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order)}
                            className="text-red-600 hover:text-red-700 cursor-pointer"
                            title="Move to Trash"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="bg-white border-t border-[#c3c4c7] text-xs">
            {tableHeaderCols}
          </tfoot>
        </table>
      </div>

      {/* Bottom Bulk Actions + Pagination Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {renderBulkBar()}

        {totalOrders > 0 && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#646970] mr-2">
              {totalOrders} items (10 per page)
            </span>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
            >
              &lsaquo;
            </button>
            {Array.from({ length: lastPage }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-7 h-[28px] rounded-[3px] border text-xs font-semibold cursor-pointer ${
                  pNum === page
                    ? "bg-[#2271b1] border-[#2271b1] text-white"
                    : "bg-[#f6f7f7] border-[#c3c4c7] text-[#2271b1]"
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
            >
              &rsaquo;
            </button>
          </div>
        )}
      </div>

      {/* WooCommerce-Style Quick View & Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-md max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl border border-[#c3c4c7]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-[#1d2327]">
                  Order #{selectedOrder.order_number}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-[3px] text-xs font-medium ${
                    STATUS_PILL[selectedOrder.status] || "bg-[#f0f0f1] text-[#50575e]"
                  }`}
                >
                  {STATUS_LABEL[selectedOrder.status] || selectedOrder.status}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded hover:bg-gray-100 cursor-pointer print:hidden"
              >
                <X className="w-4 h-4 text-[#50575e]" />
              </button>
            </div>

            {/* Billing & Shipping 2-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <div>
                  <h3 className="font-bold text-[#1d2327] text-sm mb-1">Billing details</h3>
                  <p className="text-[#3c434a] font-medium">{selectedOrder.customer_name}</p>
                  <p className="text-[#50575e]">{formatAddress(selectedOrder.shipping_address)}</p>
                </div>
                <div>
                  <p className="font-bold text-[#1d2327]">Phone</p>
                  <a
                    href={`tel:${selectedOrder.customer_phone}`}
                    className="text-[#2271b1] hover:underline font-medium"
                  >
                    {selectedOrder.customer_phone}
                  </a>
                </div>
                <div>
                  <p className="font-bold text-[#1d2327]">Payment via</p>
                  <p className="text-[#50575e] uppercase font-medium">
                    {selectedOrder.payment_method} ({selectedOrder.payment_status})
                  </p>
                  {(() => {
                    const p = selectedOrder.payments?.[0];
                    const txId = p?.gateway_transaction_id || p?.gateway_payload?.transaction_id;
                    const sender = p?.gateway_reference || p?.gateway_payload?.sender_number;
                    const ss = p?.gateway_payload?.screenshot_url;
                    if (!txId && !sender && !ss) return null;
                    return (
                      <div className="mt-2 p-2.5 rounded-lg bg-orange-50/70 border border-orange-200 space-y-1.5">
                        {sender && (
                          <p className="text-[#1d2327]">
                            <span className="font-semibold">Sender Number:</span> {sender}
                          </p>
                        )}
                        {txId && (
                          <p className="text-[#1d2327]">
                            <span className="font-semibold">Transaction ID:</span>{" "}
                            <span className="font-mono font-bold text-[#F58220]">{txId}</span>
                          </p>
                        )}
                        {ss && (
                          <div>
                            <p className="font-semibold text-[#1d2327] mb-1">Payment Screenshot:</p>
                            <a
                              href={ss}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block border border-gray-300 rounded overflow-hidden hover:opacity-90"
                              title="Click to view full screenshot"
                            >
                              <img
                                src={ss}
                                alt="Payment proof"
                                className="w-28 h-28 object-cover"
                              />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="font-bold text-[#1d2327] text-sm mb-1">Shipping details</h3>
                  <p className="text-[#2271b1] font-medium">{selectedOrder.customer_name}</p>
                  <p className="text-[#50575e]">{formatAddress(selectedOrder.shipping_address)}</p>
                </div>
                <div>
                  <p className="font-bold text-[#1d2327]">Shipping method</p>
                  <p className="text-[#50575e]">
                    Home Delivery ({formatDistrict(selectedOrder)})
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#1d2327]">Order Date</p>
                  <p className="text-[#50575e]">
                    {new Date(selectedOrder.placed_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Products Table */}
            <table className="w-full text-xs border-t border-b border-gray-200">
              <thead className="text-[#1d2327] border-b border-gray-200">
                <tr>
                  <th className="py-2.5 text-left font-bold">Product</th>
                  <th className="py-2.5 text-center font-bold">Quantity</th>
                  <th className="py-2.5 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {selectedOrder.items?.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-medium text-[#1d2327]">
                      {item.product_name}{" "}
                      {item.variant_name && (
                        <span className="text-[#646970]">({item.variant_name})</span>
                      )}
                    </td>
                    <td className="py-2.5 text-center">{item.quantity}</td>
                    <td className="py-2.5 text-right font-semibold">
                      {formatBDT(item.line_total_paisa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-60 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#646970]">Subtotal</span>
                  <span>{formatBDT(selectedOrder.subtotal_paisa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#646970]">Shipping</span>
                  <span>{formatBDT(selectedOrder.shipping_paisa)}</span>
                </div>
                {selectedOrder.discount_paisa > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>-{formatBDT(selectedOrder.discount_paisa)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#1d2327] border-t border-gray-200 pt-1.5">
                  <span>Grand Total</span>
                  <span>{formatBDT(selectedOrder.total_paisa)}</span>
                </div>
              </div>
            </div>

            {/* Courier / Admin Note */}
            <div className="print:hidden space-y-1.5">
              <label className="text-xs font-bold text-[#1d2327]">
                Courier / Admin Note (Optional)
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g. Steadfast Consignment #SF-12345..."
                className="w-full px-3 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
              />
            </div>

            {/* Modal Footer Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-200 print:hidden">
              <div className="flex items-center gap-2">
                {selectedOrder.status !== "confirmed" && selectedOrder.status !== "delivered" && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedOrder.id, "confirmed", undefined, adminNote)}
                    className="px-3.5 py-1.5 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#2271b1] hover:text-white text-xs font-medium cursor-pointer transition-colors"
                  >
                    Confirmed
                  </button>
                )}
                {selectedOrder.status !== "delivered" && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedOrder.id, "delivered", "paid", adminNote)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] border border-[#2271b1] bg-white text-[#2271b1] hover:bg-[#2271b1] hover:text-white text-xs font-medium cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </button>
                )}
                {selectedOrder.status !== "processing" && selectedOrder.status !== "delivered" && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(selectedOrder.id, "processing", undefined, adminNote)}
                    className="px-3.5 py-1.5 rounded-[3px] border border-[#8c8f94] text-[#2c3338] hover:bg-gray-50 text-xs font-medium cursor-pointer"
                  >
                    Processing
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[3px] bg-[#2271b1] text-white text-xs font-medium hover:bg-[#135e96] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
