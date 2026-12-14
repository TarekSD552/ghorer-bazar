"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useDragScroll } from "@/hooks/useDragScroll";

interface BrandItem {
  id: string;
  name: string;
  href: string;
  renderLogo: () => React.ReactNode;
}

const BRANDS: BrandItem[] = [
  {
    id: "ghorer-bazar",
    name: "Ghorer Bazar",
    href: "/search",
    renderLogo: () => (
      <Image
        src="/images/logo.png"
        alt="Ghorer Bazar"
        width={130}
        height={48}
        className="h-11 w-auto object-contain"
      />
    ),
  },
  {
    id: "glarvest",
    name: "Glarvest",
    href: "/category/certified",
    renderLogo: () => (
      <div className="px-5 py-2 rounded-tl-2xl rounded-br-2xl bg-gradient-to-br from-emerald-600 to-green-800 border-2 border-amber-400/80 shadow-xs">
        <span className="text-white font-extrabold tracking-wider text-sm sm:text-base">
          GLARVEST
        </span>
      </div>
    ),
  },
  {
    id: "khejuri",
    name: "Khejuri",
    href: "/category/gurr",
    renderLogo: () => (
      <div className="flex items-center gap-1">
        <span className="text-gray-900 font-black text-xl sm:text-2xl tracking-tight font-serif">
          Khejuri
        </span>
        <span className="text-[9px] text-gray-500 self-start mt-1">™</span>
      </div>
    ),
  },
  {
    id: "shosti",
    name: "Shosti Food",
    href: "/category/spices",
    renderLogo: () => (
      <div className="flex flex-col items-center leading-none">
        <span className="text-gray-900 font-black text-xl sm:text-2xl tracking-tight italic">
          SH<span className="text-[#F58220]">O</span>STI
        </span>
        <span className="mt-0.5 px-2 py-0.5 rounded-full bg-gray-900 text-white text-[8px] font-bold tracking-widest">
          FOOD
        </span>
      </div>
    ),
  },
  {
    id: "tabaya",
    name: "Tabaya",
    href: "/category/tabaya",
    renderLogo: () => (
      <span className="text-[#0B2D2A] font-extrabold text-lg sm:text-xl tracking-widest uppercase">
        TABAYA
      </span>
    ),
  },
  {
    id: "deshi-pure",
    name: "Deshi Pure",
    href: "/category/oil-and-ghee",
    renderLogo: () => (
      <span className="text-[#F58220] font-extrabold text-lg sm:text-xl tracking-tight">
        Deshi <span className="text-[#0B2D2A]">Pure</span>
      </span>
    ),
  },
];

export function OurBrandsSection({ title = "Our Brands" }: { title?: string }) {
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

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const ratio = el.scrollLeft / (el.scrollWidth - el.clientWidth);
    setActiveDot(ratio > 0.45 ? 1 : 0);
  };

  const scrollToSlide = (dotIndex: number) => {
    const el = trackRef.current;
    if (!el) return;
    setActiveDot(dotIndex);
    el.scrollTo({
      left: dotIndex === 0 ? 0 : el.scrollWidth - el.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <section className="bg-[#FDF8F4] pb-10 pt-2">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Header Row matching screenshot */}
        <div className="relative flex items-center justify-between border-b border-gray-200 pb-2.5 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">{title}</h2>
            <span className="absolute left-0 -bottom-[1px] w-11 h-[3px] bg-[#F58220] rounded-full" />
          </div>

          <Link
            href="/search"
            className="flex items-center gap-1 text-xs font-semibold text-[#F58220] hover:text-[#df6f10] underline underline-offset-4"
          >
            <span>SEE ALL</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Brand Cards Track: 2 per view on Phone, 4 per view on PC, mouse draggable */}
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
          {BRANDS.map((brand) => (
            <Link
              key={brand.id}
              href={brand.href}
              className="snap-start shrink-0 w-[calc((100%-12px)/2)] md:w-[calc((100%-48px)/4)] h-22 sm:h-24 bg-white rounded-xl border border-gray-100 hover:shadow-md transition-shadow flex items-center justify-center p-4"
            >
              {brand.renderLogo()}
            </Link>
          ))}
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-2 mt-4">
          {[0, 1].map((dot) => (
            <button
              key={dot}
              type="button"
              aria-label={`Brand slide ${dot + 1}`}
              onClick={() => scrollToSlide(dot)}
              className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                activeDot === dot
                  ? "bg-[#F58220]"
                  : "border border-[#F58220] bg-transparent"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
