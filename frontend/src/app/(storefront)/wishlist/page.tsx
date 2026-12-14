"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const wishlistIds = useStore((s) => s.wishlistIds);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    apiFetch<{ data: Product[] }>("/products?per_page=48")
      .then((res) => setProducts(res.data.filter((p) => wishlistIds.includes(p.id))))
      .catch(() => {});
  }, [wishlistIds]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Heart className="w-5 h-5 text-[#F58220] fill-[#F58220]" />
        <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
      </div>

      {products.length === 0 ? (
        <div className="py-16 text-center text-gray-500 text-sm">
          Your wishlist is empty.{" "}
          <Link href="/" className="text-[#F58220] font-semibold hover:underline">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
