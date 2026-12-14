import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { API_BASE_URL } from "@/lib/api";
import type { Product } from "@/lib/types";

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

async function getRelatedProducts(slug: string): Promise<Product[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/products?per_page=8`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return ((json.data ?? []) as Product[]).filter((p) => p.slug !== slug).slice(0, 5);
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.meta_title || product.name,
    description: product.meta_description || product.short_description || product.name,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, relatedProducts] = await Promise.all([
    getProduct(slug),
    getRelatedProducts(slug),
  ]);
  if (!product) notFound();

  const defaultVariant = product.variants[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description,
    sku: defaultVariant?.sku,
    offers: defaultVariant
      ? {
          "@type": "Offer",
          priceCurrency: "BDT",
          price: (defaultVariant.price_paisa / 100).toFixed(2),
          availability:
            defaultVariant.stock_qty > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        }
      : undefined,
  };

  return (
    <div className="bg-[#FDF8F4] min-h-screen">
      <div className="max-w-[1320px] mx-auto px-4 py-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <nav className="text-xs text-gray-500 mb-4">
          <Link href="/" className="hover:text-[#F58220]">Home</Link> &gt;{" "}
          {product.category && (
            <>
              <Link href={`/category/${product.category.slug}`} className="hover:text-[#F58220]">
                {product.category.name}
              </Link>{" "}
              &gt;{" "}
            </>
          )}
          <span className="text-gray-900 font-medium">{product.name}</span>
        </nav>

        <ProductDetailClient product={product} relatedProducts={relatedProducts} />
      </div>
    </div>
  );
}
