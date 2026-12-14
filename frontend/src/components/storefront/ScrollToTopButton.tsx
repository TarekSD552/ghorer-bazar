"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function ScrollToTopButton() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(pct);
      setVisible(scrollTop > 120);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  if (!visible) return null;

  const deg = Math.round(progress * 360);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={`Scroll to top (${Math.round(progress * 100)}%)`}
      title={`${Math.round(progress * 100)}% scrolled`}
      style={{
        background: `conic-gradient(#F58220 ${deg}deg, rgba(255, 255, 255, 0.25) 0deg)`,
      }}
      className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 w-12 h-12 rounded-full p-[3px] shadow-xl shadow-black/25 hover:-translate-y-1 active:scale-95 transition-transform duration-200 cursor-pointer group"
    >
      <span className="w-full h-full rounded-full bg-[#0B2D2A] group-hover:bg-[#13423d] text-white flex items-center justify-center transition-colors">
        <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
      </span>
    </button>
  );
}
