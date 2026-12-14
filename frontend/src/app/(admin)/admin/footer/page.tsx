"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, PanelBottom, Plus, Save, Trash2 } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";
import {
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_SOCIAL_ICONS,
  type FooterConfig,
  type SocialIconItem,
} from "@/components/storefront/Footer";

export default function AdminFooterSettingsPage() {
  const token = useStore((s) => s.token);
  const [tagline, setTagline] = useState("");
  const [cfg, setCfg] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);
  const [badgesText, setBadgesText] = useState(DEFAULT_FOOTER_CONFIG.payment_badges.join(", "));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (!token) return;
    apiFetch<{
      data: {
        site_name?: string;
        site_tagline?: string;
        hotline?: string;
        footer_config?: Partial<FooterConfig>;
      };
    }>("/admin/settings", { token })
      .then((res) => {
        const d = res.data || {};
        setTagline(
          d.site_tagline ||
            "Pure, authentic & organic food products sourced directly from trusted farmers across Bangladesh. সবার জন্য ভালো।"
        );
        const merged: FooterConfig = {
          ...DEFAULT_FOOTER_CONFIG,
          ...(d.footer_config || {}),
          social_icons:
            d.footer_config?.social_icons && d.footer_config.social_icons.length > 0
              ? d.footer_config.social_icons
              : DEFAULT_SOCIAL_ICONS,
        };
        if (!d.footer_config?.hotline_text && d.hotline) {
          merged.hotline_text = `Hotline: ${d.hotline} (9 AM – 10 PM)`;
        }
        if (!d.footer_config?.copyright_text && d.site_name) {
          merged.copyright_text = `© ${new Date().getFullYear()} ${d.site_name}. All rights reserved.`;
        }
        setCfg(merged);
        setBadgesText((merged.payment_badges || []).join(", "));
      })
      .catch(() => {});
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setSavedMsg("");
    try {
      const nextCfg: FooterConfig = {
        ...cfg,
        payment_badges: badgesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({
          settings: {
            site_tagline: tagline,
            footer_config: nextCfg,
          },
        }),
      });
      window.dispatchEvent(new Event("gb:settings-updated"));
      setSavedMsg("Footer settings updated successfully!");
      setTimeout(() => setSavedMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <PanelBottom className="w-5 h-5 text-[#F58220]" />
            Footer Settings
          </h1>
          <p className="text-xs text-gray-500">
            ফুটারের প্রতিটি কলামের হেডিং, লিংক, পেমেন্ট ব্যাজ, হটলাইন এবং কপিরাইট লেখা এখান থেকে পরিবর্তন করুন।
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F58220] hover:bg-[#e07316] text-white text-xs font-bold cursor-pointer disabled:opacity-60 shadow-xs"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Footer"}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      {/* Column 1: Brand Tagline */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h2 className="text-sm font-bold text-gray-900">1. Brand Description (Left Column)</h2>
        <textarea
          rows={2}
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
      </div>

      {/* Column 2 & Column 3 Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column 2 */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">2. Second Column Links</h2>
            <button
              type="button"
              onClick={() =>
                setCfg((p) => ({
                  ...p,
                  col2_links: [...p.col2_links, { label: "New Link", href: "/" }],
                }))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-[#F58220] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Link
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Column Heading</label>
            <input
              value={cfg.col2_title}
              onChange={(e) => setCfg((p) => ({ ...p, col2_title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold"
            />
          </div>
          <div className="space-y-2">
            {cfg.col2_links.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...cfg.col2_links];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setCfg((p) => ({ ...p, col2_links: next }));
                  }}
                  placeholder="Label"
                  className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                />
                <input
                  value={link.href}
                  onChange={(e) => {
                    const next = [...cfg.col2_links];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setCfg((p) => ({ ...p, col2_links: next }));
                  }}
                  placeholder="/url"
                  className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      col2_links: p.col2_links.filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3 */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">3. Third Column Links</h2>
            <button
              type="button"
              onClick={() =>
                setCfg((p) => ({
                  ...p,
                  col3_links: [...p.col3_links, { label: "New Link", href: "/" }],
                }))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-[#F58220] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Link
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Column Heading</label>
            <input
              value={cfg.col3_title}
              onChange={(e) => setCfg((p) => ({ ...p, col3_title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold"
            />
          </div>
          <div className="space-y-2">
            {cfg.col3_links.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...cfg.col3_links];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setCfg((p) => ({ ...p, col3_links: next }));
                  }}
                  placeholder="Label"
                  className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                />
                <input
                  value={link.href}
                  onChange={(e) => {
                    const next = [...cfg.col3_links];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setCfg((p) => ({ ...p, col3_links: next }));
                  }}
                  placeholder="/url"
                  className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCfg((p) => ({
                      ...p,
                      col3_links: p.col3_links.filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Column 4 & Copyright */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
        <h2 className="text-sm font-bold text-gray-900">
          4. Payments, Hotline &amp; Bottom Copyright
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Fourth Column Heading
            </label>
            <input
              value={cfg.col4_title}
              onChange={(e) => setCfg((p) => ({ ...p, col4_title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Payment Badges (comma separated)
            </label>
            <input
              value={badgesText}
              onChange={(e) => setBadgesText(e.target.value)}
              placeholder="bKash, Nagad, SSLCommerz, Cash on Delivery"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Hotline Text</label>
            <input
              value={cfg.hotline_text}
              onChange={(e) => setCfg((p) => ({ ...p, hotline_text: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Bottom Copyright Text (Left)
            </label>
            <input
              value={cfg.copyright_text}
              onChange={(e) => setCfg((p) => ({ ...p, copyright_text: e.target.value }))}
              placeholder="© 2026 Ghorer Bazar. All rights reserved."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Developer Name (Right)
            </label>
            <input
              value={cfg.developer_name ?? "Tarek Rahaman"}
              onChange={(e) => setCfg((p) => ({ ...p, developer_name: e.target.value }))}
              placeholder="Tarek Rahaman"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Developer Link (Facebook ID / Portfolio URL)
            </label>
            <input
              value={cfg.developer_url ?? "https://facebook.com"}
              onChange={(e) => setCfg((p) => ({ ...p, developer_url: e.target.value }))}
              placeholder="https://facebook.com/your-id or https://yourportfolio.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* 5. Social Media Icons (On/Off & Links) */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-gray-900">5. Social Media Icons (On / Off)</h2>
          <p className="text-[11px] text-gray-500">
            যেকোনো সোশ্যাল আইকন অন বা অফ করুন এবং আপনার পেজ/চ্যানেলের লিংক বসান।
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(cfg.social_icons ?? DEFAULT_SOCIAL_ICONS).map((item, idx) => (
            <div
              key={item.key}
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                item.enabled ? "border-orange-200 bg-orange-50/40" : "border-gray-200 bg-gray-50/50"
              }`}
            >
              <label className="flex items-center gap-2 min-w-[110px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) => {
                    const list: SocialIconItem[] = [...(cfg.social_icons ?? DEFAULT_SOCIAL_ICONS)];
                    list[idx] = { ...list[idx], enabled: e.target.checked };
                    setCfg((p) => ({ ...p, social_icons: list }));
                  }}
                  className="accent-[#F58220] w-4 h-4"
                />
                <span className="text-xs font-bold text-gray-800">{item.label}</span>
              </label>
              <input
                type="text"
                value={item.url}
                onChange={(e) => {
                  const list: SocialIconItem[] = [...(cfg.social_icons ?? DEFAULT_SOCIAL_ICONS)];
                  list[idx] = { ...list[idx], url: e.target.value };
                  setCfg((p) => ({ ...p, social_icons: list }));
                }}
                placeholder={`https://${item.key}.com/...`}
                className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs bg-white"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
