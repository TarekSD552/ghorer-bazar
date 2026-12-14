"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, ShoppingCart } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBDT } from "@/lib/api";
import { useStore } from "@/store/useCartStore";
import { AddToCartButton } from "./AddToCartButton";

export function TopSellingProducts({
  products,
  title = "Top Selling Products",
}: {
  products: Product[];
  title?: string;
}) {
  const router = useRouter();
  const addItem = useStore((s) => s.addItem);
  const closeCart = useStore((s) => s.closeCart);

  const topFour = products.slice(0, 4);
  if (topFour.length === 0) return null;

  return (
    <section className="bg-[#FDF8F4] py-8">
      <div className="max-w-[1320px] mx-auto px-4">
        <h2 className="text-center text-xl sm:text-2xl font-bold text-gray-900 mb-6">
          {title}
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {topFour.map((product, index) => {
            const variant = product.variants[0];
            if (!variant) return null;

            const primaryImage =
              product.images[0]?.url || variant.image_url || "/images/hero-mustard-oil.jpg";

            const savePaisa =
              variant.compare_at_price_paisa &&
              variant.compare_at_price_paisa > variant.price_paisa
                ? variant.compare_at_price_paisa - variant.price_paisa
                : 0;
            const saveTk = Math.round(savePaisa / 100);
            const showBestSelling = index > 0 || product.badge === "Best Seller";

            const handleAddToCart = (e?: React.MouseEvent<HTMLButtonElement>) => {
              const rect = e?.currentTarget.getBoundingClientRect();
              addItem(
                {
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
                },
                1,
                rect
                  ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
                  : undefined
              );
            };

            const handleBuyNow = () => {
              handleAddToCart();
              closeCart();
              router.push("/checkout");
            };

            return (
              <div
                key={product.id}
                className="relative bg-white rounded-xl border border-gray-100 shadow-2xs hover:shadow-md transition-shadow flex flex-col md:flex-row overflow-hidden"
              >
                {/* Top-right Best Selling Badge */}
                {showBestSelling && (
                  <div className="absolute top-0 right-0 z-10 bg-[#E13238] text-white text-[10px] sm:text-[11px] font-semibold px-2 sm:px-2.5 py-0.5 rounded-bl-lg flex items-center gap-1">
                    <Flame className="w-3 h-3 fill-white" />
                    <span>Best Selling</span>
                  </div>
                )}

                {/* Left Product Image Box */}
                <Link
                  href={`/products/${product.slug}`}
                  className="relative w-full md:w-[44%] aspect-square md:aspect-auto md:min-h-[210px] bg-white p-3 flex items-center justify-center shrink-0"
                >
                  <div className="relative w-full h-full min-h-[130px] sm:min-h-[170px] rounded-lg overflow-hidden">
                    <Image
                      src={primaryImage}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 45vw, 24vw"
                      className="object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Red Circular Discount Badge */}
                  {saveTk > 0 && (
                    <div className="absolute top-2.5 right-2.5 md:top-3 md:right-3 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#D91B24] text-white flex flex-col items-center justify-center leading-none shadow-sm">
                      <span className="text-xs sm:text-sm font-extrabold">
                        {saveTk}
                        <span className="text-[9px] sm:text-[10px] font-bold">tk</span>
                      </span>
                      <span className="text-[7px] sm:text-[8px] font-bold uppercase tracking-tight mt-0.5">
                        DISCOUNT
                      </span>
                    </div>
                  )}
                </Link>

                {/* Right Product Details */}
                <div className="flex-1 p-3 sm:p-5 flex flex-col justify-center gap-2">
                  <Link
                    href={`/products/${product.slug}`}
                    className="text-xs sm:text-base font-medium text-gray-900 hover:text-[#F58220] line-clamp-2 leading-snug pr-4"
                  >
                    {product.name}
                  </Link>

                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm sm:text-lg font-bold text-[#F58220]">
                      {formatBDT(variant.price_paisa)}
                    </span>
                    {variant.compare_at_price_paisa && (
                      <span className="text-xs sm:text-sm text-gray-400 line-through">
                        {formatBDT(variant.compare_at_price_paisa)}
                      </span>
                    )}
                  </div>

                  {saveTk > 0 && (
                    <div>
                      <span className="inline-block bg-[#8CC63F] text-gray-900 text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-md">
                        Save ৳{saveTk}
                      </span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="pt-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex-1 sm:w-[130px] sm:flex-initial">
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

                    <button
                      type="button"
                      disabled={variant.stock_qty <= 0}
                      onClick={handleBuyNow}
                      className="hidden md:flex flex-1 sm:flex-initial px-3.5 py-2 rounded-md bg-[#F58220] hover:bg-[#0B2D2A] disabled:opacity-50 text-white text-[11px] sm:text-xs font-semibold items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      Buy now
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
