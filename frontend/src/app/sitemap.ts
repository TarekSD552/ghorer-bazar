import type { MetadataRoute } from "next";
import { API_BASE_URL } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/search`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
  ];

  try {
    const [catRes, prodRes] = await Promise.all([
      fetch(`${API_BASE_URL}/categories`, { signal: AbortSignal.timeout(5000) }),
      fetch(`${API_BASE_URL}/products?per_page=48`, { signal: AbortSignal.timeout(5000) }),
    ]);
    if (catRes.ok) {
      const cats: { data: Category[] } = await catRes.json();
      for (const c of cats.data ?? []) {
        entries.push({ url: `${baseUrl}/category/${c.slug}`, changeFrequency: "weekly", priority: 0.7 });
      }
    }
    if (prodRes.ok) {
      const prods: { data: Product[] } = await prodRes.json();
      for (const p of prods.data ?? []) {
        entries.push({ url: `${baseUrl}/products/${p.slug}`, changeFrequency: "weekly", priority: 0.8 });
      }
    }
  } catch {
    // Graceful fallback when API is offline during build
  }

  return entries;
}
