"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Minus, SlidersHorizontal } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatBDT } from "@/lib/api";
import { AddToCartButton } from "./AddToCartButton";

const BRAND_FILTERS = ["GhorerBazar", "Glarvest", "Honeyraj", "Khejuri", "Shosti food"];
const FLAG_FILTERS = ["Best Selling", "Free Delivery", "New Arrival", "PRE ORDER"];

export function CollectionView({
  title,
  basePath,
  products,
  total,
  currentPage,
  lastPage,
  initialSort,
  initialPerPage = 20,
}: {
  title: string;
  basePath: string;
  products: Product[];
  total: number;
  currentPage: number;
  lastPage: number;
  initialSort: string;
  initialPerPage?: number;
}) {
  const router = useRouter();

  const [maxPriceBdt, setMaxPriceBdt] = useState(4500);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedFlags, setSelectedFlags] = useState<string[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const toggleItem = (list: string[], setter: (v: string[]) => void, value: string) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const priceBdt = (p.variants[0]?.price_paisa ?? 0) / 100;
      if (priceBdt > maxPriceBdt) return false;
      if (selectedFlags.length > 0) {
        const badge = (p.badge || "").toLowerCase();
        const matchesFlag = selectedFlags.some((f) => badge.includes(f.toLowerCase()));
        if (!matchesFlag) return false;
      }
      if (selectedBrands.length > 0) {
        const text = `${p.name} ${p.short_description || ""}`.toLowerCase();
        const matchesBrand = selectedBrands.some((b) =>
          text.includes(b.toLowerCase().replace(" food", ""))
        );
        if (!matchesBrand) return false;
      }
      return true;
    });
  }, [products, maxPriceBdt, selectedBrands, selectedFlags]);

  const handleSortChange = (nextSort: string) => {
    const sep = basePath.includes("?") ? "&" : "?";
    router.push(`${basePath}${sep}sort=${nextSort}&per_page=${initialPerPage}&page=1`);
  };

  const handlePerPageChange = (nextPerPage: number) => {
    const sep = basePath.includes("?") ? "&" : "?";
    router.push(`${basePath}${sep}sort=${initialSort}&per_page=${nextPerPage}&page=1`);
  };

  const goToPage = (pageNum: number) => {
    const sep = basePath.includes("?") ? "&" : "?";
    router.push(`${basePath}${sep}sort=${initialSort}&per_page=${initialPerPage}&page=${pageNum}`);
  };

  const startResult = filteredProducts.length === 0 ? 0 : (currentPage - 1) * initialPerPage + 1;
  const endResult = (currentPage - 1) * initialPerPage + filteredProducts.length;

  const FilterSidebar = (
    <div className="space-y-4">
      {/* PRICE RANGE */}
      <div className="bg-white rounded-xl border border-gray-200/80 p-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-gray-800 border-b-2 border-[#F58220] pb-1 -mb-2.5">
            PRICE RANGE
          </span>
          <Minus className="w-3.5 h-3.5 text-gray-400" />
        </div>
        <div className="flex items-center justify-between text-xs font-medium text-gray-700 mb-2">
          <span>৳0</span>
          <span>৳{maxPriceBdt.toLocaleString("en-BD")}</span>
        </div>
        <input
          type="range"
          min={100}
          max={4500}
          step={50}
          value={maxPriceBdt}
          onChange={(e) => setMaxPriceBdt(Number(e.target.value))}
          className="w-full accent-[#F58220] cursor-pointer"
        />
      </div>

      {/* BRANDS */}
      <div className="bg-white rounded-xl border border-gray-200/80 p-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-gray-800 border-b-2 border-[#F58220] pb-1 -mb-2.5">
            BRANDS
          </span>
          <Minus className="w-3.5 h-3.5 text-gray-400" />
        </div>
        <div className="space-y-2">
          {BRAND_FILTERS.map((brand) => (
            <label key={brand} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleItem(selectedBrands, setSelectedBrands, brand)}
                className="rounded border-gray-300 accent-[#F58220]"
              />
              <span>{brand}</span>
            </label>
          ))}
        </div>
      </div>

      {/* PRODUCT FLAG */}
      <div className="bg-white rounded-xl border border-gray-200/80 p-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wide text-gray-800 border-b-2 border-[#F58220] pb-1 -mb-2.5">
            PRODUCT FLAG
          </span>
          <Minus className="w-3.5 h-3.5 text-gray-400" />
        </div>
        <div className="space-y-2">
          {FLAG_FILTERS.map((flag) => (
            <label key={flag} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedFlags.includes(flag)}
                onChange={() => toggleItem(selectedFlags, setSelectedFlags, flag)}
                className="rounded border-gray-300 accent-[#F58220]"
              />
              <span>{flag}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-[#FDF8F4] min-h-[70vh]">
      <div className="max-w-[1320px] mx-auto px-4 py-6">
        {/* Title & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h1>
          <nav className="text-xs text-gray-500">
            <Link href="/" className="hover:text-[#F58220]">Home</Link>{" "}
            <span className="mx-1">&gt;</span>{" "}
            <span className="text-gray-800 font-medium">{title}</span>
          </nav>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Left Sticky Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-[126px] lg:self-start">
            {FilterSidebar}
          </aside>

          {/* Right Product Area */}
          <div className="lg:col-span-9 space-y-4">
            {/* Sort & Mobile Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto lg:flex-1">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="lg:hidden px-3.5 py-2 rounded-md bg-white border border-[#F58220] text-xs font-bold uppercase tracking-wide text-[#F58220] flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#F58220]" />
                  FILTERS
                </button>
                <span className="hidden lg:inline text-xs font-medium text-gray-600">Sort By :</span>
                <select
                  value={initialSort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="px-3 py-2 rounded-md bg-white border border-gray-200 text-xs text-gray-700 focus:outline-none focus:border-[#F58220]"
                >
                  <option value="featured">Default Sorting</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="newest">Newest</option>
                </select>
                <select
                  value={initialPerPage}
                  onChange={(e) => handlePerPageChange(Number(e.target.value))}
                  aria-label="Items per page"
                  className="px-3 py-2 rounded-md bg-white border border-gray-200 text-xs text-gray-700 focus:outline-none focus:border-[#F58220] lg:ml-auto"
                >
                  <option value={20}>Default</option>
                  <option value={12}>Show 12</option>
                  <option value={20}>Show 20</option>
                  <option value={40}>Show 40</option>
                </select>
              </div>

              <span className="hidden lg:inline text-xs text-gray-500">
                Showing {startResult} - {endResult} of {total} results
              </span>
            </div>

            {/* Mobile Collapsible Filters */}
            {mobileFiltersOpen && <div className="lg:hidden">{FilterSidebar}</div>}

            {/* 4-Column Grid on PC, 2-Column on Phone (20 per page) */}
            {products.length === 0 ? (
              <div className="bg-white rounded-2xl border border-orange-100 p-10 sm:p-14 text-center shadow-2xs">
                <div className="w-16 h-16 rounded-full bg-orange-50 text-[#F58220] flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-8 h-8" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#0B2D2A] text-white text-[11px] font-bold uppercase tracking-wider mb-3">
                  Coming Soon
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                  {title} Products Coming Soon!
                </h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto mt-2">
                  We are carefully sourcing pure &amp; authentic {title} items for you. New products will appear here automatically as soon as they are added.
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <Link
                    href="/search"
                    className="px-6 py-2.5 rounded-lg bg-[#F58220] hover:bg-[#0B2D2A] text-white text-xs font-semibold transition-colors"
                  >
                    Browse Available Products
                  </Link>
                  <Link
                    href="/"
                    className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:border-[#F58220] hover:text-[#F58220] text-xs font-semibold transition-colors"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-12 text-center space-y-3">
                <p className="text-sm text-gray-500">
                  No products match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMaxPriceBdt(4500);
                    setSelectedBrands([]);
                    setSelectedFlags([]);
                  }}
                  className="px-4 py-2 rounded-lg border border-[#F58220] text-[#F58220] hover:bg-[#F58220] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredProducts.map((product) => {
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
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 20vw"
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
            )}

            {/* Pagination Controls */}
            {lastPage > 1 && (
              <div className="flex flex-col items-center gap-2 pt-4">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                    className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: lastPage }).map((_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        className={`w-8 h-8 rounded-full text-xs font-semibold cursor-pointer ${
                          p === currentPage
                            ? "bg-white border border-gray-300 text-gray-900 shadow-2xs"
                            : "text-gray-600 hover:bg-white"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={currentPage >= lastPage}
                    onClick={() => goToPage(currentPage + 1)}
                    className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Showing {startResult} - {endResult} of {total} results
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
