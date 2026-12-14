"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBDT } from "@/lib/api";
import { useDragScroll } from "@/hooks/useDragScroll";
import { AddToCartButton } from "./AddToCartButton";

export function CategoryProductSlider({
  title,
  viewAllHref,
  products,
}: {
  title: string;
  viewAllHref: string;
  products: Product[];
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
      const nextLeft = el.scrollLeft >= maxScroll - 8 ? 0 : Math.min(maxScroll, el.scrollLeft + step);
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
    <section className="bg-[#FDF8F4] pb-10 pt-2">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Header Row */}
        <div className="relative flex items-center justify-between border-b border-gray-200 pb-2.5 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">{title}</h2>
            <span className="absolute left-0 -bottom-[1px] w-11 h-[3px] bg-[#F58220] rounded-full" />
          </div>

          <Link
            href={viewAllHref}
            className="flex items-center gap-1 text-xs font-semibold text-[#F58220] hover:text-[#df6f10] underline underline-offset-4"
          >
            <span>VIEW ALL ITEMS</span>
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
              product.images[0]?.url || variant.image_url || "/images/hero-sobar-jonno-valo.jpg";

            const savePaisa =
              variant.compare_at_price_paisa &&
              variant.compare_at_price_paisa > variant.price_paisa
                ? variant.compare_at_price_paisa - variant.price_paisa
                : 0;
            const saveTk = Math.round(savePaisa / 100);
            const savePct =
              savePaisa > 0 && variant.compare_at_price_paisa
                ? Math.round((savePaisa / variant.compare_at_price_paisa) * 100)
                : 0;

            return (
              <div
                key={`${product.id}-${idx}`}
                className="snap-start shrink-0 w-[calc((100%-12px)/2)] sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)] bg-white rounded-md border border-gray-200/80 hover:shadow-md transition-shadow p-3 flex flex-col justify-between relative"
              >
                {/* Top Badges */}
                {product.badge && (
                  <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded bg-[#F58220] text-white text-[10px] font-semibold">
                    {product.badge}
                  </span>
                )}
                {savePct > 0 && (
                  <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-[#16A34A] text-white text-[10px] font-semibold">
                    Save {savePct}%
                  </span>
                )}

                {/* Product Image */}
                <Link
                  href={`/products/${product.slug}`}
                  className="relative w-full aspect-square mb-3 rounded overflow-hidden bg-white flex items-center justify-center"
                >
                  <Image
                    src={primaryImage}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
                    className="object-cover hover:scale-105 transition-transform duration-300"
                  />

                  {saveTk > 0 && (
                    <div className="absolute top-7 right-1 w-11 h-11 rounded-full bg-[#D91B24] text-white flex flex-col items-center justify-center leading-none shadow-sm">
                      <span className="text-xs font-extrabold">
                        {saveTk}
                        <span className="text-[9px] font-bold">tk</span>
                      </span>
                      <span className="text-[7px] font-bold uppercase mt-0.5">DISCOUNT</span>
                    </div>
                  )}
                </Link>

                {/* Title, Price & Add To Cart */}
                <div className="space-y-2">
                  <Link
                    href={`/products/${product.slug}`}
                    className="block text-xs sm:text-[13px] font-medium text-gray-800 hover:text-[#F58220] line-clamp-2 min-h-[36px] leading-snug"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#F58220]">
                      {formatBDT(variant.price_paisa)}
                    </span>
                    {variant.compare_at_price_paisa && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatBDT(variant.compare_at_price_paisa)}
                      </span>
                    )}
                  </div>

                  <AddToCartButton
                    item={{
                      productId: product.id,
                      variantId: variant.id,
                      slug: product.slug,
                      name: product.name,
                      variantName: variant.name,
                      sku: variant.sku,
                      pricePaisa: variant.price_paisa,
                      compareAtPricePaisa: variant.compare_at_price_paisa,
                      imageUrl: primaryImage,
                      maxStock: variant.stock_qty,
                    }}
                  />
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
              aria-label={`Slide ${idx + 1}`}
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
