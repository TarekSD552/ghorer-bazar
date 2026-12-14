import Link from "next/link";
import { notFound } from "next/navigation";
import { API_BASE_URL } from "@/lib/api";

interface CustomPage {
  id: number;
  title: string;
  slug: string;
  content: string;
  is_active: boolean;
}

export default async function StorefrontCustomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let pageData: CustomPage | undefined;
  try {
    const res = await fetch(`${API_BASE_URL}/settings`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      const pages: CustomPage[] = json.data?.custom_pages ?? [];
      pageData = pages.find((p) => p.slug === slug && p.is_active);
    }
  } catch {
    pageData = undefined;
  }

  if (!pageData) {
    notFound();
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 py-10">
      <div className="text-xs text-gray-500 mb-4 flex items-center gap-1.5">
        <Link href="/" className="hover:text-[#F58220]">
          Home
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">{pageData.title}</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2D2A]">{pageData.title}</h1>
        <div className="w-14 h-1 bg-[#F58220] rounded-full" />
        <div className="text-sm sm:text-base text-gray-700 leading-relaxed whitespace-pre-line pt-2">
          {pageData.content}
        </div>
      </div>
    </div>
  );
}
