"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  MapPin,
  User,
  Heart,
  ShoppingCart,
  Menu,
  ChevronDown,
  ChevronRight,
  X,
  ShieldCheck,
  Package,
  LogOut,
} from "lucide-react";
import { useStore } from "@/store/useCartStore";
import type { Category } from "@/lib/types";

const FALLBACK_CATEGORIES: { name: string; slug: string; has_dropdown: boolean }[] = [
  { name: "Offer Zone", slug: "offer-zone", has_dropdown: false },
  { name: "Combos", slug: "combos", has_dropdown: false },
  { name: "Honey", slug: "honey", has_dropdown: true },
  { name: "Oil & Ghee", slug: "oil-and-ghee", has_dropdown: false },
  { name: "Gurr", slug: "gurr", has_dropdown: false },
  { name: "Dates", slug: "dates", has_dropdown: true },
  { name: "Spices", slug: "spices", has_dropdown: true },
  { name: "Nuts & Seeds", slug: "nuts-and-seeds", has_dropdown: true },
  { name: "Beverage", slug: "beverage", has_dropdown: true },
  { name: "Rice", slug: "rice", has_dropdown: false },
  { name: "Flours & Lentils", slug: "flours-and-lentils", has_dropdown: true },
  { name: "Certified", slug: "certified", has_dropdown: false },
  { name: "Pickle", slug: "pickle", has_dropdown: false },
];

const DROPDOWN_ITEMS: Record<string, { label: string; href: string }[]> = {
  honey: [
    { label: "Sundarban Honey", href: "/search?q=Sundarban" },
    { label: "Black Seed Honey", href: "/search?q=Black+Seed+Honey" },
    { label: "Lychee Flower Honey", href: "/search?q=Lychee+Flower+Honey" },
    { label: "African Organic Honey", href: "/category/honey" },
    { label: "Sidr Honey", href: "/category/honey" },
    { label: "Honeycomb", href: "/search?q=comb" },
    { label: "Sachet Box", href: "/search?q=Sachet" },
  ],
  dates: [
    { label: "Safawi/kalmi", href: "/search?q=Safawi" },
    { label: "Medjool", href: "/search?q=Medjool" },
    { label: "Sukkari", href: "/category/dates" },
    { label: "Ajwa", href: "/search?q=Ajwa" },
    { label: "Mabroom", href: "/category/dates" },
  ],
  spices: [
    { label: "Whole Spices", href: "/category/spices" },
    { label: "Basic Spices", href: "/category/spices" },
    { label: "Mixed Spices", href: "/category/spices" },
  ],
  "nuts-and-seeds": [
    { label: "Nuts", href: "/category/nuts-and-seeds" },
    { label: "Seeds", href: "/category/nuts-and-seeds" },
    { label: "Dry Fruits", href: "/category/nuts-and-seeds" },
  ],
  beverage: [
    { label: "Tea", href: "/category/beverage" },
    { label: "Coffee", href: "/category/beverage" },
  ],
  "flours-and-lentils": [
    { label: "Flours", href: "/category/flours-and-lentils" },
    { label: "Lentils", href: "/category/flours-and-lentils" },
  ],
};

export interface HeaderNavMenu {
  id?: number;
  label: string;
  href: string;
  slug: string;
  parent_id?: number | null;
  sort_order?: number;
  is_active?: boolean;
  has_dropdown?: boolean;
}

export function Header({
  categories,
  navMenus,
  logoUrl = "/images/logo.png",
  siteName = "Ghorer Bazar",
}: {
  categories?: Category[];
  navMenus?: HeaderNavMenu[];
  logoUrl?: string;
  siteName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const SEARCH_PHRASES = [
    "Search in...",
    "Search Mustard Oil...",
    "Search Khejuri Gurr...",
    "Search Sundarbans Honey...",
  ];
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [searchCharIdx, setSearchCharIdx] = useState(0);
  const [searchDeleting, setSearchDeleting] = useState(false);

  useEffect(() => {
    if (query.length > 0) return;
    const currentPhrase = SEARCH_PHRASES[phraseIdx];
    const delay = searchDeleting
      ? 45
      : searchCharIdx === currentPhrase.length
        ? 1100
        : 85;
    const timer = setTimeout(() => {
      if (!searchDeleting) {
        if (searchCharIdx < currentPhrase.length) {
          setSearchCharIdx((c) => c + 1);
        } else {
          setSearchDeleting(true);
        }
      } else {
        if (searchCharIdx > 0) {
          setSearchCharIdx((c) => c - 1);
        } else {
          setSearchDeleting(false);
          setPhraseIdx((i) => (i + 1) % SEARCH_PHRASES.length);
        }
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [query, phraseIdx, searchCharIdx, searchDeleting]);

  const animatedSearchPlaceholder = `${SEARCH_PHRASES[phraseIdx].slice(0, searchCharIdx)}|`;

  const items = useStore((s) => s.items);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const user = useStore((s) => s.user);
  const openCart = useStore((s) => s.openCart);
  const logout = useStore((s) => s.logout);

  useEffect(() => {
    setMounted(true);
    const handler = () => setMoreOpen(true);
    window.addEventListener("gb:open-mobile-menu", handler);
    return () => window.removeEventListener("gb:open-mobile-menu", handler);
  }, []);

  const totalCount = mounted ? items.reduce((acc, i) => acc + i.quantity, 0) : 0;
  const wishlistCount = mounted ? wishlistIds.length : 0;
  const isAdmin =
    mounted &&
    user?.roles?.some((r) => ["super-admin", "store-manager", "order-operator"].includes(r));

  const activeNavMenus = (navMenus ?? [])
    .filter((m) => m.is_active !== false)
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const navItems: {
    id?: number;
    name: string;
    slug: string;
    href: string;
    has_dropdown: boolean;
    children?: { label: string; href: string }[];
  }[] =
    activeNavMenus.length > 0
      ? activeNavMenus
          .filter((m) => !m.parent_id)
          .map((m) => {
            const dynamicChildren = activeNavMenus
              .filter((child) => child.parent_id && child.parent_id === m.id)
              .map((child) => ({ label: child.label, href: child.href }));
            const slug = m.slug || m.href.replace(/^\/(category|page)\//, "");
            const fallbackChildren = DROPDOWN_ITEMS[slug];
            const combinedChildren =
              dynamicChildren.length > 0 ? dynamicChildren : fallbackChildren;
            return {
              id: m.id,
              name: m.label,
              slug,
              href: m.href,
              has_dropdown: Boolean(m.has_dropdown || (combinedChildren && combinedChildren.length > 0)),
              children: combinedChildren,
            };
          })
      : (categories && categories.length > 0 ? categories : FALLBACK_CATEGORIES)
          .filter((cat) => cat.slug !== "tabaya")
          .map((cat) => ({
            name: cat.name,
            slug: cat.slug,
            href: `/category/${cat.slug}`,
            has_dropdown: Boolean(cat.has_dropdown),
            children: DROPDOWN_ITEMS[cat.slug],
          }));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-xs">
      {/* Mobile Top Bar (Left Menu, Center Logo, Right Cart matching mobile screenshot) */}
      <div className="md:hidden px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label="Open menu"
          className="p-1 text-gray-800 hover:text-[#F58220] cursor-pointer"
        >
          <Menu className="w-6 h-6" strokeWidth={1.8} />
        </button>

        <Link href="/" className="flex items-center">
          <Image
            src={logoUrl}
            alt={siteName}
            width={126}
            height={44}
            priority
            className="h-9 w-auto object-contain"
          />
        </Link>

        <button
          type="button"
          onClick={openCart}
          aria-label="Open cart"
          className="relative p-1 text-gray-800 hover:text-[#F58220] cursor-pointer"
        >
          <ShoppingCart className="w-6 h-6" strokeWidth={1.8} />
          <span className="absolute -top-0.5 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F58220] text-white text-[10px] font-bold flex items-center justify-center">
            {totalCount}
          </span>
        </button>
      </div>

      {/* Desktop Top White Bar */}
      <div className="hidden md:flex max-w-[1320px] mx-auto px-4 h-[70px] items-center justify-between gap-4 lg:gap-8">
        {/* Brand Logo */}
        <Link href="/" className="shrink-0 flex items-center">
          <Image
            src={logoUrl}
            alt={siteName}
            width={142}
            height={52}
            priority
            className="h-11 w-auto object-contain"
          />
        </Link>

        {/* Centered Search Input */}
        <form
          onSubmit={handleSearch}
          className="flex flex-1 max-w-[460px] items-center bg-[#F3F4F6] rounded-md px-3.5 h-10 border border-transparent focus-within:border-[#F58220] focus-within:bg-white transition-colors"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={animatedSearchPlaceholder}
            aria-label="Search products"
            className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Submit search"
            className="text-gray-600 hover:text-[#F58220] transition-colors pl-2"
          >
            <Search className="w-4.5 h-4.5" strokeWidth={1.75} />
          </button>
        </form>

        {/* Right Action Icons */}
        <div className="flex items-center gap-6 shrink-0">
          <Link
            href="/track-order"
            className="flex flex-col items-center gap-0.5 text-gray-800 hover:text-[#F58220] transition-colors"
          >
            <MapPin className="w-5 h-5" strokeWidth={1.6} />
            <span className="text-[11px] font-medium whitespace-nowrap">Track Order</span>
          </Link>

          <Link
            href={mounted && user ? "/account" : "/auth"}
            className="flex flex-col items-center gap-0.5 text-gray-800 hover:text-[#F58220] transition-colors"
          >
            <User className="w-5 h-5" strokeWidth={1.6} />
            <span className="text-[11px] font-medium whitespace-nowrap">
              {mounted && user ? user.name.split(" ")[0] : "Sign In"}
            </span>
          </Link>

          <Link
            href="/wishlist"
            className="relative flex flex-col items-center gap-0.5 text-gray-800 hover:text-[#F58220] transition-colors"
          >
            <div className="relative">
              <Heart className="w-5 h-5" strokeWidth={1.6} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#F58220] text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium whitespace-nowrap">Wishlist</span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative flex flex-col items-center gap-0.5 text-gray-800 hover:text-[#F58220] transition-colors cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" strokeWidth={1.6} />
              <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F58220] text-white text-[10px] font-bold flex items-center justify-center">
                {totalCount}
              </span>
            </div>
            <span className="text-[11px] font-medium whitespace-nowrap">Cart</span>
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center gap-0.5 text-gray-800 hover:text-[#F58220] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" strokeWidth={1.6} />
            <span className="text-[11px] font-medium whitespace-nowrap">More</span>
          </button>
        </div>
      </div>

      {/* Dark Teal Navigation Bar (#0B2D2A) - Desktop Only */}
      <nav className="hidden md:block bg-[#0B2D2A] text-white">
        <div className="max-w-[1320px] mx-auto px-4">
          <ul className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[13px] font-medium py-0.5">
            {navItems.map((cat) => {
              const isActive = pathname === cat.href;
              const subItems = cat.children;
              return (
                <li key={`${cat.slug}-${cat.name}`} className="relative shrink-0 group py-2.5">
                  <Link
                    href={cat.href}
                    className={`flex items-center gap-1 transition-colors whitespace-nowrap ${
                      isActive ? "text-[#F58220] font-semibold" : "text-white/95 group-hover:text-[#F58220]"
                    }`}
                  >
                    <span>{cat.name}</span>
                    {(cat.has_dropdown || Boolean(subItems)) && (
                      <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                    )}
                  </Link>

                  {subItems && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full z-50 min-w-[200px] bg-white shadow-xl border border-gray-100 rounded-b-md py-1.5">
                      {subItems.map((sub) => (
                        <Link
                          key={sub.label}
                          href={sub.href}
                          className="block px-4 py-2 text-[13px] text-gray-700 hover:bg-[#F58220] hover:text-white transition-colors whitespace-nowrap"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Left-Sliding Mobile / More Menu Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <div className="fixed inset-0 z-50 flex justify-start">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 bg-black/45"
            />

            {/* Left Drawer */}
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="relative z-10 w-[82%] max-w-[320px] bg-white h-full shadow-2xl flex flex-col"
            >
              {/* Floating Close X outside top-right of drawer */}
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="absolute -right-10 top-3 w-8 h-8 flex items-center justify-center text-white hover:text-[#F58220] cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Top Orange Greeting Card */}
                <Link
                  href={mounted && user ? "/account" : "/auth"}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 bg-[#F58220] hover:bg-[#df6f10] text-white rounded-xl p-3.5 shadow-xs transition-colors"
                >
                  <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-500 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm leading-tight">
                      {mounted && user ? user.name : "Hello there!"}
                    </p>
                    <p className="text-xs text-white/90 mt-0.5">
                      {mounted && user ? "View Account" : "Signin"}
                    </p>
                  </div>
                </Link>

                {/* Category List Card */}
                <div className="bg-[#F8F9FA] rounded-xl divide-y divide-gray-200/80 overflow-hidden">
                  {navItems.map((cat) => {
                    const subItems = cat.children;
                    const isExpanded = expandedSlug === cat.slug;
                    return (
                      <div key={`${cat.slug}-${cat.name}`}>
                        <div className="flex items-center justify-between">
                          <Link
                            href={cat.href}
                            onClick={() => setMoreOpen(false)}
                            className="flex-1 px-4 py-3 text-[13px] font-medium text-gray-800 hover:text-[#F58220]"
                          >
                            {cat.name}
                          </Link>
                          {subItems && (
                            <button
                              type="button"
                              aria-label={`Toggle ${cat.name} subcategories`}
                              onClick={() =>
                                setExpandedSlug(isExpanded ? null : cat.slug)
                              }
                              className="px-3.5 py-3 text-gray-500 hover:text-[#F58220] cursor-pointer"
                            >
                              <ChevronRight
                                className={`w-4 h-4 transition-transform ${
                                  isExpanded ? "rotate-90 text-[#F58220]" : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>
                        {subItems && isExpanded && (
                          <div className="bg-white border-t border-gray-100 py-1">
                            {subItems.map((sub) => (
                              <Link
                                key={sub.label}
                                href={sub.href}
                                onClick={() => setMoreOpen(false)}
                                className="block pl-7 pr-4 py-2 text-xs text-gray-600 hover:bg-[#F58220] hover:text-white transition-colors"
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick Utility Links */}
                <div className="space-y-1.5 pt-1 text-sm">
                  <Link
                    href="/track-order"
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-orange-50 text-gray-800 text-xs font-medium"
                  >
                    <Package className="w-4 h-4 text-[#F58220]" />
                    Track Your Order
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMoreOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#F58220]" />
                      Admin Dashboard
                    </Link>
                  )}
                </div>
              </div>

              {mounted && user && (
                <div className="p-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMoreOpen(false);
                    }}
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out ({user.name})
                  </button>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
