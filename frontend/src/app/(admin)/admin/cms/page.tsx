"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Upload, Save, CheckCircle2 } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

interface HeroBannerItem {
  id: number;
  title: string;
  image_url: string;
  is_active: boolean;
}

interface CustomSectionItem {
  id: number;
  title: string;
  category_slug: string;
  position?: "top" | "after_top_selling" | "middle" | "bottom" | "after_just_for_you";
  is_active: boolean;
}

interface SiteSettingsState {
  site_name: string;
  site_tagline: string;
  logo_url: string;
  hotline: string;
  support_email: string;
  office_address: string;
  hero_banners: HeroBannerItem[];
  promo_banners: {
    khejuri_gurr: string;
    shosti_food: string;
  };
  home_sections: {
    show_categories: boolean;
    show_top_selling: boolean;
    show_brands: boolean;
    show_combos: boolean;
    show_just_for_you: boolean;
    show_reviews: boolean;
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
  nav_menus?: { id: number; label: string; slug: string; is_active: boolean }[];
  social_links: {
    facebook: string;
    instagram: string;
    youtube: string;
    whatsapp: string;
  };
}

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

export default function AdminCmsPage() {
  const token = useStore((s) => s.token);
  const [settings, setSettings] = useState<SiteSettingsState | null>(null);
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const loadSettings = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: SiteSettingsState }>("/admin/settings", { token })
      .then((res) => setSettings(res.data))
      .catch(() => {});
    apiFetch<{ data: { id: number; name: string; slug: string }[] }>("/admin/categories", { token })
      .then((res) => setCategories(res.data ?? []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const uploadImage = async (file: File): Promise<string | null> => {
    if (!token) return null;
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_ORIGIN}/api/v1/admin/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      body: formData,
    });
    const json = await res.json();
    return json.url || null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    setSaving(true);
    setSavedToast(false);
    try {
      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({ settings }),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="text-sm text-gray-500">Loading Website CMS...</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Website CMS &amp; Appearance</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Change logo, banners, contact info, social links, and homepage sections A to Z
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F58220] text-white text-sm font-semibold cursor-pointer hover:bg-[#e07316] disabled:opacity-60"
        >
          {savedToast ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : savedToast ? "Saved!" : "Save All Changes"}
        </button>
      </div>

      {/* Site Identity & Contact */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
          1. Site Identity, Logo &amp; Contact Info
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-gray-700">Site Name</label>
            <input
              value={settings.site_name}
              onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Hotline Phone</label>
            <input
              value={settings.hotline}
              onChange={(e) => setSettings({ ...settings, hotline: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Support Email</label>
            <input
              value={settings.support_email}
              onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Office Address</label>
            <input
              value={settings.office_address}
              onChange={(e) => setSettings({ ...settings, office_address: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-700">Footer Tagline</label>
          <input
            value={settings.site_tagline}
            onChange={(e) => setSettings({ ...settings, site_tagline: e.target.value })}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-700">Brand Logo</label>
          <div className="mt-1 flex items-center gap-3">
            <img
              src={settings.logo_url || "/images/logo.png"}
              alt="Logo"
              className="h-10 w-auto px-2 py-1 border border-gray-200 rounded-lg bg-white object-contain"
            />
            <input
              value={settings.logo_url}
              onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer hover:bg-gray-50">
              <Upload className="w-3.5 h-3.5" /> Upload
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadImage(f);
                  if (url) setSettings({ ...settings, logo_url: url });
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Hero Banners */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <h2 className="text-sm font-bold text-gray-900">2. Hero Slider Banners (Add / Edit / Delete)</h2>
          <button
            type="button"
            onClick={() =>
              setSettings({
                ...settings,
                hero_banners: [
                  ...settings.hero_banners,
                  {
                    id: Date.now(),
                    title: "New Banner",
                    image_url: "/images/hero-mustard-oil.jpg",
                    is_active: true,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Slide
          </button>
        </div>

        <div className="space-y-3">
          {settings.hero_banners.map((banner, idx) => (
            <div
              key={banner.id}
              className="flex flex-wrap items-center gap-3 p-3 border border-gray-200 rounded-xl bg-gray-50/50"
            >
              <img
                src={banner.image_url}
                alt={banner.title}
                className="w-28 h-14 rounded-lg object-cover border border-gray-200"
              />
              <input
                value={banner.title}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero_banners: settings.hero_banners.map((b, i) =>
                      i === idx ? { ...b, title: e.target.value } : b
                    ),
                  })
                }
                placeholder="Slide title"
                className="w-40 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
              />
              <input
                value={banner.image_url}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero_banners: settings.hero_banners.map((b, i) =>
                      i === idx ? { ...b, image_url: e.target.value } : b
                    ),
                  })
                }
                placeholder="Image URL"
                className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
              />
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadImage(f);
                    if (url) {
                      setSettings({
                        ...settings,
                        hero_banners: settings.hero_banners.map((b, i) =>
                          i === idx ? { ...b, image_url: url } : b
                        ),
                      });
                    }
                  }}
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={banner.is_active}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      hero_banners: settings.hero_banners.map((b, i) =>
                        i === idx ? { ...b, is_active: e.target.checked } : b
                      ),
                    })
                  }
                />
                Active
              </label>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    hero_banners: settings.hero_banners.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 rounded-lg border border-red-200 text-red-600 bg-white hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Homepage Sections Toggle & Title Rename */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
          3. Homepage Sections (Show/Hide &amp; Rename Titles)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs font-medium">
          {[
            { key: "show_categories", titleKey: "categories", defaultTitle: "Featured Categories" },
            { key: "show_top_selling", titleKey: "top_selling", defaultTitle: "Top Selling Products" },
            { key: "show_brands", titleKey: "brands", defaultTitle: "Our Brands" },
            { key: "show_honey", titleKey: "honey", defaultTitle: "All Natural Honey" },
            { key: "show_combos", titleKey: "combos", defaultTitle: "Exclusive Combo Deals" },
            { key: "show_dates", titleKey: "dates", defaultTitle: "Premium Dates" },
            { key: "show_cooking", titleKey: "cooking", defaultTitle: "Cooking Essentials" },
            { key: "show_just_for_you", titleKey: "just_for_you", defaultTitle: "Just For You" },
            { key: "show_reviews", titleKey: null, defaultTitle: "Customer Reviews" },
          ].map((item) => {
            const k = item.key as keyof SiteSettingsState["home_sections"];
            const isChecked = settings.home_sections[k] !== false;
            return (
              <div
                key={item.key}
                className="p-3 border border-gray-200 rounded-lg space-y-2 bg-gray-50/40"
              >
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-gray-800">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        home_sections: {
                          ...settings.home_sections,
                          [k]: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#F58220]"
                  />
                  <span>Show {item.defaultTitle}</span>
                </label>
                {item.titleKey && (
                  <input
                    type="text"
                    value={
                      settings.section_titles?.[
                        item.titleKey as keyof NonNullable<SiteSettingsState["section_titles"]>
                      ] ?? item.defaultTitle
                    }
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        section_titles: {
                          ...(settings.section_titles ?? {}),
                          [item.titleKey!]: e.target.value,
                        },
                      })
                    }
                    placeholder={item.defaultTitle}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-md text-xs bg-white"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Add Custom Homepage Sections */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              4. Custom Homepage Sections (+ Add Section)
            </h2>
            <p className="text-[11px] text-gray-500">
              হোমপেজে নতুন প্রোডাক্ট সেকশন যোগ করুন এবং কোন ক্যাটাগরি/পেজের প্রোডাক্ট দেখাবে তা সিলেক্ট করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSettings({
                ...settings,
                custom_sections: [
                  ...(settings.custom_sections ?? []),
                  {
                    id: Date.now(),
                    title: "New Section",
                    category_slug: categories[0]?.slug || "all",
                    position: "bottom",
                    is_active: true,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F58220] hover:bg-[#e07316] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>

        {(settings.custom_sections ?? []).length === 0 ? (
          <p className="text-xs text-gray-500 py-2">
            No custom sections added yet. Click &ldquo;+ Add Section&rdquo; to create one.
          </p>
        ) : (
          <div className="space-y-2.5">
            {(settings.custom_sections ?? []).map((sec, idx) => (
              <div
                key={sec.id}
                className="flex flex-wrap items-center gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50/70"
              >
                <input
                  value={sec.title}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      custom_sections: (settings.custom_sections ?? []).map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s
                      ),
                    })
                  }
                  placeholder="Section Title (e.g. Summer Mangoes)"
                  className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white font-semibold"
                />
                <select
                  value={sec.category_slug}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      custom_sections: (settings.custom_sections ?? []).map((s, i) =>
                        i === idx ? { ...s, category_slug: e.target.value } : s
                      ),
                    })
                  }
                  className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                >
                  <option value="all">All Latest Products</option>
                  {categories.map((c) => (
                    <option key={`cat-${c.id}`} value={c.slug}>
                      Category: {c.name}
                    </option>
                  ))}
                  {(settings.nav_menus ?? [])
                    .filter((m) => m.is_active && m.slug && !categories.some((c) => c.slug === m.slug))
                    .map((m) => (
                      <option key={`menu-${m.id}`} value={m.slug}>
                        Menu Page: {m.label}
                      </option>
                    ))}
                </select>
                <select
                  value={sec.position || "bottom"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      custom_sections: (settings.custom_sections ?? []).map((s, i) =>
                        i === idx
                          ? {
                              ...s,
                              position: e.target.value as CustomSectionItem["position"],
                            }
                          : s
                      ),
                    })
                  }
                  className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
                  title="Where on Home Page"
                >
                  <option value="top">Position: Top (Below Categories)</option>
                  <option value="after_top_selling">Position: After Top Selling</option>
                  <option value="middle">Position: Middle (After Combos)</option>
                  <option value="bottom">Position: Before Just For You</option>
                  <option value="after_just_for_you">Position: Very Bottom</option>
                </select>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const arr = [...(settings.custom_sections ?? [])];
                      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                      setSettings({ ...settings, custom_sections: arr });
                    }}
                    className="px-2 py-1 rounded border border-gray-300 bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    title="Move Up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === (settings.custom_sections ?? []).length - 1}
                    onClick={() => {
                      const arr = [...(settings.custom_sections ?? [])];
                      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                      setSettings({ ...settings, custom_sections: arr });
                    }}
                    className="px-2 py-1 rounded border border-gray-300 bg-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    title="Move Down"
                  >
                    ↓
                  </button>
                </div>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sec.is_active}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        custom_sections: (settings.custom_sections ?? []).map((s, i) =>
                          i === idx ? { ...s, is_active: e.target.checked } : s
                        ),
                      })
                    }
                    className="accent-[#F58220]"
                  />
                  Show
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      custom_sections: (settings.custom_sections ?? []).filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 rounded-lg border border-red-200 text-red-600 bg-white hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Social Links */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
          5. Social Media Links
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(["facebook", "instagram", "youtube", "whatsapp"] as const).map((net) => (
            <div key={net}>
              <label className="text-xs font-semibold text-gray-700 capitalize">{net} URL</label>
              <input
                value={settings.social_links?.[net] || ""}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, [net]: e.target.value },
                  })
                }
                className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
