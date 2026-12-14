"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  AlertCircle,
  Printer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { API_BASE_URL, apiFetch, formatBDT } from "@/lib/api";
import { PaymentLogo } from "@/components/storefront/PaymentLogos";
import type { Order, ShippingZone } from "@/lib/types";

const BD_DISTRICTS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Cumilla",
  "Gazipur",
  "Narayanganj",
  "Bogura",
  "Jessore",
];

const checkoutSchema = z.object({
  customer_name: z.string().min(2, "Full name is required"),
  customer_phone: z.string().min(10, "Valid Bangladesh phone number required"),
  district: z.string().min(2, "District is required"),
  address_line: z.string().min(5, "Full delivery address is required"),
  shipping_zone_id: z.number().int().positive(),
  payment_method: z.enum(["cod", "bkash", "nagad", "rocket"]),
  notes: z.string().max(90).optional(),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

const MERCHANT_NUMBERS: Record<string, { label: string; number: string }> = {
  bkash: { label: "bKash Personal / Merchant", number: "01700000000" },
  nagad: { label: "Nagad Personal / Merchant", number: "01700000000" },
  rocket: { label: "Rocket Personal / Merchant", number: "01700000000" },
};

function useTypewriterPlaceholder(text: string, isEmpty: boolean) {
  const [idx, setIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isEmpty) return;
    const delay = deleting ? 45 : idx === text.length ? 1200 : 80;
    const timer = setTimeout(() => {
      if (!deleting) {
        if (idx < text.length) setIdx((c) => c + 1);
        else setDeleting(true);
      } else {
        if (idx > 0) setIdx((c) => c - 1);
        else setDeleting(false);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [idx, deleting, text, isEmpty]);

  return isEmpty ? `${text.slice(0, idx)}|` : text;
}

export default function CheckoutPage() {
  const items = useStore((s) => s.items);
  const updateQty = useStore((s) => s.updateQty);
  const removeItem = useStore((s) => s.removeItem);
  const clearCart = useStore((s) => s.clearCart);
  const token = useStore((s) => s.token);
  const user = useStore((s) => s.user);

  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<Record<string, boolean>>({
    cod: true,
    bkash: true,
    nagad: true,
    rocket: true,
  });
  const [paymentNumbers, setPaymentNumbers] = useState<Record<string, string>>({
    bkash: "01700000000",
    nagad: "01700000000",
    rocket: "01700000000",
  });
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [discountPaisa, setDiscountPaisa] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [copiedGateway, setCopiedGateway] = useState<string | null>(null);
  const [copiedOrderNo, setCopiedOrderNo] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [paymentTransactionId, setPaymentTransactionId] = useState("");
  const [paymentSenderNumber, setPaymentSenderNumber] = useState("");
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const subtotalPaisa = items.reduce((acc, i) => acc + i.pricePaisa * i.quantity, 0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer_name: user?.name || "",
      customer_phone: user?.phone || "",
      district: "Dhaka",
      address_line: "",
      shipping_zone_id: 1,
      payment_method: "cod",
      notes: "",
    },
  });

  useEffect(() => {
    apiFetch<{ data: ShippingZone[] }>("/shipping-zones")
      .then((res) => {
        const bdZones = res.data.filter((z) => z.region_code !== "international");
        setZones(bdZones);
        if (bdZones[0]) setValue("shipping_zone_id", bdZones[0].id);
      })
      .catch(() => {});

    apiFetch<{
      data: {
        payment_methods?: Record<string, boolean>;
        payment_numbers?: Record<string, string>;
      };
    }>("/settings")
      .then((res) => {
        if (res.data?.payment_methods) {
          setPaymentMethods(res.data.payment_methods);
          const enabledOrder = (["cod", "bkash", "nagad", "rocket"] as const).filter(
            (m) => res.data.payment_methods?.[m] !== false
          );
          if (enabledOrder.length > 0 && res.data.payment_methods[watch("payment_method")] === false) {
            setValue("payment_method", enabledOrder[0]);
          }
        }
        if (res.data?.payment_numbers) {
          setPaymentNumbers(res.data.payment_numbers);
        }
      })
      .catch(() => {});
  }, [setValue, watch]);

  const watchedName = watch("customer_name");
  const watchedPhone = watch("customer_phone");
  const watchedDistrict = watch("district");
  const watchedAddress = watch("address_line");
  const watchedPayment = watch("payment_method");

  useEffect(() => {
    if (placedOrder || items.length === 0) return;
    const phoneVal = (watchedPhone || "").trim();
    const nameVal = (watchedName || "").trim();
    if (phoneVal.length < 4 && nameVal.length < 2) return;

    let sid = sessionStorage.getItem("gb_checkout_sid");
    if (!sid) {
      sid = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem("gb_checkout_sid", sid);
    }

    const payload = {
      session_id: sid,
      customer_name: nameVal || null,
      customer_phone: phoneVal || null,
      district: watchedDistrict || null,
      address_line: (watchedAddress || "").trim() || null,
      payment_method: watchedPayment || "cod",
      cart_items: items.map((i) => ({
        name: i.name,
        variant: i.variantName,
        qty: i.quantity,
        price_paisa: i.pricePaisa,
      })),
      subtotal_paisa: subtotalPaisa,
    };

    const timer = setTimeout(() => {
      fetch(`${API_BASE_URL}/checkout/abandon`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }, 900);

    return () => clearTimeout(timer);
  }, [
    watchedName,
    watchedPhone,
    watchedDistrict,
    watchedAddress,
    watchedPayment,
    items,
    subtotalPaisa,
    placedOrder,
  ]);

  const selectedZoneId = watch("shipping_zone_id");
  const selectedPaymentMethod = watch("payment_method");
  const notesValue = watch("notes") || "";
  const nameVal = watch("customer_name") || "";
  const phoneVal = watch("customer_phone") || "";
  const addressVal = watch("address_line") || "";

  const namePlaceholder = useTypewriterPlaceholder("Your Full Name *", nameVal.length === 0);
  const phonePlaceholder = useTypewriterPlaceholder("017********", phoneVal.length === 0);
  const addressPlaceholder = useTypewriterPlaceholder(
    "ex: House no. / building / street / area *",
    addressVal.length === 0
  );

  const selectedZone = zones.find((z) => z.id === Number(selectedZoneId));
  const shippingPaisa = selectedZone
    ? selectedZone.free_shipping_threshold_paisa &&
      subtotalPaisa - discountPaisa >= selectedZone.free_shipping_threshold_paisa
      ? 0
      : selectedZone.base_rate_paisa
    : 6000;
  const totalPaisa = Math.max(0, subtotalPaisa - discountPaisa + shippingPaisa);

  const handleCopyNumber = async (gateway: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedGateway(gateway);
      setTimeout(() => setCopiedGateway(null), 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponCode.trim()) return;
    try {
      const res = await apiFetch<{ data: { code: string; discount_paisa: number } }>(
        "/coupons/validate",
        {
          method: "POST",
          body: JSON.stringify({ code: couponCode, subtotal_paisa: subtotalPaisa }),
        }
      );
      setDiscountPaisa(res.data.discount_paisa);
      setAppliedCoupon(res.data.code);
      setCouponMsg(`Applied ${res.data.code} (-${formatBDT(res.data.discount_paisa, true)})`);
    } catch (err) {
      setDiscountPaisa(0);
      setAppliedCoupon(null);
      setCouponMsg(err instanceof Error ? err.message : "Invalid coupon");
    }
  };

  const onSubmit = async (data: CheckoutForm) => {
    setSubmitError(null);
    if (!agreedTerms) {
      setSubmitError("Please agree to the Terms and Conditions.");
      return;
    }
    if (data.payment_method !== "cod") {
      if (!paymentSenderNumber.trim()) {
        setSubmitError(`Please enter your ${data.payment_method.toUpperCase()} number.`);
        return;
      }
      if (!paymentTransactionId.trim()) {
        setSubmitError("Please enter the Transaction ID (TrxID).");
        return;
      }
      if (!paymentScreenshotUrl) {
        setSubmitError("Please upload your Payment Screenshot (SS).");
        return;
      }
    }
    try {
      const res = await apiFetch<{
        data: {
          order: Order;
          payment: { requires_redirect: boolean; redirect_url?: string | null };
        };
      }>("/checkout/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          customer_name: data.customer_name,
          customer_phone: data.customer_phone,
          customer_email: null,
          payment_method: data.payment_method,
          payment_transaction_id: data.payment_method !== "cod" ? paymentTransactionId.trim() || null : null,
          payment_sender_number: data.payment_method !== "cod" ? paymentSenderNumber.trim() || null : null,
          payment_screenshot_url: data.payment_method !== "cod" ? paymentScreenshotUrl || null : null,
          shipping_zone_id: Number(data.shipping_zone_id),
          shipping_address: {
            division: data.district,
            district: data.district,
            upazila: "",
            address_line: data.address_line,
          },
          coupon_code: appliedCoupon,
          notes: data.notes,
          abandoned_session_id:
            typeof window !== "undefined" ? sessionStorage.getItem("gb_checkout_sid") : null,
          items: items.map((i) => ({
            product_variant_id: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      if (typeof window !== "undefined") {
        sessionStorage.removeItem("gb_checkout_sid");
      }
      clearCart();
      if (res.data.payment.requires_redirect && res.data.payment.redirect_url) {
        window.location.href = res.data.payment.redirect_url;
        return;
      }
      setPlacedOrder(res.data.order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Order placement failed.");
    }
  };

  if (placedOrder) {
    return (
      <div className="bg-[#FDF8F4] min-h-[75vh] py-10 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-md">
          {/* Premium Dark Teal Celebration Header */}
          <div className="bg-[#0B2D2A] text-white px-6 py-7 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>
            <h1 className="text-2xl font-bold">Order Confirmed!</h1>
            <p className="text-xs sm:text-sm text-white/80 mt-1">
              Thank you, <span className="font-semibold text-white">{placedOrder.customer_name}</span>. Your order has been placed successfully.
            </p>

            {/* Copyable Order ID Pill */}
            <div className="mt-4 inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5">
              <span className="text-xs text-white/75">Order ID:</span>
              <span className="text-sm font-extrabold text-[#F58220] tracking-wider">
                #{String(placedOrder.order_number).replace(/^#/, "")}
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(placedOrder.order_number);
                    setCopiedOrderNo(true);
                    setTimeout(() => setCopiedOrderNo(false), 2000);
                  } catch {}
                }}
                className="text-xs text-white/90 hover:text-[#F58220] flex items-center gap-1 cursor-pointer"
              >
                {copiedOrderNo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* 4-Step Progress Bar */}
            <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-semibold">
              {[
                { label: "Order Placed", done: true },
                { label: "Confirmed", done: placedOrder.status === "confirmed" },
                { label: "Packaging", done: false },
                { label: "On Delivery", done: false },
              ].map((step, i) => (
                <div key={step.label} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      step.done
                        ? "bg-[#F58220] text-white"
                        : "bg-gray-100 text-gray-400 border border-gray-200"
                    }`}
                  >
                    {step.done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                  </div>
                  <span className={step.done ? "text-gray-900" : "text-gray-400"}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Customer & Delivery Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FDF8F4] rounded-xl p-4 border border-orange-100 text-xs">
              <div>
                <p className="text-gray-400 uppercase font-semibold text-[10px]">Customer</p>
                <p className="font-bold text-gray-900 mt-0.5">{placedOrder.customer_name}</p>
                <p className="text-gray-600">{placedOrder.customer_phone}</p>
              </div>
              <div>
                <p className="text-gray-400 uppercase font-semibold text-[10px]">Delivery Address</p>
                <p className="font-medium text-gray-800 mt-0.5">
                  {placedOrder.shipping_address?.address_line}
                  {placedOrder.shipping_address?.district ? `, ${placedOrder.shipping_address.district}` : ""}
                </p>
                <p className="text-gray-500 uppercase mt-0.5">
                  Payment: <strong className="text-gray-900">{placedOrder.payment_method}</strong> ({placedOrder.payment_status})
                </p>
              </div>
            </div>

            {/* Itemized Receipt */}
            <div className="border border-dashed border-gray-300 rounded-xl p-4 sm:p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Order Receipt ({placedOrder.items?.length ?? 0} Items)
              </h2>
              <div className="divide-y divide-gray-100 text-xs sm:text-sm">
                {placedOrder.items?.map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.product_name} ({item.variant_name})
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatBDT(item.unit_price_paisa, true)} &times; {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-gray-900 shrink-0">
                      {formatBDT(item.line_total_paisa, true)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-dashed border-gray-300 space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatBDT(placedOrder.subtotal_paisa, true)}</span>
                </div>
                {placedOrder.discount_paisa > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount ({placedOrder.coupon_code})</span>
                    <span>-{formatBDT(placedOrder.discount_paisa, true)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Cost</span>
                  <span>{formatBDT(placedOrder.shipping_paisa, true)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                  <span>Total Payable</span>
                  <span className="text-[#F58220]">{formatBDT(placedOrder.total_paisa, true)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:border-[#F58220] hover:text-[#F58220] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <Link
                href="/track-order"
                className="px-5 py-2.5 rounded-lg bg-[#0B2D2A] hover:bg-[#13443f] text-white text-xs font-semibold transition-colors"
              >
                Track Order
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-lg bg-[#F58220] hover:bg-[#df6f10] text-white text-xs font-semibold transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#FDF8F4] min-h-[60vh] py-16 px-4 text-center">
        <h1 className="text-xl font-bold text-gray-900">Your cart is empty</h1>
        <Link
          href="/"
          className="mt-4 inline-block px-6 py-2.5 rounded-lg bg-[#F58220] text-white text-sm font-semibold"
        >
          Shop Pure Products
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FDF8F4] min-h-screen py-6">
      <div className="max-w-[1320px] mx-auto px-4 space-y-5">
        {/* Centered Title & Breadcrumb */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
          <nav className="text-xs text-gray-500 mt-1">
            <Link href="/" className="hover:text-[#F58220]">Home</Link>{" "}
            <span className="mx-1">&gt;</span>{" "}
            <span className="text-[#F58220] font-medium">Checkout</span>
          </nav>
        </div>

        {/* Account Login/Register Prompt */}
        {!user && (
          <div className="bg-white border border-gray-200/80 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-gray-700">
              Have any account? please login or register
            </p>
            <div className="flex items-center gap-2">
              <Link
                href="/auth"
                className="px-4 py-1.5 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:border-[#F58220] hover:text-[#F58220]"
              >
                Login
              </Link>
              <Link
                href="/auth"
                className="px-4 py-1.5 rounded-md bg-[#F58220] hover:bg-[#df6f10] text-white text-xs font-semibold"
              >
                Register
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Order Review + Shipping Address */}
          <div className="lg:col-span-7 space-y-5">
            {/* Order review Card */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-1 h-4 bg-[#F58220] rounded-full" />
                <h2 className="font-bold text-sm sm:text-base text-gray-900">Order review</h2>
              </div>

              <div className="divide-y divide-gray-100">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3.5"
                  >
                    <div className="relative w-14 h-14 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 shrink-0">
                      <Image
                        src={item.imageUrl || "/images/hero-mustard-oil.jpg"}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 line-clamp-1">
                        {item.name} ({item.variantName})
                      </p>
                      <div className="mt-2 flex items-center gap-3 flex-wrap">
                        <span className="text-xs text-gray-500">Qty:</span>
                        <div className="inline-flex items-center rounded-full bg-gray-100 px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.variantId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[#F58220] hover:bg-white cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-bold text-gray-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.variantId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[#F58220] hover:bg-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                          {formatBDT(item.pricePaisa * item.quantity, true)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label="Remove item"
                      className="w-7 h-7 rounded bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Address Card (Simple fields: Name, Phone, Address, District) */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 bg-[#F58220] rounded-full" />
                <h2 className="font-bold text-sm sm:text-base text-gray-900">Shipping Address</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <input
                    {...register("customer_name")}
                    placeholder={namePlaceholder}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#F58220]"
                  />
                  {errors.customer_name && (
                    <p className="text-xs text-red-500 mt-1">{errors.customer_name.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:border-[#F58220]">
                    <span className="px-3 py-2.5 bg-gray-50 border-r border-gray-200 text-xs font-semibold text-gray-600">
                      88
                    </span>
                    <input
                      {...register("customer_phone")}
                      placeholder={phonePlaceholder}
                      className="w-full px-3 py-2.5 text-sm focus:outline-none"
                    />
                  </div>
                  {errors.customer_phone && (
                    <p className="text-xs text-red-500 mt-1">{errors.customer_phone.message}</p>
                  )}
                </div>
              </div>

              <div>
                <input
                  {...register("address_line")}
                  placeholder={addressPlaceholder}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#F58220]"
                />
                {errors.address_line && (
                  <p className="text-xs text-red-500 mt-1">{errors.address_line.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <select
                    {...register("district")}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#F58220]"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    {...register("shipping_zone_id", { valueAsNumber: true })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#F58220]"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({formatBDT(z.base_rate_paisa)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Payment Method + Coupon + Totals + Notes + PLACE ORDER */}
          <div className="lg:col-span-5 space-y-4">
            {/* Payment Method Card */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 bg-[#F58220] rounded-full" />
                <h2 className="font-bold text-sm sm:text-base text-gray-900">Payment method</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  { id: "cod", label: "Cash On Delivery" },
                  { id: "bkash", label: "bKash" },
                  { id: "nagad", label: "Nagad" },
                  { id: "rocket", label: "Rocket" },
                ]
                  .filter((pm) => paymentMethods[pm.id] !== false)
                  .map((pm) => {
                  const active = selectedPaymentMethod === pm.id;
                  return (
                    <label
                      key={pm.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                        active
                          ? "border-[#F58220] bg-orange-50/40 font-semibold text-gray-900"
                          : "border-gray-200 text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <PaymentLogo id={pm.id} />
                        <span>{pm.label}</span>
                      </span>
                      <input
                        type="radio"
                        value={pm.id}
                        {...register("payment_method")}
                        className="accent-[#F58220]"
                      />
                    </label>
                  );
                })}
              </div>

              {selectedPaymentMethod !== "cod" && MERCHANT_NUMBERS[selectedPaymentMethod] && (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-200 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-gray-700">
                        {MERCHANT_NUMBERS[selectedPaymentMethod].label}:
                      </p>
                      <p className="text-sm font-bold text-[#F58220]">
                        {paymentNumbers[selectedPaymentMethod] ||
                          MERCHANT_NUMBERS[selectedPaymentMethod].number}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyNumber(
                          selectedPaymentMethod,
                          paymentNumbers[selectedPaymentMethod] ||
                            MERCHANT_NUMBERS[selectedPaymentMethod].number
                        )
                      }
                      className="px-3 py-1.5 rounded-md bg-white border border-[#F58220] text-[#F58220] hover:bg-[#F58220] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedGateway === selectedPaymentMethod ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Number
                        </>
                      )}
                    </button>
                  </div>

                  {/* Transaction ID & Payment Screenshot Upload */}
                  <div className="p-3.5 rounded-lg border border-gray-200 bg-gray-50/70 space-y-2.5 text-xs">
                    <p className="font-semibold text-gray-800">
                      Send Money করে নিচের তথ্যগুলো দিন (Verify করার জন্য):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">
                          Your {selectedPaymentMethod.toUpperCase()} Number *
                        </label>
                        <input
                          type="text"
                          value={paymentSenderNumber}
                          onChange={(e) => setPaymentSenderNumber(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-xs focus:outline-none focus:border-[#F58220]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">
                          Transaction ID (TrxID) *
                        </label>
                        <input
                          type="text"
                          value={paymentTransactionId}
                          onChange={(e) => setPaymentTransactionId(e.target.value)}
                          placeholder="e.g. 9G7H2K8M1P"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-xs focus:outline-none focus:border-[#F58220]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-gray-600 mb-1">
                        Payment Screenshot (SS) *
                      </label>
                      {paymentScreenshotUrl ? (
                        <div className="flex items-center gap-3 p-2 bg-white border border-gray-200 rounded-lg">
                          <img
                            src={paymentScreenshotUrl}
                            alt="Payment screenshot"
                            className="w-14 h-14 rounded object-cover border border-gray-200"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-700">
                              Screenshot uploaded
                            </p>
                            <button
                              type="button"
                              onClick={() => setPaymentScreenshotUrl("")}
                              className="inline-flex items-center gap-1 text-[11px] text-red-600 hover:underline mt-0.5 cursor-pointer"
                            >
                              <X className="w-3 h-3" /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 px-3 py-2.5 border border-dashed border-gray-300 rounded-lg bg-white hover:border-[#F58220] text-gray-600 cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5 text-[#F58220]" />
                          <span>
                            {uploadingProof ? "Uploading screenshot..." : "Upload Payment Screenshot"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingProof(true);
                              setSubmitError(null);
                              try {
                                const fd = new FormData();
                                fd.append("file", file);
                                const res = await fetch(`${API_BASE_URL}/checkout/payment-proof`, {
                                  method: "POST",
                                  headers: { Accept: "application/json" },
                                  body: fd,
                                });
                                const json = await res.json();
                                if (res.ok && json.url) {
                                  setPaymentScreenshotUrl(json.url);
                                } else {
                                  setSubmitError(json.message || "Failed to upload screenshot.");
                                }
                              } catch {
                                setSubmitError("Failed to upload screenshot.");
                              } finally {
                                setUploadingProof(false);
                                e.target.value = "";
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Coupon Accordion */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-4">
              <button
                type="button"
                onClick={() => setCouponOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs sm:text-sm font-semibold text-gray-800 cursor-pointer"
              >
                <span>Have any coupon or gift voucher?</span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    couponOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {couponOpen && (
                <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Enter Coupon (try GHORER10)"
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 rounded-lg bg-[#F58220] hover:bg-[#df6f10] text-white text-xs font-semibold cursor-pointer"
                    >
                      Apply coupon
                    </button>
                  </div>
                  {couponMsg && <p className="text-xs text-[#0B2D2A] font-medium">{couponMsg}</p>}
                </div>
              )}
            </div>

            {/* Totals Summary Card */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-5 space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Sub total</span>
                <span>{formatBDT(subtotalPaisa, true)}</span>
              </div>
              {discountPaisa > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount ({appliedCoupon})</span>
                  <span>-{formatBDT(discountPaisa, true)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Delivery cost</span>
                <span>{shippingPaisa === 0 ? "0 BDT" : formatBDT(shippingPaisa, true)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2.5 border-t border-gray-100">
                <span>Total</span>
                <span>{formatBDT(totalPaisa, true)}</span>
              </div>
            </div>

            {/* Special Notes Card */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 bg-[#F58220] rounded-full" />
                <h2 className="font-bold text-sm text-gray-900">
                  Special notes <span className="text-xs font-normal text-gray-400">(Optional)</span>
                </h2>
              </div>
              <textarea
                rows={3}
                maxLength={90}
                {...register("notes")}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#F58220]"
              />
              <p className="text-[11px] text-gray-400">{notesValue.length} / 90 characters</p>
            </div>

            {/* Terms & PLACE ORDER */}
            <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 accent-[#F58220] rounded"
              />
              <span>
                I have read and agree to the{" "}
                <span className="text-[#F58220]">Terms and Conditions</span>,{" "}
                <span className="text-[#F58220]">Privacy Policy</span> &amp;{" "}
                <span className="text-[#F58220]">Refund and Return Policy</span>.
              </span>
            </label>

            {submitError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-lg bg-[#F58220] hover:bg-[#0B2D2A] disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              {isSubmitting ? "Placing Order..." : "PLACE ORDER"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
