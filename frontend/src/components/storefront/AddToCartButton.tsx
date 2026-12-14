"use client";

import { ShoppingCart } from "lucide-react";
import { useStore, type CartItemState } from "@/store/useCartStore";

export function AddToCartButton({
  item,
  className = "",
}: {
  item: Omit<CartItemState, "quantity">;
  className?: string;
}) {
  const addItem = useStore((s) => s.addItem);

  return (
    <button
      type="button"
      disabled={item.maxStock <= 0}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        addItem(item, 1, {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }}
      className={`w-full py-2 rounded border border-[#F58220] text-[#F58220] hover:bg-[#F58220] hover:text-white disabled:opacity-50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${className}`}
    >
      <ShoppingCart className="w-3.5 h-3.5" />
      Add To Cart
    </button>
  );
}
