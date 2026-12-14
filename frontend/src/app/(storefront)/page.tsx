import Image from "next/image";
import { HeroSection } from "@/components/storefront/HeroSection";
import { FeaturedCategoriesSlider } from "@/components/storefront/FeaturedCategoriesSlider";
import { TopSellingProducts } from "@/components/storefront/TopSellingProducts";
import { OurBrandsSection } from "@/components/storefront/OurBrandsSection";
import { CategoryProductSlider } from "@/components/storefront/CategoryProductSlider";
import { ExclusiveComboDeals } from "@/components/storefront/ExclusiveComboDeals";
import { JustForYouSection } from "@/components/storefront/JustForYouSection";
import { CustomerReviewsSection } from "@/components/storefront/CustomerReviewsSection";
import { API_BASE_URL } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

interface CustomSectionItem {
  id: number;
  title: string;
  category_slug: string;
  position?: "top" | "after_top_selling" | "middle" | "bottom" | "after_just_for_you";
  is_active: boolean;
}

interface PublicSiteSettings {
  hero_banners?: { id: number; title: string; image_url: string; is_active: boolean }[];
  promo_banners?: { khejuri_gurr?: string; shosti_food?: string };
  home_sections?: {
    show_categories?: boolean;
    show_top_selling?: boolean;
    show_brands?: boolean;
    show_combos?: boolean;
    show_just_for_you?: boolean;
    show_reviews?: boolean;
    show_honey?: boolean;
    show_dates?: boolean;
    show_cooking?: boolean;
  };
  section_titles?: {
    categories?: string;
    top_selling?: string;
    brands?: string;
    combos?: string;
    just_for_you?: string;
    honey?: string;
    dates?: string;
    cooking?: string;
  };
  custom_sections?: CustomSectionItem[];
}

async function getHomeData(): Promise<{
  categories: Category[];
  topProducts: Product[];
  honeyProducts: Product[];
  comboProducts: Product[];
  datesProducts: Product[];
  cookingProducts: Product[];
  certifiedProducts: Product[];
  justForYouProducts: Product[];
  customSectionProducts: Record<number, Product[]>;
  siteSettings: PublicSiteSettings;
}> {
  try {
    const [catRes, prodRes, honeyRes, comboRes, datesRes, cookingRes, certRes, jfyRes, settingsRes] =
      await Promise.all([
        fetch(`${API_BASE_URL}/categories`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?featured=1&per_page=4`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?category=honey&per_page=10`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?category=combos&per_page=10`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?category=dates&per_page=10`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?category=spices&per_page=10`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?category=certified&per_page=10`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/products?per_page=10&page=1`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/settings`, { cache: "no-store" }),
      ]);
    const catJson = catRes.ok ? await catRes.json() : { data: [] };
    const prodJson = prodRes.ok ? await prodRes.json() : { data: [] };
    const honeyJson = honeyRes.ok ? await honeyRes.json() : { data: [] };
    const comboJson = comboRes.ok ? await comboRes.json() : { data: [] };
    const datesJson = datesRes.ok ? await datesRes.json() : { data: [] };
    const cookingJson = cookingRes.ok ? await cookingRes.json() : { data: [] };
    const certJson = certRes.ok ? await certRes.json() : { data: [] };
    const jfyJson = jfyRes.ok ? await jfyRes.json() : { data: [] };
    const settingsJson = settingsRes.ok ? await settingsRes.json() : { data: {} };
    const siteSettings: PublicSiteSettings = settingsJson.data ?? {};

    const customSectionProducts: Record<number, Product[]> = {};
    const activeCustom = (siteSettings.custom_sections ?? []).filter((s) => s.is_active);
    if (activeCustom.length > 0) {
      await Promise.all(
        activeCustom.map(async (sec) => {
          try {
            const url =
              sec.category_slug && sec.category_slug !== "all"
                ? `${API_BASE_URL}/products?category=${encodeURIComponent(sec.category_slug)}&per_page=10`
                : `${API_BASE_URL}/products?per_page=10`;
            const r = await fetch(url, { cache: "no-store" });
            const j = r.ok ? await r.json() : { data: [] };
            customSectionProducts[sec.id] = j.data ?? [];
          } catch {
            customSectionProducts[sec.id] = [];
          }
        })
      );
    }

    return {
      categories: catJson.data ?? [],
      topProducts: prodJson.data ?? [],
      honeyProducts: honeyJson.data ?? [],
      comboProducts: comboJson.data ?? [],
      datesProducts: datesJson.data ?? [],
      cookingProducts: cookingJson.data ?? [],
      certifiedProducts: certJson.data ?? [],
      justForYouProducts: jfyJson.data ?? [],
      customSectionProducts,
      siteSettings,
    };
  } catch {
    return {
      categories: [],
      topProducts: [],
      honeyProducts: [],
      comboProducts: [],
      datesProducts: [],
      cookingProducts: [],
      certifiedProducts: [],
      justForYouProducts: [],
      customSectionProducts: {},
      siteSettings: {},
    };
  }
}

export default async function HomePage() {
  const {
    categories,
    topProducts,
    honeyProducts,
    comboProducts,
    datesProducts,
    cookingProducts,
    certifiedProducts,
    justForYouProducts,
    customSectionProducts,
    siteSettings,
  } = await getHomeData();

  const sections = siteSettings.home_sections ?? {};
  const titles = siteSettings.section_titles ?? {};

  const renderCustomSections = (
    pos: NonNullable<CustomSectionItem["position"]>
  ) =>
    (siteSettings.custom_sections ?? [])
      .filter(
        (sec) =>
          sec.is_active &&
          (sec.position || "bottom") === pos &&
          (customSectionProducts[sec.id] ?? []).length > 0
      )
      .map((sec) => (
        <CategoryProductSlider
          key={sec.id}
          title={sec.title}
          viewAllHref={
            sec.category_slug && sec.category_slug !== "all"
              ? `/category/${sec.category_slug}`
              : "/search"
          }
          products={customSectionProducts[sec.id] ?? []}
        />
      ));

  return (
    <div>
      {/* Exact Hero Section matching Ghorer Bazar Screenshot */}
      <HeroSection
        banners={siteSettings.hero_banners}
        promoBannerUrl={siteSettings.promo_banners?.khejuri_gurr}
      />

      {/* Featured Categories Horizontal Slider (Directly Below Banner) */}
      {sections.show_categories !== false && (
        <FeaturedCategoriesSlider
          categories={categories}
          title={titles.categories || "Featured Categories"}
        />
      )}

      {renderCustomSections("top")}

      {/* Top Selling Products (4 products: 2x2 on PC & 2x2 on Mobile) */}
      {sections.show_top_selling !== false && (
        <TopSellingProducts
          products={topProducts}
          title={titles.top_selling || "Top Selling Products"}
        />
      )}

      {renderCustomSections("after_top_selling")}

      {/* Our Brands Slider (2 per view on Phone, 4 per view on PC) */}
      {sections.show_brands !== false && (
        <OurBrandsSection title={titles.brands || "Our Brands"} />
      )}

      {/* All Natural Honey 5-Card Slider */}
      {sections.show_honey !== false && (
        <CategoryProductSlider
          title={titles.honey || "All Natural Honey"}
          viewAllHref="/category/honey"
          products={honeyProducts}
        />
      )}

      {/* Exclusive Combo Deals 5-Card Slider */}
      {sections.show_combos !== false && (
        <ExclusiveComboDeals
          products={comboProducts}
          title={titles.combos || "Exclusive Combo Deals"}
        />
      )}

      {renderCustomSections("middle")}

      {/* Premium Dates 5-Card Slider */}
      {sections.show_dates !== false && (
        <CategoryProductSlider
          title={titles.dates || "Premium Dates"}
          viewAllHref="/category/dates"
          products={datesProducts}
        />
      )}

      {/* Full-Width Shosti Food Promotional Banner */}
      <section className="bg-[#FDF8F4] pb-8 pt-2">
        <div className="max-w-[1320px] mx-auto px-4">
          <div className="relative w-full aspect-[16/4.4] sm:aspect-[16/3.9] rounded-md overflow-hidden shadow-2xs">
            <Image
              src="/images/banner-shosti-food.jpg"
              alt="স্বস্তি ফুড — খাবারে স্বাদ এবং প্রশান্তি"
              fill
              sizes="(max-width: 1320px) 100vw, 1320px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Cooking Essentials 5-Card Slider */}
      {sections.show_cooking !== false && (
        <CategoryProductSlider
          title={titles.cooking || "Cooking Essentials"}
          viewAllHref="/category/spices"
          products={
          cookingProducts.length > 0
            ? cookingProducts
            : [
                {
                  id: 901,
                  category_id: 7,
                  name: "Kala Bhuna Masala-250gm",
                  name_bn: "কালা ভুনা মসলা ২৫০ গ্রাম",
                  slug: "kala-bhuna-masala-250gm",
                  short_description: "Authentic Chattogram style Kala Bhuna spice mix 250gm.",
                  description: null,
                  badge: "Offered Items",
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.9,
                  rating_count: 84,
                  variants: [
                    {
                      id: 901,
                      product_id: 901,
                      sku: "GB-SP-KBM250",
                      name: "250gm Jar",
                      price_paisa: 75000,
                      compare_at_price_paisa: null,
                      stock_qty: 70,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 901, product_id: 901, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Kala Bhuna Masala-250gm", sort_order: 0, is_primary: true }],
                },
                {
                  id: 902,
                  category_id: 7,
                  name: "Cumin (Jira) Powder 500gm",
                  name_bn: "জিরা গুঁড়া ৫০০ গ্রাম",
                  slug: "cumin-jira-powder-500gm",
                  short_description: "100% pure aromatic roasted cumin powder 500gm.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.86,
                  rating_count: 92,
                  variants: [
                    {
                      id: 902,
                      product_id: 902,
                      sku: "GB-SP-JIRA500",
                      name: "500gm Jar",
                      price_paisa: 88000,
                      compare_at_price_paisa: null,
                      stock_qty: 85,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 902, product_id: 902, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Cumin (Jira) Powder 500gm", sort_order: 0, is_primary: true }],
                },
                {
                  id: 903,
                  category_id: 7,
                  name: "Deshi Mustard Oil 5 liter",
                  name_bn: "দেশি সরিষার তেল ৫ লিটার",
                  slug: "deshi-mustard-oil-5-liter",
                  short_description: "Cold-pressed pure Deshi Mustard Oil 5 liter family jar.",
                  description: null,
                  badge: "Best Selling",
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.95,
                  rating_count: 310,
                  variants: [
                    {
                      id: 903,
                      product_id: 903,
                      sku: "GB-SP-MO5L",
                      name: "5 Litre",
                      price_paisa: 170000,
                      compare_at_price_paisa: 180000,
                      stock_qty: 65,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 903, product_id: 903, url: "/images/hero-mustard-oil.jpg", alt_text: "Deshi Mustard Oil 5 liter", sort_order: 0, is_primary: true }],
                },
                {
                  id: 904,
                  category_id: 7,
                  name: "Shahi Masala Combo",
                  name_bn: "শাহী মসলা কম্বো",
                  slug: "shahi-masala-combo",
                  short_description: "Complete 5-jar Shahi Masala spice combo pack.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.88,
                  rating_count: 73,
                  variants: [
                    {
                      id: 904,
                      product_id: 904,
                      sku: "GB-SP-SHAHI",
                      name: "5 Jar Combo",
                      price_paisa: 170000,
                      compare_at_price_paisa: null,
                      stock_qty: 40,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 904, product_id: 904, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Shahi Masala Combo", sort_order: 0, is_primary: true }],
                },
                {
                  id: 905,
                  category_id: 7,
                  name: "Masoor Dal 1 Kg",
                  name_bn: "দেশি মসুর ডাল ১ কেজি",
                  slug: "masoor-dal-1-kg",
                  short_description: "Clean, stone-free Deshi Masoor Dal 1 Kg pack.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.82,
                  rating_count: 140,
                  variants: [
                    {
                      id: 905,
                      product_id: 905,
                      sku: "GB-SP-DAL1K",
                      name: "1 Kg Pack",
                      price_paisa: 18500,
                      compare_at_price_paisa: null,
                      stock_qty: 150,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 905, product_id: 905, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Masoor Dal 1 Kg", sort_order: 0, is_primary: true }],
                },
              ]
        }
      />
      )}

      {/* Organic Certified 5-Card Slider */}
      <CategoryProductSlider
        title="Organic Certified"
        viewAllHref="/category/certified"
        products={
          certifiedProducts.length > 0
            ? certifiedProducts
            : [
                {
                  id: 911,
                  category_id: 12,
                  name: "Discovery Organic Apple Cider Vinegar 250ml",
                  name_bn: "ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ২৫০ মিলি",
                  slug: "discovery-organic-apple-cider-vinegar-250ml",
                  short_description: "Raw unfiltered organic apple cider vinegar with the mother (250ml).",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.88,
                  rating_count: 64,
                  variants: [
                    {
                      id: 911,
                      product_id: 911,
                      sku: "GB-ORG-ACV250",
                      name: "250ml Bottle",
                      price_paisa: 52000,
                      compare_at_price_paisa: null,
                      stock_qty: 80,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 911, product_id: 911, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Discovery Organic Apple Cider Vinegar 250ml", sort_order: 0, is_primary: true }],
                },
                {
                  id: 912,
                  category_id: 12,
                  name: "Karkuma Organic Apple Cider Vinegar (480ml)",
                  name_bn: "কারকুমা অর্গানিক অ্যাপল সিডার ভিনেগার ৪৮০ মিলি",
                  slug: "karkuma-organic-apple-cider-vinegar-480ml",
                  short_description: "USDA Organic certified Karkuma Apple Cider Vinegar 480ml.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.92,
                  rating_count: 112,
                  variants: [
                    {
                      id: 912,
                      product_id: 912,
                      sku: "GB-ORG-KACV480",
                      name: "480ml Bottle",
                      price_paisa: 90000,
                      compare_at_price_paisa: null,
                      stock_qty: 65,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 912, product_id: 912, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Karkuma Organic Apple Cider Vinegar (480ml)", sort_order: 0, is_primary: true }],
                },
                {
                  id: 913,
                  category_id: 12,
                  name: "Discovery Organic Apple Cider Vinegar 1 litter",
                  name_bn: "ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ১ লিটার",
                  slug: "discovery-organic-apple-cider-vinegar-1-liter",
                  short_description: "Family size 1 liter raw organic apple cider vinegar.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.9,
                  rating_count: 78,
                  variants: [
                    {
                      id: 913,
                      product_id: 913,
                      sku: "GB-ORG-ACV1L",
                      name: "1 Litre Bottle",
                      price_paisa: 139500,
                      compare_at_price_paisa: null,
                      stock_qty: 50,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 913, product_id: 913, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Discovery Organic Apple Cider Vinegar 1 litter", sort_order: 0, is_primary: true }],
                },
                {
                  id: 914,
                  category_id: 12,
                  name: "Discovery Organic Apple Cider Vinegar (500ml)",
                  name_bn: "ডিসকভারি অর্গানিক অ্যাপল সিডার ভিনেগার ৫০০ মিলি",
                  slug: "discovery-organic-apple-cider-vinegar-500ml",
                  short_description: "Organic apple cider vinegar with mother 500ml bottle.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.85,
                  rating_count: 90,
                  variants: [
                    {
                      id: 914,
                      product_id: 914,
                      sku: "GB-ORG-ACV500",
                      name: "500ml Bottle",
                      price_paisa: 79500,
                      compare_at_price_paisa: null,
                      stock_qty: 75,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 914, product_id: 914, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Discovery Organic Apple Cider Vinegar (500ml)", sort_order: 0, is_primary: true }],
                },
                {
                  id: 915,
                  category_id: 12,
                  name: "Karkuma Immune Plus (120 capsule)",
                  name_bn: "কারকুমা ইমিউন প্লাস (১২০ ক্যাপসুল)",
                  slug: "karkuma-immune-plus-120-capsule",
                  short_description: "Organic herbal immunity booster 120 capsules.",
                  description: null,
                  badge: null,
                  is_featured: false,
                  is_certified: true,
                  is_active: true,
                  rating_avg: 4.91,
                  rating_count: 56,
                  variants: [
                    {
                      id: 915,
                      product_id: 915,
                      sku: "GB-ORG-KIP120",
                      name: "120 Capsules",
                      price_paisa: 85000,
                      compare_at_price_paisa: null,
                      stock_qty: 45,
                      reserved_qty: 0,
                      image_url: null,
                      is_default: true,
                      is_active: true,
                    },
                  ],
                  images: [{ id: 915, product_id: 915, url: "/images/hero-sobar-jonno-valo.jpg", alt_text: "Karkuma Immune Plus (120 capsule)", sort_order: 0, is_primary: true }],
                },
              ]
        }
      />

      {renderCustomSections("bottom")}

      {/* Just For You 5-Column Grid with LOAD MORE */}
      {sections.show_just_for_you !== false && (
        <JustForYouSection
          initialProducts={justForYouProducts}
          title={titles.just_for_you || "Just For You"}
        />
      )}

      {renderCustomSections("after_just_for_you")}

      {/* Customer Reviews Slider (3 cards on PC, 1 on Mobile) */}
      {sections.show_reviews !== false && <CustomerReviewsSection />}
    </div>
  );
}
