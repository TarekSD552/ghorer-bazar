"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ShoppingCart,
  ShoppingBag,
  MessageCircle,
  Phone,
  Star,
  Minus,
  Plus,
  UploadCloud,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { apiFetch, formatBDT } from "@/lib/api";
import { useStore } from "@/store/useCartStore";
import { AddToCartButton } from "./AddToCartButton";

export function ProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: Product;
  relatedProducts?: Product[];
}) {
  const router = useRouter();
  const addItem = useStore((s) => s.addItem);
  const closeCart = useStore((s) => s.closeCart);
  const token = useStore((s) => s.token);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);

  // Review Form State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewImages, setReviewImages] = useState<{ file: File; previewUrl: string }[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 4 - reviewImages.length)
      .map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    if (valid.length > 0) {
      setReviewImages((prev) => [...prev, ...valid]);
    }
  };

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  if (!variant) return null;

  const galleryImages =
    product.images.length > 0
      ? product.images.map((i) => i.url)
      : [variant.image_url || "/images/hero-mustard-oil.jpg"];

  // Ensure at least 3 thumbnail slots if product only has 1 image so gallery looks full like screenshot
  const thumbnails =
    galleryImages.length >= 3
      ? galleryImages
      : [
          galleryImages[0],
          "/images/hero-sobar-jonno-valo.jpg",
          "/images/promo-khejuri-gurr.jpg",
        ];

  const activeImage = thumbnails[selectedImageIdx] ?? thumbnails[0];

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
        imageUrl: activeImage,
        maxStock: variant.stock_qty,
      },
      qty,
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

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    if (!token) {
      setReviewMsg("Please sign in first to submit a review.");
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/products/${product.slug}/reviews`, {
        method: "POST",
        token,
        body: JSON.stringify({ rating, comment }),
      });
      setComment("");
      setReviewMsg("Thank you! Your review has been submitted.");
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const reviews = product.reviews ?? [];

  return (
    <div className="space-y-6">
      {/* Main Product Hero Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Gallery (Thumbnails on left + Main Image on both mobile & desktop) */}
          <div className="lg:col-span-6 flex flex-row gap-2.5 sm:gap-3 items-start">
            {/* Vertical Thumbnails */}
            <div className="flex flex-col gap-1.5 sm:gap-2 w-12 sm:w-16 shrink-0">
              {thumbnails.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === selectedImageIdx
                      ? "border-[#F58220]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <Image src={src} alt={product.name} fill className="object-cover" />
                </button>
              ))}
            </div>

            {/* Main Image */}
            <div className="relative flex-1 aspect-square rounded-lg overflow-hidden border border-gray-100 bg-white">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                priority
                className="object-cover"
              />

              {saveTk > 0 && (
                <div className="absolute top-3 right-3 w-14 h-14 rounded-full bg-[#D91B24] text-white flex flex-col items-center justify-center leading-none shadow-md">
                  <span className="text-sm font-extrabold">
                    {saveTk}
                    <span className="text-[10px] font-bold">tk</span>
                  </span>
                  <span className="text-[8px] font-bold uppercase mt-0.5">DISCOUNT</span>
                </div>
              )}

              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setSelectedImageIdx((i) => (i - 1 + thumbnails.length) % thumbnails.length)
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white shadow flex items-center justify-center text-gray-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setSelectedImageIdx((i) => (i + 1) % thumbnails.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white shadow flex items-center justify-center text-gray-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Product Details & 2x2 Action Buttons */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                {product.name}
              </h1>
              {product.name_bn && (
                <p className="text-sm text-gray-500 mt-0.5">{product.name_bn}</p>
              )}
            </div>

            {/* Price + Save % */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-2xl font-extrabold text-[#F58220]">
                {formatBDT(variant.price_paisa, true)}
              </span>
              {variant.compare_at_price_paisa && (
                <span className="text-sm text-gray-400 line-through">
                  {formatBDT(variant.compare_at_price_paisa, true)}
                </span>
              )}
              {savePct > 0 && (
                <span className="px-2 py-0.5 rounded bg-[#16A34A] text-white text-[11px] font-bold">
                  Save {savePct}%
                </span>
              )}
            </div>

            {/* Live Stock Availability */}
            <div>
              {variant.stock_qty <= 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 text-red-600 border border-red-200 text-xs font-bold">
                  Out of Stock
                </span>
              ) : variant.stock_qty <= 10 ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                  Only {variant.stock_qty} left in stock!
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  &#10003; In Stock ({variant.stock_qty} available)
                </span>
              )}
            </div>

            {/* Variants */}
            {product.variants.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                      idx === selectedVariantIdx
                        ? "border-[#F58220] bg-orange-50 text-[#F58220]"
                        : "border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="flex items-center gap-4 pt-1">
              <span className="text-xs font-medium text-gray-600">Quantity :</span>
              <div className="flex items-center border border-gray-200 rounded-md h-9 bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-xs font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(variant.stock_qty || 1, q + 1))}
                  className="px-3 text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 2x2 Action Buttons Grid (on both mobile & desktop) */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                disabled={variant.stock_qty <= 0}
                onClick={(e) => handleAddToCart(e)}
                className="h-10 rounded-md bg-[#F58220] hover:bg-[#df6f10] disabled:opacity-50 text-white text-[11px] sm:text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 sm:gap-2 px-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                ADD TO CART
              </button>

              <button
                type="button"
                disabled={variant.stock_qty <= 0}
                onClick={handleBuyNow}
                className="h-10 rounded-md bg-[#0B2D2A] hover:bg-[#13443f] disabled:opacity-50 text-white text-[11px] sm:text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 sm:gap-2 px-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                BUY NOW
              </button>

              <a
                href={`https://wa.me/8801700000000?text=${encodeURIComponent(
                  `Assalamu Alaikum, I want to order: ${product.name} (${variant.name}) x${qty}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-md bg-[#22C55E] hover:bg-[#16A34A] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-2 px-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                Order On WhatsApp
              </a>

              <a
                href="tel:+8801700000000"
                className="h-10 rounded-md bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-2 px-2 transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                Call For Order
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description | Customer Reviews (scrolls smoothly to review section) */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() =>
            document.getElementById("product-description")?.scrollIntoView({ behavior: "smooth" })
          }
          className="px-4 py-2 rounded-md text-xs font-semibold border bg-white border-gray-300 text-gray-900 shadow-2xs cursor-pointer transition-colors"
        >
          Description
        </button>
        <button
          type="button"
          onClick={() =>
            document.getElementById("customer-reviews")?.scrollIntoView({ behavior: "smooth" })
          }
          className="px-4 py-2 rounded-md text-xs font-semibold border bg-white/80 border-gray-200 text-gray-700 hover:bg-white hover:border-[#F58220] hover:text-[#F58220] cursor-pointer transition-colors"
        >
          Customer Reviews ({reviews.length})
        </button>
      </div>

      {/* Description Details Card */}
      <div
        id="product-description"
        className="bg-white rounded-xl border border-gray-200/80 p-5 sm:p-7 space-y-5 text-sm text-gray-700 leading-relaxed scroll-mt-28"
      >
          <div>
            <h2 className="font-bold text-gray-900 text-base mb-2">Product Details</h2>
            <p>
              {product.description || product.short_description} — 100% pure, authentic, and
              hygienically packed by <strong>Ghorer Bazar</strong> for everyday family wellness.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-gray-900 mb-2">Key Features</h3>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li><strong>100% Natural &amp; Pure:</strong> Unheated, unpasteurized, and free from added sugars, syrups, or preservatives.</li>
              <li><strong>Authentic Sourcing:</strong> Directly sourced from trusted farms &amp; natural habitats across Bangladesh.</li>
              <li><strong>Lab-Tested Quality:</strong> Hygienically packed and quality verified before delivery.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-gray-900 mb-2">How to Use:</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="border border-gray-200 px-3 py-2 text-left font-bold">Purpose</th>
                    <th className="border border-gray-200 px-3 py-2 text-left font-bold">Recommended Usage</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-200 px-3 py-2 font-medium">Daily Wellness</td>
                    <td className="border border-gray-200 px-3 py-2">Enjoy as part of your daily balanced breakfast or cooking routine.</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-200 px-3 py-2 font-medium">Storage Instructions</td>
                    <td className="border border-gray-200 px-3 py-2">Keep in a cool, dry place away from direct sunlight with the lid tightly closed.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-gray-500">
            <strong>Country of Origin:</strong> Bangladesh
          </p>
      </div>

      {/* Rating Summary + Submit Your Review Card */}
      <div
        id="customer-reviews"
        className="bg-white rounded-xl border border-gray-200/80 p-5 sm:p-7 scroll-mt-28"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Rating Breakdown */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl font-extrabold text-gray-900">
                {product.rating_avg.toFixed(1)}
              </span>
              <div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(product.rating_avg)
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Average Rating ({product.rating_count} reviews)
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((starCount) => (
                <div key={starCount} className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="flex items-center gap-0.5 w-20">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < starCount ? "fill-amber-400 text-amber-400" : "text-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: starCount === 5 ? "78%" : starCount === 4 ? "18%" : "4%" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Submit Your Review Form */}
          <div className="lg:col-span-8">
            <h3 className="text-base font-bold text-gray-900 mb-1">Submit Your Review</h3>
            <p className="text-xs text-gray-500 mb-4">
              Your email address will not be published. Required fields are marked *
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Write your comment about the product
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write your review here..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#F58220]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Upload Images (Optional)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(true);
                  }}
                  onDragLeave={() => setIsDraggingFiles(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(false);
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  className={`border border-dashed rounded-lg p-5 text-center transition-colors cursor-pointer ${
                    isDraggingFiles
                      ? "border-[#F58220] bg-orange-50/50"
                      : "border-gray-300 bg-gray-50/50 hover:border-[#F58220]"
                  }`}
                >
                  <UploadCloud className="w-6 h-6 text-sky-500 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-gray-700">Drag &amp; Drop Images Here</p>
                  <p className="text-[11px] text-gray-400">or click to browse files (up to 4 images)</p>
                </div>

                {reviewImages.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 mt-3">
                    {reviewImages.map((img, idx) => (
                      <div
                        key={img.previewUrl}
                        className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200"
                      >
                        <img
                          src={img.previewUrl}
                          alt={`Review upload ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() =>
                            setReviewImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="w-full sm:w-64">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Your Rating
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-6 py-2.5 rounded-md bg-gray-800 hover:bg-[#0B2D2A] text-white text-xs font-bold uppercase tracking-wide cursor-pointer"
                >
                  {submittingReview ? "Submitting..." : "SUBMIT REVIEW"}
                </button>
              </div>
              {reviewMsg && <p className="text-xs text-[#F58220] font-medium">{reviewMsg}</p>}
            </form>
          </div>
        </div>
      </div>

      {/* Related Products (5-Card Grid) */}
      {relatedProducts.length > 0 && (
        <div className="pt-2">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2.5 mb-5">
            <h2 className="text-lg font-bold text-gray-900">Related Products</h2>
            <Link
              href="/search"
              className="flex items-center gap-1 text-xs font-semibold text-[#F58220] hover:underline"
            >
              <span>View All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {relatedProducts.slice(0, 5).map((rel) => {
              const relVar = rel.variants[0];
              if (!relVar) return null;
              const relImg =
                rel.images[0]?.url || relVar.image_url || "/images/hero-sobar-jonno-valo.jpg";
              return (
                <div
                  key={rel.id}
                  className="bg-white rounded-md border border-gray-200/80 hover:shadow-md transition-shadow p-3 flex flex-col justify-between"
                >
                  <Link
                    href={`/products/${rel.slug}`}
                    className="relative w-full aspect-square mb-3 rounded overflow-hidden bg-white"
                  >
                    <Image src={relImg} alt={rel.name} fill className="object-cover" />
                  </Link>
                  <div className="space-y-2">
                    <Link
                      href={`/products/${rel.slug}`}
                      className="block text-xs font-medium text-gray-800 hover:text-[#F58220] line-clamp-2 min-h-[34px]"
                    >
                      {rel.name}
                    </Link>
                    <p className="text-sm font-bold text-[#F58220]">
                      {formatBDT(relVar.price_paisa)}
                    </p>
                    <AddToCartButton
                      item={{
                        productId: rel.id,
                        variantId: relVar.id,
                        slug: rel.slug,
                        name: rel.name,
                        variantName: relVar.name,
                        sku: relVar.sku,
                        pricePaisa: relVar.price_paisa,
                        compareAtPricePaisa: relVar.compare_at_price_paisa,
                        imageUrl: relImg,
                        maxStock: relVar.stock_qty,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
