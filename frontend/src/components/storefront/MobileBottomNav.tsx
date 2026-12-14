"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Home, LayoutGrid, ShoppingBag, Search, User } from "lucide-react";
import { useStore } from "@/store/useCartStore";

export function MobileBottomNav({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const [mounted, setMounted] = useState(false);
  const items = useStore((s) => s.items);
  const user = useStore((s) => s.user);
  const openCart = useStore((s) => s.openCart);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalCount = mounted ? items.reduce((acc, i) => acc + i.quantity, 0) : 0;

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F58220] text-white border-t border-orange-400/40 shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
      <div className="grid grid-cols-5 h-14 items-center text-[10px] font-semibold tracking-wide">
        <Link
          href="/"
          className="flex flex-col items-center justify-center gap-0.5 py-1 hover:bg-white/10"
        >
          <Home className="w-5 h-5" strokeWidth={1.8} />
          <span>HOME</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            if (onOpenMenu) {
              onOpenMenu();
            } else {
              window.dispatchEvent(new CustomEvent("gb:open-mobile-menu"));
            }
          }}
          className="flex flex-col items-center justify-center gap-0.5 py-1 hover:bg-white/10 cursor-pointer"
        >
          <LayoutGrid className="w-5 h-5" strokeWidth={1.8} />
          <span>MENU</span>
        </button>

        <button
          type="button"
          onClick={openCart}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 hover:bg-white/10 cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
            <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-gray-900 text-white text-[10px] font-bold flex items-center justify-center">
              {totalCount}
            </span>
          </div>
          <span>CART</span>
        </button>

        <Link
          href="/search"
          className="flex flex-col items-center justify-center gap-0.5 py-1 hover:bg-white/10"
        >
          <Search className="w-5 h-5" strokeWidth={1.8} />
          <span>SEARCH</span>
        </Link>

        <Link
          href={mounted && user ? "/account" : "/auth"}
          className="flex flex-col items-center justify-center gap-0.5 py-1 hover:bg-white/10"
        >
          <User className="w-5 h-5" strokeWidth={1.8} />
          <span>ACCOUNT</span>
        </Link>
      </div>
    </nav>
  );
}
