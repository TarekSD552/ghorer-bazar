"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ListTree,
  FileText,
  ShoppingBag,
  Ticket,
  MessageSquareQuote,
  Users,
  Paintbrush,
  Truck,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  Bell,
  AlertTriangle,
  CheckCircle2,
  CheckCheck,
  ArrowRight,
  UserX,
  Mail,
  PanelBottom,
  Activity,
  Globe,
  CreditCard,
  ShieldAlert,
  Send,
} from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, API_BASE_URL, formatBDT } from "@/lib/api";

const NAV_LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders & Invoice", icon: ShoppingBag },
  { href: "/admin/incomplete-orders", label: "Incomplete Orders", icon: UserX },
  { href: "/admin/products", label: "Products & Stock", icon: Package },
  { href: "/admin/stock-alerts", label: "Stock Alerts", icon: AlertTriangle },
  { href: "/admin/menus", label: "Header Menus", icon: ListTree },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/coupons", label: "Coupons & Offers", icon: Ticket },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/customers", label: "Customers & Roles", icon: Users },
  { href: "/admin/cms", label: "Website CMS", icon: Paintbrush },
  { href: "/admin/footer", label: "Footer Settings", icon: PanelBottom },
  { href: "/admin/settings", label: "Shipping & Payment", icon: Truck },
  { href: "/admin/pixel-tracking", label: "Pixel & Tracking", icon: Activity },
  { href: "/admin/seo-feed", label: "SEO & Product Feed", icon: Globe },
  { href: "/admin/courier-sms", label: "Courier, SMS & WhatsApp", icon: Send },
  { href: "/admin/payment-gateways", label: "Payment Gateways", icon: CreditCard },
  { href: "/admin/security-export", label: "Fraud Block & Export", icon: ShieldAlert },
  { href: "/admin/order-notification", label: "Order Notification", icon: Mail },
  { href: "/admin/profile", label: "Admin Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [incompleteOrdersCount, setIncompleteOrdersCount] = useState(0);
  const [recentActiveOrders, setRecentActiveOrders] = useState<
    Array<{
      id: number;
      order_number: string;
      customer_name: string;
      status: string;
      total_paisa: number;
    }>
  >([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<
    Array<{ id: number; name: string; stock_qty: number; product?: { name: string } }>
  >([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readSignature, setReadSignature] = useState<string>("");
  const notifRef = useRef<HTMLDivElement>(null);
  const [logoUrl, setLogoUrl] = useState("/images/logo.png");
  const [siteName, setSiteName] = useState("Ghorer Bazar");
  const [adminAvatarUrl, setAdminAvatarUrl] = useState("");
  const user = useStore((s) => s.user);
  const token = useStore((s) => s.token);
  const logout = useStore((s) => s.logout);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!token) return;
    const savedRead = typeof window !== "undefined" ? localStorage.getItem("gb_admin_notif_read") || "" : "";
    setReadSignature(savedRead);

    const fetchBadge = () => {
      apiFetch<{
        data: {
          kpis?: { active_orders_count?: number; incomplete_orders_count?: number };
          recent_orders?: Array<{
            id: number;
            order_number: string;
            customer_name: string;
            status: string;
            total_paisa: number;
          }>;
          low_stock_variants?: Array<{
            id: number;
            name: string;
            stock_qty: number;
            product?: { name: string };
          }>;
        };
      }>("/admin/analytics", { token })
        .then((res) => {
          setActiveOrdersCount(res.data?.kpis?.active_orders_count ?? 0);
          setIncompleteOrdersCount(res.data?.kpis?.incomplete_orders_count ?? 0);
          const orders = (res.data?.recent_orders ?? []).filter(
            (o) => !["delivered", "cancelled", "refunded"].includes(o.status)
          );
          setRecentActiveOrders(orders);
          setLowStockAlerts(res.data?.low_stock_variants ?? []);
        })
        .catch(() => {});
    };
    fetchBadge();
    const timer = setInterval(fetchBadge, 15000);
    window.addEventListener("admin-orders-updated", fetchBadge);
    const fetchBranding = () => {
      fetch(`${API_BASE_URL}/settings`)
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res?.data?.logo_url) setLogoUrl(res.data.logo_url);
          if (res?.data?.site_name) setSiteName(res.data.site_name);
          if (res?.data?.admin_avatar_url) setAdminAvatarUrl(res.data.admin_avatar_url);
        })
        .catch(() => {});
    };
    fetchBranding();
    window.addEventListener("gb:settings-updated", fetchBranding);
    return () => {
      clearInterval(timer);
      window.removeEventListener("admin-orders-updated", fetchBadge);
      window.removeEventListener("gb:settings-updated", fetchBranding);
    };
  }, [token, pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const totalAlerts = activeOrdersCount + lowStockAlerts.length;
  const currentSignature = `${activeOrdersCount}:${recentActiveOrders.map((o) => o.id).join(",")}:${lowStockAlerts.map((v) => `${v.id}-${v.stock_qty}`).join(",")}`;
  const unreadCount = readSignature === currentSignature ? 0 : totalAlerts;

  const markAllRead = () => {
    setReadSignature(currentSignature);
    if (typeof window !== "undefined") {
      localStorage.setItem("gb_admin_notif_read", currentSignature);
    }
  };

  const currentTitle =
    pathname === "/admin/stock-alerts"
      ? "Stock Alerts"
      : NAV_LINKS.find((n) => n.href === pathname)?.label || "Admin Panel";

  const isAuthorized =
    mounted &&
    user?.roles?.some((r) => ["super-admin", "store-manager", "order-operator"].includes(r));

  if (!mounted) {
    return <div className="min-h-screen bg-gray-50 p-8 text-sm text-gray-500">Loading Admin...</div>;
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-gray-200 rounded-2xl p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-gray-900">Admin Access Required</h1>
          <p className="text-sm text-gray-500">
            Please sign in with an Admin or Store Manager account to access the dashboard.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/auth"
              className="px-5 py-2.5 rounded-lg bg-[#F58220] text-white text-sm font-semibold"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const SidebarContent = (
    <>
      <div>
        <div className="p-4 border-b border-white/10 flex items-center justify-start">
          <div className="bg-white px-2.5 py-1 rounded-md">
            <Image
              src={logoUrl}
              alt={siteName}
              width={110}
              height={38}
              className="h-7 w-auto object-contain"
            />
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#F58220] text-white shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.href === "/admin/orders" && activeOrdersCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      active ? "bg-white text-[#F58220]" : "bg-[#F58220] text-white"
                    }`}
                  >
                    {activeOrdersCount}
                  </span>
                )}
                {item.href === "/admin/incomplete-orders" && incompleteOrdersCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      active ? "bg-white text-[#F58220]" : "bg-amber-500 text-white"
                    }`}
                  >
                    {incompleteOrdersCount}
                  </span>
                )}
                {item.href === "/admin/stock-alerts" && lowStockAlerts.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      active ? "bg-white text-[#F58220]" : "bg-red-500 text-white"
                    }`}
                  >
                    {lowStockAlerts.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-white/10">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-xs font-medium text-red-300 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Logout</span>
          </button>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Public Site</span>
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#0B2D2A] text-white flex-col justify-between shrink-0 sticky top-0 h-screen overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-[#0B2D2A] text-white flex flex-col justify-between h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 text-white"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header (Desktop + Mobile) */}
        <header className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-[#0B2D2A] text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-bold text-gray-900">{currentTitle}</h2>
          </div>

          <div className="flex items-center gap-3" ref={notifRef}>
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative p-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 cursor-pointer transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  style={{ width: "370px", maxWidth: "calc(100vw - 24px)" }}
                  className="absolute right-0 mt-2.5 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-[#0B2D2A] to-[#11423E] text-white">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#F58220]" />
                      <span className="text-xs font-bold tracking-wide">
                        Notifications &amp; Alerts
                      </span>
                      {totalAlerts > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F58220] text-white text-[10px] font-bold">
                          {totalAlerts}
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-white cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                    {recentActiveOrders.length > 0 ? (
                      recentActiveOrders.map((o) => (
                        <Link
                          key={`order-${o.id}`}
                          href="/admin/orders"
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-orange-50/60 transition-colors"
                        >
                          <span className="w-9 h-9 rounded-xl bg-orange-100 text-[#F58220] flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-gray-900 truncate">
                                Order {o.order_number}
                              </p>
                              <span className="text-xs font-extrabold text-[#F58220] shrink-0">
                                {formatBDT(o.total_paisa)}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 truncate">
                              {o.customer_name} •{" "}
                              <span className="capitalize font-semibold text-purple-600">
                                {o.status.replace("_", " ")}
                              </span>
                            </p>
                          </div>
                        </Link>
                      ))
                    ) : (
                      activeOrdersCount > 0 && (
                        <Link
                          href="/admin/orders"
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-orange-50/60 transition-colors"
                        >
                          <span className="w-9 h-9 rounded-xl bg-orange-100 text-[#F58220] flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900">
                              {activeOrdersCount} Active Order(s)
                            </p>
                            <p className="text-[11px] text-gray-500">
                              Click to view and process orders
                            </p>
                          </div>
                        </Link>
                      )
                    )}

                    {lowStockAlerts.map((v) => {
                      const isStockout = v.stock_qty <= 0;
                      return (
                        <Link
                          key={`stock-${v.id}`}
                          href="/admin/products"
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-red-50/40 transition-colors"
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isStockout
                                ? "bg-red-100 text-red-600"
                                : "bg-amber-100 text-amber-600"
                            }`}
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 truncate">
                              {v.product?.name || "Product"}{" "}
                              <span className="font-normal text-gray-500">({v.name})</span>
                            </p>
                            <p
                              className={`text-[11px] font-semibold ${
                                isStockout ? "text-red-600" : "text-amber-600"
                              }`}
                            >
                              {isStockout
                                ? "Stockout! Out of stock (0 left)"
                                : `Low Stock Alert: ${v.stock_qty} left (≤ 5)`}
                            </p>
                          </div>
                        </Link>
                      );
                    })}

                    {totalAlerts === 0 && (
                      <div className="px-4 py-8 text-center space-y-1.5">
                        <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                        <p className="text-xs font-semibold text-gray-800">All caught up!</p>
                        <p className="text-[11px] text-gray-500">
                          No pending orders or low stock alerts right now.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] font-semibold">
                    <Link
                      href="/admin/orders"
                      onClick={() => setNotifOpen(false)}
                      className="text-[#0B2D2A] hover:text-[#F58220] inline-flex items-center gap-1"
                    >
                      View Orders <ArrowRight className="w-3 h-3" />
                    </Link>
                    <Link
                      href="/admin/products"
                      onClick={() => setNotifOpen(false)}
                      className="text-[#0B2D2A] hover:text-[#F58220] inline-flex items-center gap-1"
                    >
                      Manage Stock <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Photo Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                title={user?.name || "Admin Profile"}
                className="w-9 h-9 rounded-full bg-[#0B2D2A] text-white text-xs font-bold flex items-center justify-center overflow-hidden border-2 border-gray-200 hover:border-[#F58220] transition-colors shrink-0 cursor-pointer"
              >
                {adminAvatarUrl ? (
                  <img
                    src={adminAvatarUrl}
                    alt={user?.name || "Admin"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  user?.name?.charAt(0).toUpperCase() || "A"
                )}
              </button>

              {profileOpen && (
                <div
                  style={{ width: "220px" }}
                  className="absolute right-0 mt-2.5 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {user?.name || "Admin"}
                    </p>
                    <p className="text-[11px] text-gray-500 truncate">{user?.email || ""}</p>
                  </div>

                  <div className="py-1.5 text-xs">
                    <Link
                      href="/admin"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-gray-700 hover:bg-orange-50 hover:text-[#F58220] font-medium transition-colors"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      Dashboard
                    </Link>
                    <Link
                      href="/admin/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-gray-700 hover:bg-orange-50 hover:text-[#F58220] font-medium transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Admin Settings
                    </Link>
                  </div>

                  <div className="border-t border-gray-100 py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-semibold cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
