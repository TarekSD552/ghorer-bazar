"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Plus,
  ShoppingBag,
  Paintbrush,
  Ticket,
  Package,
  AlertTriangle,
  ArrowRight,
  FolderTree,
  MessageSquareQuote,
  Users,
  TrendingUp,
  Wallet,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Activity,
  CreditCard,
} from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { API_BASE_URL, apiFetch, formatBDT } from "@/lib/api";

interface OverviewData {
  kpis: {
    total_revenue_paisa: number;
    total_orders: number;
    pending_orders: number;
    total_customers: number;
    total_products?: number;
    total_categories?: number;
    pending_reviews?: number;
    avg_order_value_paisa: number;
  };
  daily_revenue: { day: string; orders: number; revenue_paisa: number }[];
  orders_by_status?: { status: string; count: number }[];
  payment_breakdown?: { payment_method: string; count: number; total_paisa: number }[];
  low_stock_variants: {
    id: number;
    sku: string;
    name: string;
    stock_qty: number;
    product?: { name: string };
  }[];
  recent_orders: {
    id: number;
    order_number: string;
    customer_name: string;
    status: string;
    payment_method?: string;
    total_paisa: number;
  }[];
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#F59E0B",
  awaiting_payment: "#F97316",
  confirmed: "#3B82F6",
  processing: "#8B5CF6",
  shipped: "#06B6D4",
  delivered: "#10B981",
  cancelled: "#EF4444",
  refunded: "#6B7280",
};

const PAYMENT_COLORS = ["#F58220", "#10B981", "#E11D48", "#7C3AED", "#0EA5E9"];

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  awaiting_payment: "bg-orange-50 text-orange-700 border-orange-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  processing: "bg-purple-50 text-purple-700 border-purple-200",
  shipped: "bg-cyan-50 text-cyan-700 border-cyan-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function AdminDashboardPage() {
  const token = useStore((s) => s.token);
  const user = useStore((s) => s.user);
  const [data, setData] = useState<OverviewData | null>(null);
  const [siteName, setSiteName] = useState("Ghorer Bazar");
  const [chartRange, setChartRange] = useState<7 | 14 | 30>(7);

  useEffect(() => {
    const loadSiteName = () => {
      fetch(`${API_BASE_URL}/settings`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res?.data?.site_name) {
            setSiteName(String(res.data.site_name));
          }
        })
        .catch(() => {});
    };
    loadSiteName();
    window.addEventListener("gb:settings-updated", loadSiteName);
    return () => window.removeEventListener("gb:settings-updated", loadSiteName);
  }, []);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ data: OverviewData }>("/admin/analytics", { token })
      .then((res) => setData(res.data))
      .catch(() => {});
  }, [token]);

  if (!data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-gray-200/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-3xl bg-gray-200/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-3xl bg-gray-200/70" />
          <div className="h-72 rounded-3xl bg-gray-200/70" />
        </div>
      </div>
    );
  }

  const dailyMap = new Map(
    (data.daily_revenue ?? []).map((d) => [d.day, d])
  );
  const chartData = Array.from({ length: chartRange }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (chartRange - 1 - i));
    const key = dt.toISOString().slice(0, 10);
    const match = dailyMap.get(key);
    return {
      day: key.slice(5),
      revenue: match ? Math.round(match.revenue_paisa / 100) : 0,
      orders: match ? Number(match.orders) : 0,
    };
  });

  const statusData = (data.orders_by_status ?? []).map((s) => ({
    name: s.status.replace("_", " "),
    status: s.status,
    value: Number(s.count),
  }));

  const paymentData = (data.payment_breakdown ?? []).map((p) => ({
    method: p.payment_method.toUpperCase(),
    orders: Number(p.count),
    amount: Math.round(Number(p.total_paisa) / 100),
  }));

  const kpiCards = [
    {
      label: "Total Revenue",
      value: formatBDT(data.kpis.total_revenue_paisa),
      sub: "Active & completed sales",
      icon: TrendingUp,
      barGradient: "from-[#F58220] to-amber-400",
      iconBg: "from-[#F58220] to-orange-500",
      glow: "bg-[#F58220]/10",
      pill: "Live Revenue",
      pillColor: "text-[#F58220] bg-orange-50",
    },
    {
      label: "Total Orders",
      value: String(data.kpis.total_orders),
      sub: `${data.kpis.pending_orders} pending fulfillment`,
      icon: ShoppingBag,
      barGradient: "from-emerald-500 to-teal-400",
      iconBg: "from-emerald-500 to-teal-600",
      glow: "bg-emerald-500/10",
      pill: "Orders",
      pillColor: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Avg. Order Value",
      value: formatBDT(data.kpis.avg_order_value_paisa),
      sub: "Average checkout basket",
      icon: Wallet,
      barGradient: "from-[#0B2D2A] to-teal-600",
      iconBg: "from-[#0B2D2A] to-teal-700",
      glow: "bg-teal-600/10",
      pill: "Per Order",
      pillColor: "text-[#0B2D2A] bg-teal-50",
    },
    {
      label: "Total Customers",
      value: String(data.kpis.total_customers),
      sub: "Verified store accounts",
      icon: Users,
      barGradient: "from-indigo-500 to-purple-500",
      iconBg: "from-indigo-500 to-purple-600",
      glow: "bg-indigo-500/10",
      pill: "Active Base",
      pillColor: "text-indigo-700 bg-indigo-50",
      href: "/admin/customers",
    },
    {
      label: "Total Products",
      value: String(data.kpis.total_products ?? 0),
      sub: "Active catalog items",
      icon: Package,
      barGradient: "from-amber-500 to-[#F58220]",
      iconBg: "from-amber-500 to-orange-600",
      glow: "bg-amber-500/10",
      pill: "Catalog",
      pillColor: "text-amber-700 bg-amber-50",
      href: "/admin/products",
    },
    {
      label: "Categories",
      value: String(data.kpis.total_categories ?? 0),
      sub: "Organized store groups",
      icon: FolderTree,
      barGradient: "from-teal-600 to-[#0B2D2A]",
      iconBg: "from-teal-600 to-[#0B2D2A]",
      glow: "bg-teal-500/10",
      pill: "Taxonomy",
      pillColor: "text-[#0B2D2A] bg-teal-50",
      href: "/admin/categories",
    },
    {
      label: "Pending Reviews",
      value: String(data.kpis.pending_reviews ?? 0),
      sub: "Awaiting moderation",
      icon: MessageSquareQuote,
      barGradient: "from-sky-500 to-blue-600",
      iconBg: "from-sky-500 to-blue-600",
      glow: "bg-sky-500/10",
      pill: "Feedback",
      pillColor: "text-sky-700 bg-sky-50",
      href: "/admin/reviews",
    },
    {
      label: "Pending Orders",
      value: String(data.kpis.pending_orders),
      sub: "Need confirmation",
      icon: Clock,
      barGradient: "from-rose-500 to-red-500",
      iconBg: "from-rose-500 to-red-600",
      glow: "bg-rose-500/10",
      pill: "Action Needed",
      pillColor: "text-rose-700 bg-rose-50",
      href: "/admin/orders",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Premium Animated Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2D2A] via-[#11423E] to-[#08211E] p-6 sm:p-7 text-white shadow-lg"
      >
        <div className="absolute -right-14 -top-14 w-64 h-64 rounded-full bg-[#F58220]/20 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-16 w-56 h-56 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name?.split(" ")[0] || "Admin"}
            </h1>
            <p className="text-xs sm:text-sm text-white/75 max-w-xl">
              Track real-time revenue, orders, stock health, and customize every corner of your store.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Ultra-Premium KPI Cards (All 8 Uniform Size) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const cardInner = (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              whileHover={{ y: -4 }}
              className="relative h-full overflow-hidden bg-white rounded-2xl border border-gray-200/80 p-5 shadow-xs hover:shadow-xl transition-shadow"
            >
              {/* Top Gradient Accent Bar */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.barGradient}`} />
              {/* Ambient Corner Glow */}
              <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full ${card.glow} blur-xl pointer-events-none`} />

              <div className="relative flex items-start justify-between">
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${card.pillColor}`}>
                    {card.pill}
                  </span>
                  <p className="text-xs font-semibold text-gray-500 mt-2">{card.label}</p>
                </div>
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${card.iconBg} text-white flex items-center justify-center shadow-md`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="relative mt-3">
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                  {card.value}
                </p>
                <p className="text-[11px] text-gray-500 font-medium mt-1 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                  {card.sub}
                </p>
              </div>
            </motion.div>
          );

          return "href" in card && card.href ? (
            <Link key={card.label} href={card.href} className="block h-full">
              {cardInner}
            </Link>
          ) : (
            <div key={card.label} className="h-full">
              {cardInner}
            </div>
          );
        })}
      </div>

      {/* Charts Row 1: Order Status Donut + Payment Methods Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Order Status Donut */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="lg:col-span-5 bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs"
        >
          <h2 className="text-sm font-bold text-gray-900">Order Status Breakdown (Donut)</h2>
          <p className="text-[11px] text-gray-500 mb-3">Live distribution across fulfillment stages</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-48 w-full">
              {statusData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-400">
                  No orders yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={4}
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || "#F58220"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0B2D2A",
                        border: "none",
                        borderRadius: "10px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="space-y-2">
              {statusData.map((s) => (
                <div key={s.status} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 capitalize text-gray-700 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: STATUS_COLORS[s.status] || "#F58220" }}
                    />
                    {s.name}
                  </span>
                  <span className="font-bold text-gray-900">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Chart 2: Payment Methods Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.38 }}
          className="lg:col-span-7 bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#0B2D2A]" />
                Payment Methods Volume (Bar Chart)
              </h2>
              <p className="text-[11px] text-gray-500">Total BDT collected per payment gateway</p>
            </div>
          </div>
          <div className="h-48 w-full">
            {paymentData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                No payment data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentData} layout="vertical" barSize={22} margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="method"
                    width={64}
                    tick={{ fontSize: 11, fontWeight: 600, fill: "#334155" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0B2D2A",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="amount" radius={[0, 8, 8, 0]}>
                    {paymentData.map((entry, index) => (
                      <Cell key={entry.method} fill={PAYMENT_COLORS[index % PAYMENT_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2: 7-Day Revenue Bar Chart + 7-Day Daily Orders Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 3: 7-Day Revenue Gradient Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.44 }}
          className="lg:col-span-7 bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#F58220]" />
                Revenue Overview (Last {chartRange} Days)
              </h2>
              <p className="text-[11px] text-gray-500">Daily net revenue performance in BDT</p>
            </div>
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setChartRange(days)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    chartRange === days
                      ? "bg-[#F58220] text-white shadow-2xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F58220" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#F58220" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0B2D2A",
                    border: "none",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#F58220"
                  strokeWidth={3}
                  fill="url(#revAreaGrad)"
                  dot={{ r: 3.5, fill: "#F58220", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Chart 4: 7-Day Daily Orders Gradient Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="lg:col-span-5 bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Daily Orders (Last {chartRange} Days)
              </h2>
              <p className="text-[11px] text-gray-500">Order volume per day</p>
            </div>
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setChartRange(days)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    chartRange === days
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                barSize={chartRange === 7 ? 28 : chartRange === 14 ? 15 : 8}
              >
                <defs>
                  <linearGradient id="ordBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={1} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0B2D2A",
                    border: "none",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="orders" fill="url(#ordBarGrad)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Bottom Grid: Low Stock + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </span>
              Low Stock Alerts (&le; 5)
            </h2>
            <Link
              href="/admin/stock-alerts"
              className="text-xs font-semibold text-[#F58220] hover:underline inline-flex items-center gap-1"
            >
              See All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data.low_stock_variants.length === 0 ? (
            <div className="flex items-center gap-2.5 text-xs text-emerald-700 bg-emerald-50/70 border border-emerald-100 rounded-xl p-4">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All product variants are well stocked right now.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {data.low_stock_variants.some((v) => v.stock_qty <= 0) && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <div>
                    <span>Stockout Alert: </span>
                    <span className="font-normal">
                      {data.low_stock_variants
                        .filter((v) => v.stock_qty <= 0)
                        .map((v) => `${v.product?.name || "Product"} (${v.name})`)
                        .join(", ")}
                    </span>
                  </div>
                </div>
              )}
              {data.low_stock_variants.slice(0, 5).map((v, idx) => {
                const isStockout = v.stock_qty <= 0;
                const pct = isStockout ? 100 : Math.min(100, Math.round((v.stock_qty / 5) * 100));
                return (
                  <div key={v.id} className="space-y-1">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold text-gray-800 truncate">
                        {idx + 1}. {v.product?.name}{" "}
                        <span className="text-gray-400 font-normal">({v.name})</span>
                      </span>
                      {isStockout ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold shrink-0">
                          Stockout! (0)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold shrink-0">
                          Low Stock: {v.stock_qty} left
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isStockout ? "bg-red-600" : "bg-amber-500"}`}
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-teal-50 text-[#0B2D2A] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-[#F58220] hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100 text-xs">
            {data.recent_orders.slice(0, 5).map((o) => (
              <div key={o.id} className="py-3 flex justify-between items-center gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0B2D2A] to-teal-700 text-white font-bold flex items-center justify-center shrink-0 text-[11px] shadow-xs">
                    {o.customer_name?.charAt(0).toUpperCase() || "G"}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 truncate">{o.order_number}</p>
                    <p className="text-[11px] text-gray-500 truncate">{o.customer_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full border capitalize text-[11px] font-semibold ${
                      STATUS_BADGE[o.status] || "bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                  >
                    {o.status.replace("_", " ")}
                  </span>
                  <span className="font-extrabold text-[#F58220] text-sm">
                    {formatBDT(o.total_paisa)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
