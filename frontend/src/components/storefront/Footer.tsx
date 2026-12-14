"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";

interface FooterLinkItem {
  label: string;
  href: string;
}

export interface SocialIconItem {
  key: "facebook" | "instagram" | "youtube" | "whatsapp" | "tiktok" | "linkedin" | "twitter";
  label: string;
  enabled: boolean;
  url: string;
}

export interface FooterConfig {
  col2_title: string;
  col2_links: FooterLinkItem[];
  col3_title: string;
  col3_links: FooterLinkItem[];
  col4_title: string;
  payment_badges: string[];
  hotline_text: string;
  copyright_text: string;
  developer_name?: string;
  developer_url?: string;
  social_icons?: SocialIconItem[];
}

export const DEFAULT_SOCIAL_ICONS: SocialIconItem[] = [
  { key: "facebook", label: "Facebook", enabled: true, url: "https://facebook.com" },
  { key: "instagram", label: "Instagram", enabled: true, url: "https://instagram.com" },
  { key: "youtube", label: "YouTube", enabled: true, url: "https://youtube.com" },
  { key: "whatsapp", label: "WhatsApp", enabled: true, url: "https://wa.me/8801700000000" },
  { key: "tiktok", label: "TikTok", enabled: false, url: "https://tiktok.com" },
  { key: "linkedin", label: "LinkedIn", enabled: false, url: "https://linkedin.com" },
  { key: "twitter", label: "X (Twitter)", enabled: false, url: "https://x.com" },
];

function SocialSvg({ iconKey }: { iconKey: SocialIconItem["key"] }) {
  switch (iconKey) {
    case "facebook":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
        </svg>
      );
    case "instagram":
      return (
        <svg className="w-4 h-4 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
        </svg>
      );
    case "youtube":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9A28 28 0 0 0 2 12a28 28 0 0 0 .4 4.8 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.1c-.2.7-1.3 1.3-1.9 1.4-.5.1-1.1.1-1.8-.1a14 14 0 0 1-5.8-4.1c-.7-.9-1.2-2-1.2-3.1 0-1 .5-1.6.9-2 .3-.3.6-.3.9-.3h.6c.2 0 .5 0 .7.6l.9 2.1c.1.2.1.5 0 .7l-.5.6c-.2.2-.3.4-.1.7a7.8 7.8 0 0 0 3.3 2.9c.3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.2l2 .9c.3.1.5.3.5.5 0 .2 0 .6-.2 1.1z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M19.6 6.7a4.8 4.8 0 0 1-3.1-4.5h-3.2v13.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .6 0 .9.1V9.5a6 6 0 1 0 5 5.9V8.8a8 8 0 0 0 4.6 1.5V7.1c-.5 0-1-.1-1.5-.4z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M6.9 8.5H3.6V20h3.3V8.5zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.3c0-3.1-1.7-4.9-4.3-4.9-1.9 0-2.8 1-3.3 1.8V8.5H9.6V20h3.3v-6c0-1.6.3-3.1 2.2-3.1 1.9 0 1.9 1.8 1.9 3.2V20h3.4v-6.7z" />
        </svg>
      );
    case "twitter":
      return (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M18.2 3h3.3l-7.2 8.2L22.8 21h-6.6l-5.2-6.8L5 21H1.7l7.7-8.8L1.2 3h6.8l4.7 6.2L18.2 3zm-1.2 16h1.8L7.1 4.9H5.2L17 19z" />
        </svg>
      );
  }
}

export const DEFAULT_FOOTER_CONFIG: FooterConfig = {
  col2_title: "Popular Categories",
  col2_links: [
    { label: "Oil & Ghee", href: "/category/oil-and-ghee" },
    { label: "Khejuri Gurr", href: "/category/gurr" },
    { label: "Sundarbans Honey", href: "/category/honey" },
    { label: "Premium Dates", href: "/category/dates" },
    { label: "Family Combos", href: "/category/combos" },
  ],
  col3_title: "Customer Service",
  col3_links: [
    { label: "Track Order", href: "/track-order" },
    { label: "My Wishlist", href: "/wishlist" },
    { label: "My Account", href: "/account" },
    { label: "Checkout", href: "/checkout" },
  ],
  col4_title: "Accepted Payments",
  payment_badges: ["bKash", "Nagad", "SSLCommerz", "Cash on Delivery", "Stripe"],
  hotline_text: "Hotline: +880 1700-000000 (9 AM – 10 PM)",
  copyright_text: "",
  developer_name: "Tarek Rahaman",
  developer_url: "https://facebook.com",
  social_icons: DEFAULT_SOCIAL_ICONS,
};

export function Footer() {
  const [siteName, setSiteName] = useState("Ghorer Bazar");
  const [logoUrl, setLogoUrl] = useState("/images/logo.png");
  const [tagline, setTagline] = useState(
    "Pure, authentic & organic food products sourced directly from trusted farmers across Bangladesh. সবার জন্য ভালো।"
  );
  const [cfg, setCfg] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);

  useEffect(() => {
    const load = () => {
      fetch(`${API_BASE_URL}/settings`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (!res?.data) return;
          if (res.data.site_name) setSiteName(res.data.site_name);
          if (res.data.logo_url) setLogoUrl(res.data.logo_url);
          if (res.data.site_tagline) setTagline(res.data.site_tagline);
          if (res.data.footer_config) {
            setCfg({
              ...DEFAULT_FOOTER_CONFIG,
              ...res.data.footer_config,
            });
          } else if (res.data.hotline) {
            setCfg((prev) => ({
              ...prev,
              hotline_text: `Hotline: ${res.data.hotline} (9 AM – 10 PM)`,
            }));
          }
        })
        .catch(() => {});
    };

    load();
    window.addEventListener("gb:settings-updated", load);
    return () => window.removeEventListener("gb:settings-updated", load);
  }, []);

  return (
    <footer className="bg-[#0B2D2A] text-white/90 mt-14">
      <div className="max-w-[1320px] mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="bg-white inline-block px-3 py-1.5 rounded-lg mb-4">
            <Image
              src={logoUrl}
              alt={siteName}
              width={130}
              height={46}
              className="h-9 w-auto object-contain"
            />
          </div>
          <p className="text-sm text-white/75 leading-relaxed">{tagline}</p>
          {(cfg.social_icons ?? DEFAULT_SOCIAL_ICONS).some((s) => s.enabled) && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {(cfg.social_icons ?? DEFAULT_SOCIAL_ICONS)
                .filter((s) => s.enabled)
                .map((s) => (
                  <a
                    key={s.key}
                    href={s.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={s.label}
                    aria-label={s.label}
                    className="w-8 h-8 rounded-full bg-white/10 border border-white/15 hover:bg-[#F58220] hover:border-[#F58220] text-white flex items-center justify-center transition-colors"
                  >
                    <SocialSvg iconKey={s.key} />
                  </a>
                ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">
            {cfg.col2_title}
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            {cfg.col2_links.map((item, idx) => (
              <li key={idx}>
                <Link href={item.href || "/"} className="hover:text-[#F58220]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">
            {cfg.col3_title}
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            {cfg.col3_links.map((item, idx) => (
              <li key={idx}>
                <Link href={item.href || "/"} className="hover:text-[#F58220]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">
            {cfg.col4_title}
          </h3>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {cfg.payment_badges.map((badge, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded bg-white/10 border border-white/15"
              >
                {badge}
              </span>
            ))}
          </div>
          {cfg.hotline_text && (
            <p className="text-xs text-white/60 mt-4">{cfg.hotline_text}</p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
          <p className="text-center sm:text-left">
            {cfg.copyright_text?.trim()
              ? cfg.copyright_text
              : `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`}
          </p>
          <p className="text-center sm:text-right flex items-center gap-1.5">
            <span>Developed by</span>
            <a
              href={cfg.developer_url?.trim() || "https://facebook.com"}
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold bg-gradient-to-r from-[#F58220] via-amber-300 to-[#F58220] bg-[length:200%_auto] bg-clip-text text-transparent hover:scale-105 transition-transform inline-block"
              style={{ animation: "devNameShine 3s linear infinite" }}
            >
              {cfg.developer_name?.trim() || "Tarek Rahaman"}
            </a>
          </p>
        </div>
        <style jsx>{`
          @keyframes devNameShine {
            0% {
              background-position: 0% center;
            }
            100% {
              background-position: 200% center;
            }
          }
        `}</style>
      </div>
    </footer>
  );
}
