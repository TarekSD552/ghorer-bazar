"use client";

import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { useStore } from "@/store/useCartStore";
import { formatBDT } from "@/lib/api";

export function FloatingCartTab() {
  const [mounted, setMounted] = useState(false);
  const items = useStore((s) => s.items);
  const openCart = useStore((s) => s.openCart);
  const toastTimestamp = useStore((s) => s.toastTimestamp);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalItems = mounted ? items.reduce((acc, i) => acc + i.quantity, 0) : 0;
  const subtotalPaisa = mounted
    ? items.reduce((acc, i) => acc + i.pricePaisa * i.quantity, 0)
    : 0;

  return (
    <motion.button
      type="button"
      data-cart-target
      onClick={openCart}
      aria-label="Open shopping cart"
      animate={toastTimestamp ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ duration: 0.35 }}
      className="fixed right-0 top-1/2 -translate-y-1/2 z-40 shadow-lg rounded-l-md overflow-hidden border border-r-0 border-gray-200 cursor-pointer group"
    >
      <div className="bg-[#F58220] group-hover:bg-[#df6f10] transition-colors text-white px-2.5 py-2 flex flex-col items-center gap-0.5 min-w-[66px]">
        <ShoppingBag className="w-4 h-4" />
        <span className="text-[11px] font-semibold whitespace-nowrap">
          {totalItems} {totalItems === 1 ? "Item" : "Items"}
        </span>
      </div>
      <div className="bg-white text-[#F58220] px-2 py-1 text-[11px] font-bold text-center">
        {formatBDT(subtotalPaisa, true)}
      </div>
    </motion.button>
  );
}
