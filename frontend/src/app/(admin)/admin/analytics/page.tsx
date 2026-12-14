"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";

interface AnalyticsData {
  kpis: {
    total_revenue_paisa: number;
    total_orders: number;
    pending_orders: number;
    total_customers: number;
    avg_order_value_paisa: number;
  };
  daily_revenue: { day: string; orders: number; revenue_paisa: number }[];
}

export default function AdminAnalyticsPage() {
  const token = useStore((s) => s.token);
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ data: AnalyticsData }>("/admin/analytics", { token })
      .then((res) => setData(res.data))
      .catch(() => {});
  }, [token]);

  if (!data) {
    return <div className="text-sm text-gray-500">Loading analytics...</div>;
  }

  const chartData = data.daily_revenue.map((d) => ({
    day: d.day,
    revenue: Math.round(d.revenue_paisa / 100),
    orders: d.orders,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sales Analytics</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          14-day revenue trend and order performance metrics
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: formatBDT(data.kpis.total_revenue_paisa) },
          { label: "Total Orders", value: String(data.kpis.total_orders) },
          { label: "Pending Orders", value: String(data.kpis.pending_orders) },
          { label: "Avg. Order Value", value: formatBDT(data.kpis.avg_order_value_paisa) },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
            <p className="text-xs font-medium text-gray-500">{kpi.label}</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs">
        <h2 className="text-sm font-bold text-gray-900 mb-4">14-Day Revenue Trend (BDT)</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#F58220"
                fill="#F58220"
                fillOpacity={0.18}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
