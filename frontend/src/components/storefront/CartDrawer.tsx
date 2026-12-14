"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useStore } from "@/store/useCartStore";
import { formatBDT } from "@/lib/api";
import { AddToCartButton } from "./AddToCartButton";

const UPSELL_ITEMS = [
  {
    productId: 1,
    variantId: 2,
    slug: "pure-mustard-oil",
    name: "Pure Mustard Oil 2 Litre",
    variantName: "2 Litre",
    sku: "GB-OIL-2L",
    pricePaisa: 60000,
    compareAtPricePaisa: 64000,
    imageUrl: "/images/hero-mustard-oil.jpg",
    maxStock: 95,
  },
  {
    productId: 4,
    variantId: 8,
    slug: "sundarbans-raw-forest-honey",
    name: "Sundarbans Raw Forest Honey 500g",
    variantName: "500g Jar",
    sku: "GB-HNY-500G",
    pricePaisa: 65000,
    compareAtPricePaisa: 72000,
    imageUrl: "/images/hero-sobar-jonno-valo.jpg",
    maxStock: 110,
  },
  {
    productId: 2,
    variantId: 4,
    slug: "khejuri-patali-gurr",
    name: "Khejuri Patali Gurr 1 Kg",
    variantName: "1 Kg Box",
    sku: "GB-GUR-1KG",
    pricePaisa: 48000,
    compareAtPricePaisa: 54000,
    imageUrl: "/images/promo-khejuri-gurr.jpg",
    maxStock: 85,
  },
  {
    productId: 6,
    variantId: 12,
    slug: "saudi-ajwa-dates",
    name: "Saudi Ajwa Dates 500g",
    variantName: "500g Box",
    sku: "GB-AJWA-500G",
    pricePaisa: 75000,
    compareAtPricePaisa: 85000,
    imageUrl: "/images/hero-sobar-jonno-valo.jpg",
    maxStock: 80,
  },
];

export function CartDrawer() {
  const isCartOpen = useStore((s) => s.isCartOpen);
  const closeCart = useStore((s) => s.closeCart);
  const items = useStore((s) => s.items);
  const addItem = useStore((s) => s.addItem);
  const updateQty = useStore((s) => s.updateQty);
  const removeItem = useStore((s) => s.removeItem);

  const upsellTrackRef = useRef<HTMLDivElement>(null);

  const subtotalPaisa = items.reduce((acc, i) => acc + i.pricePaisa * i.quantity, 0);

  const scrollUpsell = (dir: "left" | "right") => {
    const el = upsellTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -220 : 220, behavior: "smooth" });
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/45"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative z-10 w-full max-w-[420px] bg-white h-full shadow-2xl flex flex-col"
          >
            {/* Header matching screenshot: SHOPPING CART + Close -> */}
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-white">
              <h2 className="font-bold text-xs uppercase tracking-wider text-gray-900">
                SHOPPING CART
              </h2>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close cart"
                className="flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-[#F58220] cursor-pointer"
              >
                <span>Close</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto px-5 divide-y divide-gray-100">
              {items.length === 0 ? (
                <div className="text-center py-16">
                  <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 text-sm font-medium">
                    Your cart is currently empty.
                  </p>
                  <button
                    type="button"
                    onClick={closeCart}
                    className="mt-4 px-5 py-2 rounded-md bg-[#F58220] text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.variantId} className="py-4 flex items-center gap-3">
                    <div className="relative w-14 h-14 rounded border border-gray-100 overflow-hidden bg-gray-50 shrink-0">
                      <Image
                        src={item.imageUrl || "/images/hero-mustard-oil.jpg"}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeCart}
                        className="text-xs font-medium text-gray-900 line-clamp-1 hover:text-[#F58220]"
                      >
                        {item.name}
                      </Link>

                      <div className="mt-2 flex items-center gap-2 flex-wrap text-xs text-gray-700">
                        <div className="inline-flex items-center border border-gray-200 rounded bg-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.variantId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="px-1.5 py-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.variantId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="px-1.5 py-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-[11px] text-gray-500">
                          &times; {formatBDT(item.pricePaisa, true)} ={" "}
                          <strong className="text-gray-900">
                            {formatBDT(item.pricePaisa * item.quantity, true)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label="Remove item"
                      className="p-1 text-gray-400 hover:text-gray-800 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Bottom Section: You May Also Like + Total + CHECKOUT */}
            <div className="border-t border-gray-100 bg-white px-5 py-4 space-y-4">
              {/* You May Also Like Slider */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-gray-900">You May Also Like</h3>
                    <div className="w-8 h-[2px] bg-[#F58220] rounded-full mt-0.5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollUpsell("left")}
                      aria-label="Previous suggestion"
                      className="w-6 h-6 rounded-full bg-[#F58220]/75 hover:bg-[#F58220] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollUpsell("right")}
                      aria-label="Next suggestion"
                      className="w-6 h-6 rounded-full bg-[#F58220] hover:bg-[#df6f10] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  ref={upsellTrackRef}
                  className="flex gap-2 overflow-x-auto scroll-smooth snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {UPSELL_ITEMS.map((up) => (
                    <div
                      key={up.variantId}
                      className="snap-start shrink-0 w-[calc((100%-8px)/2)] rounded-lg border border-gray-200 p-2 flex items-center gap-2 bg-white"
                    >
                      <div className="relative w-11 h-11 rounded overflow-hidden bg-gray-50 shrink-0">
                        <Image src={up.imageUrl} alt={up.name} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium text-gray-800 line-clamp-1">
                          {up.name}
                        </p>
                        <p className="text-[11px] font-semibold text-gray-700 mt-0.5 truncate">
                          {formatBDT(up.pricePaisa, true)}
                          {up.compareAtPricePaisa && (
                            <span className="ml-1 text-[10px] text-gray-400 line-through font-normal">
                              {formatBDT(up.compareAtPricePaisa, true)}
                            </span>
                          )}
                        </p>
                        <div className="mt-1.5">
                          <AddToCartButton item={up} className="py-1 text-[10px] h-7" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total & CHECKOUT */}
              {items.length > 0 && (
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-800">Total:</span>
                    <span className="text-base font-bold text-gray-900">
                      {formatBDT(subtotalPaisa, true)}
                    </span>
                  </div>
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="block w-full py-3 rounded-md bg-[#F58220] hover:bg-[#0B2D2A] text-white text-center font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    CHECKOUT
                  </Link>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
