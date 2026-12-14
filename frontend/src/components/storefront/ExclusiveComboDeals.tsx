"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gift } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBDT } from "@/lib/api";
import { useDragScroll } from "@/hooks/useDragScroll";

export function ExclusiveComboDeals({
  products,
  title = "Exclusive Combo Deals",
}: {
  products: Product[];
  title?: string;
}) {
  const { ref: trackRef, isDragging, dragProps } = useDragScroll();
  const [activeDot, setActiveDot] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || isDragging) return;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 16 : 260;
      const nextLeft =
        el.scrollLeft >= maxScroll - 8
          ? 0
          : Math.min(maxScroll, el.scrollLeft + step);
      el.scrollTo({ left: nextLeft, behavior: "smooth" });
    }, 2000);
    return () => clearInterval(timer);
  }, [isPaused, isDragging, trackRef]);

  if (products.length === 0) return null;

  const displayProducts =
    products.length <= 6 ? [...products, ...products.slice(0, 4)] : products;
  const dotCount = 5;

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const ratio = el.scrollLeft / (el.scrollWidth - el.clientWidth);
    setActiveDot(Math.min(dotCount - 1, Math.round(ratio * (dotCount - 1))));
  };

  const scrollToDot = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    setActiveDot(idx);
    const maxScroll = el.scrollWidth - el.clientWidth;
    el.scrollTo({
      left: dotCount > 1 ? (maxScroll * idx) / (dotCount - 1) : 0,
      behavior: "smooth",
    });
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 py-6">
      <div className="bg-[#FFF8F2] rounded-2xl p-4 sm:p-7">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F58220] text-white flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              {title}
            </h2>
          </div>

          <Link
            href="/category/combos"
            className="px-3.5 py-2 rounded-lg bg-[#F58220] hover:bg-[#0B2D2A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>View All Combos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 5-Card Horizontal Slider on PC, 2-Card on Mobile (mouse draggable) */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            setIsPaused(false);
            dragProps.onMouseLeave();
          }}
          onMouseDown={dragProps.onMouseDown}
          onMouseMove={dragProps.onMouseMove}
          onMouseUp={dragProps.onMouseUp}
          onClickCapture={dragProps.onClickCapture}
          className={`flex items-stretch gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isDragging ? "cursor-grabbing scroll-auto" : "cursor-grab scroll-smooth"
          }`}
        >
          {displayProducts.map((product, idx) => {
            const variant = product.variants[0];
            if (!variant) return null;

            const primaryImage =
              product.images[0]?.url || variant.image_url || "/images/promo-khejuri-gurr.jpg";

            const savePct =
              variant.compare_at_price_paisa &&
              variant.compare_at_price_paisa > variant.price_paisa
                ? (
                    ((variant.compare_at_price_paisa - variant.price_paisa) /
                      variant.compare_at_price_paisa) *
                    100
                  ).toFixed(1)
                : null;

            return (
              <div
                key={`${product.id}-${idx}`}
                className="snap-start shrink-0 w-[calc((100%-12px)/2)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)] bg-white rounded-lg border border-gray-200/80 hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between relative"
              >
                {/* Top Corner Ribbons */}
                {savePct && (
                  <span className="absolute top-0 left-0 z-10 px-2.5 py-0.5 rounded-br-lg bg-[#16A34A] text-white text-[10px] font-semibold">
                    Save {savePct}%
                  </span>
                )}
                <span className="absolute top-0 right-0 z-10 px-2.5 py-0.5 rounded-bl-lg bg-[#F58220] text-white text-[10px] font-semibold">
                  Combo Offer
                </span>

                {/* Product Image */}
                <Link
                  href={`/products/${product.slug}`}
                  className="relative w-full aspect-square bg-white p-3 flex items-center justify-center"
                >
                  <div className="relative w-full h-full rounded overflow-hidden">
                    <Image
                      src={primaryImage}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
                      className="object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                </Link>

                {/* Title, Price & View Details */}
                <div className="p-3 pt-0 space-y-2">
                  <Link
                    href={`/products/${product.slug}`}
                    className="block text-xs sm:text-[13px] font-semibold text-gray-800 hover:text-[#F58220] line-clamp-2 min-h-[36px] leading-snug"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#F58220]">
                      {formatBDT(variant.price_paisa, true)}
                    </span>
                    {variant.compare_at_price_paisa && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatBDT(variant.compare_at_price_paisa, true)}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="block w-full py-2 rounded-md bg-[#F58220] hover:bg-[#0B2D2A] text-white text-center text-xs font-semibold transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-1.5 mt-4">
          {Array.from({ length: dotCount }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Combo slide ${idx + 1}`}
              onClick={() => scrollToDot(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                activeDot === idx
                  ? "w-4 bg-[#F58220]"
                  : "w-2 border border-[#F58220] bg-transparent"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
