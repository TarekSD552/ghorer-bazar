import { CollectionView } from "@/components/storefront/CollectionView";
import { API_BASE_URL } from "@/lib/api";
import type { Product } from "@/lib/types";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string; per_page?: string }>;
}) {
  const { slug } = await params;
  const { sort = "featured", page = "1", per_page = "20" } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const perPageNum = Math.min(48, Math.max(1, Number(per_page) || 20));

  let products: Product[] = [];
  let total = 0;
  let lastPage = 1;

  try {
    const queryParam =
      slug === "offer-zone"
        ? `offer=1&sort=${sort}&page=${pageNum}`
        : slug === "certified"
          ? `certified=1&sort=${sort}&page=${pageNum}`
          : `category=${encodeURIComponent(slug)}&sort=${sort}&page=${pageNum}`;

    const res = await fetch(`${API_BASE_URL}/products?${queryParam}&per_page=${perPageNum}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      products = json.data ?? [];
      total = json.total ?? products.length;
      lastPage = json.last_page ?? 1;
    }
  } catch {
    products = [];
  }

  const title = slug
    .split("-")
    .map((w) => (w === "and" ? "&" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

  return (
    <CollectionView
      title={title}
      basePath={`/category/${slug}`}
      products={products}
      total={total}
      currentPage={pageNum}
      lastPage={lastPage}
      initialSort={sort}
      initialPerPage={perPageNum}
    />
  );
}
