"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ShoppingCart } from "lucide-react";
import { useStore } from "@/store/useCartStore";

export function CartFeedbackOverlay() {
  const flyAnimation = useStore((s) => s.flyAnimation);
  const clearFlyAnimation = useStore((s) => s.clearFlyAnimation);
  const toastTimestamp = useStore((s) => s.toastTimestamp);
  const clearToast = useStore((s) => s.clearToast);

  const [targetPos, setTargetPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!flyAnimation) return;
    const targetEl = document.querySelector("[data-cart-target]") as HTMLElement | null;
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      setTargetPos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    } else {
      setTargetPos({ x: window.innerWidth - 40, y: window.innerHeight / 2 });
    }

    const timer = setTimeout(() => {
      clearFlyAnimation();
    }, 620);
    return () => clearTimeout(timer);
  }, [flyAnimation, clearFlyAnimation]);

  useEffect(() => {
    if (!toastTimestamp) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 2200);
    return () => clearTimeout(timer);
  }, [toastTimestamp, clearToast]);

  return (
    <>
      {/* Fly-to-Cart Animated Product Badge */}
      <AnimatePresence>
        {flyAnimation && targetPos && (
          <motion.div
            key={flyAnimation.id}
            initial={{
              position: "fixed",
              left: flyAnimation.fromX - 32,
              top: flyAnimation.fromY - 32,
              scale: 1,
              opacity: 1,
              zIndex: 60,
            }}
            animate={{
              left: targetPos.x - 20,
              top: targetPos.y - 20,
              scale: 0.35,
              opacity: 0.75,
            }}
            exit={{ opacity: 0, scale: 0.1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="w-16 h-16 rounded-xl bg-white shadow-2xl border-2 border-[#F58220] p-1 pointer-events-none flex items-center justify-center overflow-hidden"
          >
            <div className="relative w-full h-full rounded-lg overflow-hidden">
              <Image
                src={flyAnimation.imageUrl || "/images/hero-mustard-oil.jpg"}
                alt="Flying to cart"
                fill
                className="object-cover"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#F58220] text-white flex items-center justify-center shadow">
              <ShoppingCart className="w-3.5 h-3.5" />
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top-Right Green "Added to Cart" Toast */}
      <AnimatePresence>
        {toastTimestamp && (
          <motion.div
            key={toastTimestamp}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.2 }}
            className="fixed top-20 right-4 z-50 bg-[#529E44] text-white px-5 py-3 rounded-md shadow-lg flex items-center gap-2.5 text-sm font-semibold min-w-[210px]"
          >
            <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />
            <span>Added to Cart</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
