"use client";

import { useEffect, useState } from "react";
import { Star, User } from "lucide-react";
import { useDragScroll } from "@/hooks/useDragScroll";

interface ReviewCard {
  id: number;
  quote: string;
  name: string;
  role: string;
  initials: string;
  accent: string;
}

const CUSTOMER_REVIEWS: ReviewCard[] = [
  {
    id: 1,
    quote: "এই অবিশ্বাসের জগতে আস্থাশীল একটি প্রতিষ্ঠান ঘরের বাজার।",
    name: "Fariha Akter Tumpa",
    role: "Entrepreneur",
    initials: "FA",
    accent: "bg-sky-100 text-sky-700",
  },
  {
    id: 2,
    quote:
      "২য় বার Ghorerbazar থেকে অর্ডার করলাম। আগের মতো এবারও দারুণ কোয়ালিটি আর দ্রুত ডেলিভারি পেয়েছি। একদম সন্তুষ্ট।",
    name: "Ayesha Khan",
    role: "Banker",
    initials: "AK",
    accent: "bg-gray-200 text-gray-600",
  },
  {
    id: 3,
    quote:
      "Thanks Ghorerbazar for free Honeyraj. Of course, I got it for being a regular customer.",
    name: "Sultana Yesmin",
    role: "Housewife",
    initials: "SY",
    accent: "bg-orange-100 text-orange-700",
  },
  {
    id: 4,
    quote:
      "ঘরের বাজারের সরিষার তেল আর খেজুরের পাটালি গুড়ের মান সত্যিই অসাধারণ। পরিবারের সবার খুব পছন্দ হয়েছে।",
    name: "Mahmudul Hasan",
    role: "Software Engineer",
    initials: "MH",
    accent: "bg-emerald-100 text-emerald-700",
  },
  {
    id: 5,
    quote:
      "Sundarbans Honey and Gaowa Ghee were packed hygienically and delivered inside Dhaka within 24 hours.",
    name: "Nusrat Jahan",
    role: "Teacher",
    initials: "NJ",
    accent: "bg-amber-100 text-amber-700",
  },
  {
    id: 6,
    quote:
      "খাঁটি পণ্যের জন্য ঘরের বাজারের ওপর চোখ বন্ধ করে ভরসা করা যায়। ইনশাআল্লাহ নিয়মিত অর্ডার করবো।",
    name: "Tariqul Islam",
    role: "Business Owner",
    initials: "TI",
    accent: "bg-teal-100 text-teal-700",
  },
];

export function CustomerReviewsSection() {
  const { ref: trackRef, isDragging, dragProps } = useDragScroll();
  const [activeDot, setActiveDot] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const dotCount = 3;

  useEffect(() => {
    if (isPaused || isDragging) return;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 16 : 320;
      const nextLeft =
        el.scrollLeft >= maxScroll - 8
          ? 0
          : Math.min(maxScroll, el.scrollLeft + step);
      el.scrollTo({ left: nextLeft, behavior: "smooth" });
    }, 2000);
    return () => clearInterval(timer);
  }, [isPaused, isDragging, trackRef]);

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
      left: (maxScroll * idx) / (dotCount - 1),
      behavior: "smooth",
    });
  };

  return (
    <section className="bg-[#FDF8F4] pb-12 pt-2">
      <div className="max-w-[1320px] mx-auto px-4">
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
          className={`flex items-stretch gap-4 overflow-x-auto snap-x snap-mandatory pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isDragging ? "cursor-grabbing scroll-auto" : "cursor-grab scroll-smooth"
          }`}
        >
          {CUSTOMER_REVIEWS.map((review) => (
            <div
              key={review.id}
              className="snap-start shrink-0 w-full md:w-[calc((100%-32px)/3)] bg-white rounded-xl border border-gray-200/80 p-6 shadow-2xs flex flex-col justify-between gap-5"
            >
              <p className="text-sm text-gray-700 leading-relaxed">{review.quote}</p>

              <div className="space-y-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>

                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-13 h-13 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${review.accent}`}
                  >
                    {review.id === 2 ? (
                      <User className="w-6 h-6 text-gray-500" />
                    ) : (
                      review.initials
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{review.name}</p>
                    <p className="text-xs text-gray-500">{review.role}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-1.5 mt-5">
          {Array.from({ length: dotCount }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Review slide ${idx + 1}`}
              onClick={() => scrollToDot(idx)}
              className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                activeDot === idx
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
