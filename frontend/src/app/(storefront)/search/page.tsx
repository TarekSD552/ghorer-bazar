import { CollectionView } from "@/components/storefront/CollectionView";
import { API_BASE_URL } from "@/lib/api";
import type { Product } from "@/lib/types";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string; per_page?: string }>;
}) {
  const { q = "", sort = "featured", page = "1", per_page = "20" } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const perPageNum = Math.min(48, Math.max(1, Number(per_page) || 20));

  let products: Product[] = [];
  let total = 0;
  let lastPage = 1;

  try {
    const res = await fetch(
      `${API_BASE_URL}/products?q=${encodeURIComponent(q)}&sort=${sort}&page=${pageNum}&per_page=${perPageNum}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const json = await res.json();
      products = json.data ?? [];
      total = json.total ?? products.length;
      lastPage = json.last_page ?? 1;
    }
  } catch {
    products = [];
  }

  return (
    <CollectionView
      title={q ? `Search: "${q}"` : "All Products"}
      basePath={q ? `/search?q=${encodeURIComponent(q)}` : "/search"}
      products={products}
      total={total}
      currentPage={pageNum}
      lastPage={lastPage}
      initialSort={sort}
      initialPerPage={perPageNum}
    />
  );
}
