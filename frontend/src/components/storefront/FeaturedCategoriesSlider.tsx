"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Category } from "@/lib/types";
import { CategoryIllustration } from "./CategoryIllustrations";
import { useDragScroll } from "@/hooks/useDragScroll";

export function FeaturedCategoriesSlider({
  categories,
  title = "Featured Categories",
}: {
  categories: Category[];
  title?: string;
}) {
  const { ref: trackRef, isDragging, dragProps } = useDragScroll();
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || isDragging) return;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 16 : 160;
      const nextLeft = el.scrollLeft >= maxScroll - 8 ? 0 : Math.min(maxScroll, el.scrollLeft + step);
      el.scrollTo({ left: nextLeft, behavior: "smooth" });
    }, 2000);
    return () => clearInterval(timer);
  }, [isPaused, isDragging, trackRef]);

  if (categories.length === 0) return null;

  const scrollByAmount = (direction: "left" | "right") => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, el.clientWidth * 0.65);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <section className="bg-[#FDF8F4] pt-3 pb-6 mb-4">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="text-center mb-3.5">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">{title}</h2>
          <div className="w-12 h-[3px] bg-[#F58220] rounded-full mx-auto mt-1.5" />
        </div>

        <div className="relative">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Previous categories"
            className="flex absolute left-0 top-[48px] sm:top-[56px] -translate-x-1 sm:-translate-x-1/2 z-10 w-8 h-8 rounded-full bg-[#F58220]/75 hover:bg-[#F58220] text-white shadow-sm items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Horizontal Slider Track (mouse draggable) */}
          <div
            ref={trackRef}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => {
              setIsPaused(false);
              dragProps.onMouseLeave();
            }}
            onMouseDown={dragProps.onMouseDown}
            onMouseMove={dragProps.onMouseMove}
            onMouseUp={dragProps.onMouseUp}
            onClickCapture={dragProps.onClickCapture}
            className={`flex items-start gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory px-1 sm:px-2 pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging ? "cursor-grabbing scroll-auto" : "cursor-grab scroll-smooth"
            }`}
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="snap-start shrink-0 w-[calc((100%-24px)/3)] sm:w-[136px] group flex flex-col items-center text-center"
              >
                <div className="w-full aspect-square sm:w-[132px] sm:h-[132px] rounded-2xl bg-white shadow-2xs group-hover:shadow-md group-hover:scale-[1.03] flex items-center justify-center p-2.5 sm:p-3 transition-all duration-200 overflow-hidden">
                  {cat.image_url ? (
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl"
                    />
                  ) : (
                    <CategoryIllustration slug={cat.slug} />
                  )}
                </div>
                <span className="mt-2 sm:mt-2.5 text-xs sm:text-[13px] font-medium text-gray-800 group-hover:text-[#F58220] transition-colors line-clamp-1">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Next categories"
            className="flex absolute right-0 top-[48px] sm:top-[56px] translate-x-1 sm:translate-x-1/2 z-10 w-8 h-8 rounded-full bg-[#F58220] hover:bg-[#df6f10] text-white shadow-sm items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
