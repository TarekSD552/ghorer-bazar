"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion, type PanInfo } from "motion/react";

const DEFAULT_HERO_SLIDES = [
  {
    src: "/images/hero-mustard-oil.jpg",
    alt: "Pure Mustard Oil — 40 Tk off on 2L, 100 Tk off on 5L",
  },
  {
    src: "/images/hero-sobar-jonno-valo.jpg",
    alt: "Ghorer Bazar — সবার জন্য ভালো",
  },
  {
    src: "/images/hero-gurr-banner.jpg",
    alt: "ঝোলা, দানাদার, অথবা পাটালি — সিজনের সেরা গুড়",
  },
];

interface HeroBannerProp {
  id: number;
  title: string;
  image_url: string;
  is_active: boolean;
}

export function HeroSection({
  banners,
  promoBannerUrl,
}: {
  banners?: HeroBannerProp[];
  promoBannerUrl?: string;
}) {
  const activeSlides =
    banners && banners.filter((b) => b.is_active).length > 0
      ? banners
          .filter((b) => b.is_active)
          .map((b) => ({ src: b.image_url, alt: b.title || "Ghorer Bazar Banner" }))
      : DEFAULT_HERO_SLIDES;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeSlides.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [activeSlides.length]);

  const goToSlide = (nextIdx: number) => {
    setActiveIndex((nextIdx + activeSlides.length) % activeSlides.length);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -45 || info.velocity.x < -300) {
      goToSlide(activeIndex + 1);
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      goToSlide(activeIndex - 1);
    }
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 pt-3 pb-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Main Carousel (~66% width, seamless horizontal track with zero white gap) */}
        <div className="lg:col-span-8 relative rounded-xl overflow-hidden bg-amber-950/10 aspect-[16/6.3] shadow-xs select-none group">
          <motion.div
            className="flex w-full h-full cursor-grab active:cursor-grabbing"
            animate={{ x: `-${activeIndex * 100}%` }}
            transition={{ type: "tween", duration: 0.35, ease: "easeInOut" }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.08}
            onDragEnd={handleDragEnd}
          >
            {activeSlides.map((slide, i) => (
              <div key={`${slide.src}-${i}`} className="relative w-full h-full shrink-0">
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority
                  draggable={false}
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover pointer-events-none"
                />
              </div>
            ))}
          </motion.div>

          {/* Compact Hover Prev/Next Arrow Buttons (hidden on phone, visible on md+) */}
          <button
            type="button"
            onClick={() => goToSlide(activeIndex - 1)}
            aria-label="Previous banner"
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-md bg-white/95 hover:bg-white text-[#F58220] shadow-md items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => goToSlide(activeIndex + 1)}
            aria-label="Next banner"
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-md bg-white/95 hover:bg-white text-[#F58220] shadow-md items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Bottom-Left Pagination Dots */}
          <div className="absolute bottom-3.5 left-4 flex items-center gap-2 z-10">
            {activeSlides.map((slide, idx) => (
              <button
                key={`${slide.src}-${idx}`}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => goToSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "bg-[#F58220] scale-110"
                    : "bg-white/90 hover:bg-white"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Promo Card (~34% width on desktop, hidden on mobile matching screenshot) */}
        <div className="hidden lg:block lg:col-span-4 relative rounded-xl overflow-hidden bg-[#0B2D2A] shadow-xs select-none">
          <Image
            src={promoBannerUrl || "/images/promo-khejuri-gurr.jpg"}
            alt="ঝোলা, দানাদার, অথবা পাটালি সিজনের সেরা গুড় — প্রি-অর্ডার করুন এখনি"
            fill
            priority
            draggable={false}
            sizes="(max-width: 1024px) 100vw, 34vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}
