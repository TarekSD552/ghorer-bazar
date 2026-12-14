"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { apiFetch, formatBDT } from "@/lib/api";
import { AddToCartButton } from "./AddToCartButton";

export function JustForYouSection({
  initialProducts,
  title = "Just For You",
}: {
  initialProducts: Product[];
  title?: string;
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  if (products.length === 0) return null;

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await apiFetch<{ data: Product[]; next_page_url?: string | null }>(
        `/products?per_page=10&page=${nextPage}`
      );
      const nextItems = res.data ?? [];
      if (nextItems.length > 0) {
        setProducts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...nextItems.filter((p) => !seen.has(p.id))];
        });
        setPage(nextPage);
      }
      if (!res.next_page_url || nextItems.length === 0) {
        setHasMore(false);
      }
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section className="bg-[#FDF8F4] pb-12 pt-2">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Header Row */}
        <div className="relative flex items-center justify-between border-b border-gray-200 pb-2.5 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">{title}</h2>
            <span className="absolute left-0 -bottom-[1px] w-11 h-[3px] bg-[#F58220] rounded-full" />
          </div>

          <Link
            href="/search"
            className="flex items-center gap-1 text-xs font-semibold text-[#F58220] hover:text-[#df6f10] underline underline-offset-4"
          >
            <span>VIEW ALL PRODUCTS</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 5-Column Grid on PC, 2-Column on Mobile */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {products.map((product) => {
            const variant = product.variants[0];
            if (!variant) return null;

            const primaryImage =
              product.images[0]?.url || variant.image_url || "/images/hero-sobar-jonno-valo.jpg";

            const savePaisa =
              variant.compare_at_price_paisa &&
              variant.compare_at_price_paisa > variant.price_paisa
                ? variant.compare_at_price_paisa - variant.price_paisa
                : 0;
            const saveTk = Math.round(savePaisa / 100);
            const savePct =
              savePaisa > 0 && variant.compare_at_price_paisa
                ? Math.round((savePaisa / variant.compare_at_price_paisa) * 100)
                : 0;

            return (
              <div
                key={product.id}
                className="bg-white rounded-md border border-gray-200/80 hover:shadow-md transition-shadow p-3 flex flex-col justify-between relative"
              >
                {product.badge && (
                  <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded bg-[#F58220] text-white text-[10px] font-semibold">
                    {product.badge}
                  </span>
                )}
                {savePct > 0 && (
                  <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-[#16A34A] text-white text-[10px] font-semibold">
                    Save {savePct}%
                  </span>
                )}

                <Link
                  href={`/products/${product.slug}`}
                  className="relative w-full aspect-square mb-3 rounded overflow-hidden bg-white flex items-center justify-center"
                >
                  <Image
                    src={primaryImage}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
                    className="object-cover hover:scale-105 transition-transform duration-300"
                  />

                  {saveTk > 0 && (
                    <div className="absolute top-7 right-1 w-11 h-11 rounded-full bg-[#D91B24] text-white flex flex-col items-center justify-center leading-none shadow-sm">
                      <span className="text-xs font-extrabold">
                        {saveTk}
                        <span className="text-[9px] font-bold">tk</span>
                      </span>
                      <span className="text-[7px] font-bold uppercase mt-0.5">DISCOUNT</span>
                    </div>
                  )}
                </Link>

                <div className="space-y-2">
                  <Link
                    href={`/products/${product.slug}`}
                    className="block text-xs sm:text-[13px] font-medium text-gray-800 hover:text-[#F58220] line-clamp-2 min-h-[36px] leading-snug"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#F58220]">
                      {formatBDT(variant.price_paisa)}
                    </span>
                    {variant.compare_at_price_paisa && (
                      <span className="text-xs text-gray-400 line-through">
                        {formatBDT(variant.compare_at_price_paisa)}
                      </span>
                    )}
                  </div>

                  <AddToCartButton
                    item={{
                      productId: product.id,
                      variantId: variant.id,
                      slug: product.slug,
                      name: product.name,
                      variantName: variant.name,
                      sku: variant.sku,
                      pricePaisa: variant.price_paisa,
                      compareAtPricePaisa: variant.compare_at_price_paisa,
                      imageUrl: primaryImage,
                      maxStock: variant.stock_qty,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Centered LOAD MORE Pill Button */}
        {hasMore && (
          <div className="flex justify-center mt-7">
            <button
              type="button"
              disabled={loadingMore}
              onClick={handleLoadMore}
              className="px-7 py-2 rounded-full border border-[#F58220] text-[#F58220] hover:bg-[#F58220] hover:text-white disabled:opacity-50 text-xs font-semibold uppercase tracking-wide transition-colors cursor-pointer"
            >
              {loadingMore ? "Loading..." : "LOAD MORE"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
