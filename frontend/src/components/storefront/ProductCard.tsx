"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Heart, ShoppingCart, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBDT } from "@/lib/api";
import { useStore } from "@/store/useCartStore";

export function ProductCard({ product }: { product: Product }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [mounted, setMounted] = useState(false);

  const addItem = useStore((s) => s.addItem);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const toggleWishlist = useStore((s) => s.toggleWishlist);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeVariant = product.variants[selectedIdx] ?? product.variants[0];
  const primaryImage =
    product.images[0]?.url || activeVariant?.image_url || "/images/hero-mustard-oil.jpg";
  const isWishlisted = mounted && wishlistIds.includes(product.id);

  if (!activeVariant) return null;

  const discountPct =
    activeVariant.compare_at_price_paisa &&
    activeVariant.compare_at_price_paisa > activeVariant.price_paisa
      ? Math.round(
          ((activeVariant.compare_at_price_paisa - activeVariant.price_paisa) /
            activeVariant.compare_at_price_paisa) *
            100
        )
      : 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200/80 hover:border-[#F58220]/50 hover:shadow-md transition-all flex flex-col overflow-hidden group">
      <div className="relative aspect-[4/3] bg-gray-50 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {product.badge && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0B2D2A] text-white text-[11px] font-semibold">
            {product.badge}
          </span>
        )}
        {discountPct > 0 && (
          <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#F58220] text-white text-[11px] font-bold">
            -{discountPct}%
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? "fill-[#F58220] text-[#F58220]" : "text-gray-600"
            }`}
          />
        </button>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500 mb-1">
            <span className="truncate">{product.category?.name}</span>
            <span className="flex items-center gap-0.5 text-amber-500 font-semibold shrink-0">
              <Star className="w-3 h-3 fill-amber-400" />
              {product.rating_avg.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="font-semibold text-sm text-gray-900 hover:text-[#F58220] line-clamp-2 leading-snug"
          >
            {product.name}
          </Link>
          {product.name_bn && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{product.name_bn}</p>
          )}

          {/* Variant Pills */}
          {product.variants.length > 1 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {product.variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                    idx === selectedIdx
                      ? "border-[#F58220] bg-orange-50 text-[#F58220]"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <div>
            <span className="text-base font-bold text-[#F58220]">
              {formatBDT(activeVariant.price_paisa)}
            </span>
            {activeVariant.compare_at_price_paisa && (
              <span className="ml-1.5 text-xs text-gray-400 line-through">
                {formatBDT(activeVariant.compare_at_price_paisa)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={activeVariant.stock_qty <= 0}
            onClick={() =>
              addItem({
                productId: product.id,
                variantId: activeVariant.id,
                slug: product.slug,
                name: product.name,
                variantName: activeVariant.name,
                sku: activeVariant.sku,
                pricePaisa: activeVariant.price_paisa,
                compareAtPricePaisa: activeVariant.compare_at_price_paisa,
                imageUrl: primaryImage,
                maxStock: activeVariant.stock_qty,
              })
            }
            className="px-3 py-1.5 rounded-lg bg-[#F58220] hover:bg-[#df6f10] disabled:bg-gray-300 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {activeVariant.stock_qty > 0 ? "Add" : "Out"}
          </button>
        </div>
      </div>
    </div>
  );
}
