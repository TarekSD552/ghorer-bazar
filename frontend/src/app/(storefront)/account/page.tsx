"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  RotateCcw,
  Tag,
  MessageSquare,
  Heart,
  User as UserIcon,
  LogOut,
  ShoppingBag,
  Clock,
  PauseCircle,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  DollarSign,
  Plus,
  Trash2,
  Zap,
  Edit3,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";
import type { Order } from "@/lib/types";

type TabId = "dashboard" | "orders" | "reorder" | "coupons" | "reviews" | "profile";

interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  district: string;
  address: string;
}

export default function AccountPage() {
  const user = useStore((s) => s.user);
  const token = useStore((s) => s.token);
  const cartItems = useStore((s) => s.items);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const addItem = useStore((s) => s.addItem);
  const logout = useStore((s) => s.logout);

  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Reviews tab state
  const [reviewText, setReviewText] = useState("");
  const [reviewPosted, setReviewPosted] = useState(false);

  // Saved addresses state
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrDistrict, setAddrDistrict] = useState("Dhaka");
  const [addrLine, setAddrLine] = useState("");

  useEffect(() => {
    if (!token) return;
    setLoadingOrders(true);
    apiFetch<{ data: Order[] }>("/orders", { token })
      .then((res) => setOrders(res.data ?? []))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [token]);

  useEffect(() => {
    if (!user) return;
    try {
      const saved = localStorage.getItem(`gb_addresses_${user.id}`);
      if (saved) setAddresses(JSON.parse(saved));
    } catch {}
  }, [user]);

  const saveAddresses = (next: SavedAddress[]) => {
    setAddresses(next);
    if (user) {
      try {
        localStorage.setItem(`gb_addresses_${user.id}`, JSON.stringify(next));
      } catch {}
    }
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !addrLine.trim()) return;
    const next: SavedAddress[] = [
      ...addresses,
      {
        id: String(Date.now()),
        label: addrLabel,
        recipient: user.name,
        phone: user.phone || "",
        district: addrDistrict,
        address: addrLine.trim(),
      },
    ];
    saveAddresses(next);
    setAddrLine("");
    setShowAddrForm(false);
  };

  if (!user) {
    return (
      <div className="bg-[#FDF8F4] min-h-[60vh] py-16 px-4">
        <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-4">
          <UserIcon className="w-12 h-12 text-[#F58220] mx-auto" />
          <h1 className="text-xl font-bold text-gray-900">Sign In to Your Account</h1>
          <p className="text-xs sm:text-sm text-gray-500">
            View your order history, track deliveries, and manage your saved addresses.
          </p>
          <Link
            href="/auth"
            className="inline-block px-6 py-2.5 rounded-lg bg-[#F58220] hover:bg-[#0B2D2A] text-white text-sm font-semibold transition-colors"
          >
            Sign In / Register
          </Link>
        </div>
      </div>
    );
  }

  const firstName = user.name.split(" ")[0];
  const initial = (user.name[0] || "U").toUpperCase();

  const pendingCount = orders.filter((o) =>
    ["pending", "awaiting_payment", "confirmed"].includes(o.status)
  ).length;
  const processingCount = orders.filter((o) => o.status === "processing").length;
  const shippedCount = orders.filter((o) => o.status === "shipped").length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const cancelledCount = orders.filter((o) => o.status === "cancelled").length;
  const moneySpentPaisa = orders
    .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
    .reduce((acc, o) => acc + o.total_paisa, 0);
  const cartItemsCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);

  const activeOrders = orders.filter((o) =>
    ["pending", "awaiting_payment", "confirmed", "processing", "shipped"].includes(o.status)
  );

  // Deduplicated previously ordered items for Reorder tab
  const reorderItems = Array.from(
    new Map(
      orders.flatMap((o) =>
        (o.items ?? []).map((item) => [
          item.sku,
          {
            productId: item.id,
            variantId: item.id,
            slug: item.product_name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            name: `${item.product_name} (${item.variant_name})`,
            variantName: item.variant_name,
            sku: item.sku,
            pricePaisa: item.unit_price_paisa,
            compareAtPricePaisa: null,
            imageUrl: "/images/hero-mustard-oil.jpg",
            maxStock: 50,
          },
        ])
      )
    ).values()
  );

  const kpiCards = [
    { label: "Total Orders", value: String(orders.length), border: "border-t-sky-500", iconBg: "bg-sky-50 text-sky-600", icon: ShoppingBag },
    { label: "Pending Orders", value: String(pendingCount), border: "border-t-amber-500", iconBg: "bg-amber-50 text-amber-600", icon: Clock },
    { label: "On Hold", value: "0", border: "border-t-slate-400", iconBg: "bg-slate-100 text-slate-600", icon: PauseCircle },
    { label: "Processing", value: String(processingCount), border: "border-t-purple-500", iconBg: "bg-purple-50 text-purple-600", icon: Package },
    { label: "Shipped", value: String(shippedCount), border: "border-t-blue-500", iconBg: "bg-blue-50 text-blue-600", icon: Truck },
    { label: "Delivered", value: String(deliveredCount), border: "border-t-emerald-500", iconBg: "bg-emerald-50 text-emerald-600", icon: CheckCircle2 },
    { label: "Cancelled", value: String(cancelledCount), border: "border-t-red-500", iconBg: "bg-red-50 text-red-500", icon: XCircle },
    { label: "Money Spent", value: formatBDT(moneySpentPaisa), border: "border-t-[#F58220]", iconBg: "bg-orange-50 text-[#F58220]", icon: DollarSign },
    { label: "Cart Items", value: String(cartItemsCount), border: "border-t-teal-500", iconBg: "bg-teal-50 text-teal-600", icon: ShoppingCart },
  ];

  return (
    <div className="bg-[#FDF8F4] min-h-[75vh] py-6">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left White Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-gray-200/80 rounded-2xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
              <div className="w-10 h-10 rounded-full bg-[#0B2D2A] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.phone || user.email}</p>
              </div>
            </div>

            <div>
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                MY ACCOUNT
              </p>
              <nav className="space-y-1 text-xs sm:text-sm">
                {[
                  { id: "dashboard" as TabId, label: "Dashboard", icon: LayoutDashboard },
                  { id: "orders" as TabId, label: "Orders", icon: ShoppingCart },
                  { id: "reorder" as TabId, label: "Reorder", icon: RotateCcw },
                  { id: "coupons" as TabId, label: "Coupons", icon: Tag },
                  { id: "reviews" as TabId, label: "Reviews", icon: MessageSquare },
                  { id: "profile" as TabId, label: "Profile", icon: UserIcon },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-50 border border-[#0B2D2A]/40 text-[#0B2D2A] font-semibold"
                          : "text-gray-700 hover:bg-gray-50 border border-transparent"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}

                <Link
                  href="/wishlist"
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Heart className="w-4 h-4" />
                  <span>Wishlist ({wishlistIds.length})</span>
                </Link>
              </nav>
            </div>

            <div className="pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </aside>

          {/* Right Main Content */}
          <div className="lg:col-span-9 space-y-5">
            {activeTab === "dashboard" && (
              <>
                <div className="bg-emerald-50/75 border border-emerald-100 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      MY ACCOUNT
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mt-0.5">
                      Hi {firstName} 👋
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-600 mt-1">
                      Welcome to your dashboard. Here is everything about your orders at a glance.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="px-4 py-2.5 rounded-lg bg-[#0B2D2A] hover:bg-[#13443f] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    My Orders
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.label}
                        className={`bg-white border border-gray-200/80 border-t-2 ${card.border} rounded-xl p-4 flex items-center justify-between gap-3 shadow-2xs`}
                      >
                        <div className={`w-10 h-10 rounded-lg ${card.iconBg} flex items-center justify-center shrink-0`}>
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="text-right min-w-0">
                          <p className="text-lg sm:text-xl font-extrabold text-gray-900 truncate">{card.value}</p>
                          <p className="text-[11px] text-gray-500 truncate">{card.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-base text-gray-900">Recent Orders</h2>
                      <p className="text-xs text-gray-500">
                        Pending, on hold, processing and shipped orders
                      </p>
                    </div>
                    <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center">
                      {activeOrders.length}
                    </span>
                  </div>

                  {loadingOrders ? (
                    <p className="text-xs text-gray-500 py-6 text-center">Loading orders...</p>
                  ) : activeOrders.length === 0 ? (
                    <div className="border border-gray-100 rounded-xl py-10 px-4 text-center space-y-2 bg-gray-50/40">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
                        <Package className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-semibold text-gray-800">No active orders</p>
                      <p className="text-xs text-gray-500">
                        Orders that are pending, on hold, processing and shipped will show up here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeOrders.map((o) => (
                        <div
                          key={o.id}
                          className="border border-gray-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-bold text-sm text-[#F58220]">{o.order_number}</p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {o.items?.length ?? 0} item(s) • {o.payment_method.toUpperCase()}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#F58220] text-[11px] font-bold uppercase">
                              {o.status}
                            </span>
                            <span className="font-bold text-sm text-gray-900">
                              {formatBDT(o.total_paisa, true)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Orders Tab (matching screenshot: সব অর্ডার (Order History) + Track & Reorder pills) */}
            {activeTab === "orders" && (
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base text-gray-900">সব অর্ডার (Order History)</h2>
                  <Link
                    href="/track-order"
                    className="px-3.5 py-1.5 rounded-full border border-gray-300 text-xs font-semibold text-gray-700 hover:border-[#F58220] hover:text-[#F58220]"
                  >
                    Track by ID
                  </Link>
                </div>

                {orders.length === 0 ? (
                  <p className="text-sm text-gray-500 py-10 text-center">No orders found yet.</p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((o) => (
                      <div
                        key={o.id}
                        className="border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-gray-900">
                            {o.order_number} &mdash; {formatBDT(o.total_paisa)}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {o.placed_at ? new Date(o.placed_at).toLocaleDateString() : ""} •{" "}
                            <span className="capitalize">{o.status}</span> •{" "}
                            {o.payment_method === "cod" ? "ক্যাশ অন ডেলিভারি" : o.payment_method.toUpperCase()}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href="/track-order"
                            className="px-4 py-1.5 rounded-full border border-gray-300 text-xs font-semibold text-gray-700 hover:border-[#0B2D2A] hover:text-[#0B2D2A]"
                          >
                            Track
                          </Link>
                          <button
                            type="button"
                            onClick={() => setActiveTab("reorder")}
                            className="px-4 py-1.5 rounded-full border border-gray-300 text-xs font-semibold text-gray-700 hover:border-[#F58220] hover:text-[#F58220] cursor-pointer"
                          >
                            Reorder
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Reorder Tab */}
            {activeTab === "reorder" && (
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                <h2 className="font-bold text-base text-gray-900">Reorder</h2>
                {reorderItems.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-gray-500">
                      Your previously ordered products will appear here for quick reorder.
                    </p>
                    <Link
                      href="/search"
                      className="inline-block px-5 py-2 rounded-lg bg-[#F58220] text-white text-xs font-semibold"
                    >
                      Browse Products
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {reorderItems.map((item) => (
                      <div
                        key={item.sku}
                        className="border border-gray-200 rounded-xl p-3 flex flex-col justify-between gap-3"
                      >
                        <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-50">
                          <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-900 line-clamp-2">{item.name}</p>
                          <p className="text-sm font-bold text-gray-900 mt-1">
                            {formatBDT(item.pricePaisa)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            addItem(item, 1, {
                              x: rect.left + rect.width / 2,
                              y: rect.top + rect.height / 2,
                            });
                          }}
                          className="w-full py-2 rounded-md bg-[#0B2D2A] hover:bg-[#F58220] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Add to Cart
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Coupons Tab */}
            {activeTab === "coupons" && (
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                <h2 className="font-bold text-base text-gray-900">Coupons</h2>
                <div className="border border-gray-100 rounded-xl py-8 px-4 text-center space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-orange-50 text-[#F58220] flex items-center justify-center mx-auto">
                    <Tag className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-gray-900">Active Promo: GHORER10</p>
                  <p className="text-xs text-gray-500">
                    Use code <strong>GHORER10</strong> at checkout for 10% off orders above ৳500.
                  </p>
                </div>
              </div>
            )}

            {/* Reviews Tab (matching screenshot: আপনার রিভিউ + রিভিউ পোস্ট করুন) */}
            {activeTab === "reviews" && (
              <div className="bg-white border border-gray-200/80 rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="font-bold text-base text-gray-900">
                  আপনার রিভিউ (Customer Reviews)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reviewText.trim()) return;
                    setReviewPosted(true);
                    setReviewText("");
                  }}
                  className="space-y-3 max-w-xl"
                >
                  <label className="block text-xs text-gray-600">
                    পণ্যের মান সম্পর্কে আপনার মতামত লিখুন
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewText}
                    onChange={(e) => {
                      setReviewText(e.target.value);
                      setReviewPosted(false);
                    }}
                    placeholder="যেমন: মধু ও ঘিয়ের মান অসাধারণ..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#F58220]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#F58220] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    রিভিউ পোস্ট করুন
                  </button>
                  {reviewPosted && (
                    <p className="text-xs text-emerald-600 font-semibold">
                      ধন্যবাদ! আপনার রিভিউটি সফলভাবে জমা হয়েছে।
                    </p>
                  )}
                </form>
              </div>
            )}

            {/* Profile Tab (2-column: Profile Card + Saved Addresses Card) */}
            {activeTab === "profile" && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Left Profile Summary */}
                <div className="md:col-span-5 bg-white border border-gray-200/80 rounded-2xl overflow-hidden">
                  <div className="bg-emerald-50/70 p-5 text-center space-y-2 border-b border-gray-100">
                    <div className="w-14 h-14 rounded-full bg-[#0B2D2A] text-white font-bold text-xl flex items-center justify-center mx-auto">
                      {initial}
                    </div>
                    <p className="font-bold text-base text-gray-900">{user.name}</p>
                    <div className="flex items-center justify-center gap-2 text-xs text-gray-600">
                      <span>{user.phone || user.email}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        ✓ Verified
                      </span>
                    </div>
                    <button
                      type="button"
                      className="mt-2 w-full py-2 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit profile
                    </button>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                      <UserIcon className="w-4 h-4 text-[#0B2D2A]" />
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">FULL NAME</p>
                        <p className="font-semibold text-gray-900">{user.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                      <Phone className="w-4 h-4 text-pink-600" />
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">PHONE NUMBER</p>
                        <p className="font-semibold text-gray-900">{user.phone || "Not added"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                      <Mail className="w-4 h-4 text-sky-600" />
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">EMAIL</p>
                        <p className="font-semibold text-gray-900">{user.email}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Saved Addresses */}
                <div className="md:col-span-7 bg-white border border-gray-200/80 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-gray-500">
                      Your default address is used first when you order.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddrForm((v) => !v)}
                      className="px-3.5 py-2 rounded-lg bg-[#0B2D2A] hover:bg-[#F58220] text-white text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add address
                    </button>
                  </div>

                  {showAddrForm && (
                    <form
                      onSubmit={handleAddAddress}
                      className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          required
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Label (Home / Office)"
                          className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs"
                        />
                        <input
                          required
                          value={addrDistrict}
                          onChange={(e) => setAddrDistrict(e.target.value)}
                          placeholder="District (e.g. Dhaka)"
                          className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs"
                        />
                      </div>
                      <input
                        required
                        value={addrLine}
                        onChange={(e) => setAddrLine(e.target.value)}
                        placeholder="Full Address (House, Road, Area)"
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold cursor-pointer"
                      >
                        Save Address
                      </button>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="border border-dashed border-gray-200 rounded-xl py-10 px-4 text-center space-y-2">
                      <MapPin className="w-6 h-6 text-pink-500 mx-auto" />
                      <p className="text-sm font-bold text-gray-900">No saved address yet</p>
                      <p className="text-xs text-gray-500">
                        Add your delivery address so ordering is quicker next time.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddrForm(true)}
                        className="mt-2 px-4 py-2 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold cursor-pointer"
                      >
                        + Add address
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {addresses.map((a) => (
                        <div
                          key={a.id}
                          className="border border-gray-200 rounded-xl p-4 flex justify-between gap-2"
                        >
                          <div className="text-xs space-y-1">
                            <span className="px-2 py-0.5 rounded bg-orange-50 text-[#F58220] font-bold">
                              {a.label}
                            </span>
                            <p className="font-semibold text-gray-900 pt-1">{a.recipient}</p>
                            <p className="text-gray-600">
                              {a.address}, {a.district}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => saveAddresses(addresses.filter((x) => x.id !== a.id))}
                            className="text-gray-400 hover:text-red-500 self-start cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
