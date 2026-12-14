"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Save, CheckCircle2 } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";
import type { Category } from "@/lib/types";

interface NavMenuItem {
  id: number;
  label: string;
  href: string;
  slug: string;
  parent_id?: number | null;
  sort_order: number;
  is_active: boolean;
  has_dropdown: boolean;
}

interface CustomPageItem {
  id: number;
  title: string;
  slug: string;
}

export default function AdminMenusPage() {
  const token = useStore((s) => s.token);
  const [menus, setMenus] = useState<NavMenuItem[]>([]);
  const [page, setPage] = useState(1);
  const perPage = 10;
  const [categories, setCategories] = useState<Category[]>([]);
  const [pages, setPages] = useState<CustomPageItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState("");

  // Form
  const [editing, setEditing] = useState<NavMenuItem | null>(null);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("/category/");
  const [hrefEdited, setHrefEdited] = useState(false);

  const toSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [hasDropdown, setHasDropdown] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const loadAll = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: { nav_menus?: NavMenuItem[]; custom_pages?: CustomPageItem[] } }>(
      "/admin/settings",
      { token }
    )
      .then((res) => {
        const list = (res.data?.nav_menus || []).slice().sort((a, b) => a.sort_order - b.sort_order);
        setMenus(list);
        setPages(res.data?.custom_pages || []);
      })
      .catch(() => {});
    apiFetch<{ data: Category[] }>("/admin/categories", { token })
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const persistMenus = async (nextMenus: NavMenuItem[], message: string) => {
    if (!token) return;
    setSaving(true);
    try {
      const sorted = nextMenus.slice().sort((a, b) => a.sort_order - b.sort_order);
      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({ settings: { nav_menus: sorted } }),
      });
      setMenus(sorted);
      setNoticeMsg(message);
      setTimeout(() => setNoticeMsg(""), 3500);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditing(null);
    setLabel("");
    setHref("/category/");
    setHrefEdited(false);
    setParentId("");
    setSortOrder(String(menus.length + 1));
    setHasDropdown(false);
    setIsActive(true);
  };

  const startEdit = (m: NavMenuItem) => {
    setEditing(m);
    setLabel(m.label);
    setHref(m.href);
    setHrefEdited(true);
    setParentId(m.parent_id ? String(m.parent_id) : "");
    setSortOrder(String(m.sort_order));
    setHasDropdown(m.has_dropdown);
    setIsActive(m.is_active);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = href.replace(/^\/(category|page)\//, "").replace(/^\//, "");
    const parsedParentId = parentId ? Number(parentId) : null;
    if (editing) {
      const next = menus.map((m) =>
        m.id === editing.id
          ? {
              ...m,
              label: label.trim(),
              href: href.trim(),
              slug: cleanSlug,
              parent_id: parsedParentId,
              sort_order: Number(sortOrder) || 0,
              has_dropdown: hasDropdown,
              is_active: isActive,
            }
          : m
      );
      await persistMenus(next, `Menu "${label.trim()}" updated.`);
    } else {
      const next = [
        ...menus,
        {
          id: Date.now(),
          label: label.trim(),
          href: href.trim(),
          slug: cleanSlug,
          parent_id: parsedParentId,
          sort_order: Number(sortOrder) || menus.length + 1,
          has_dropdown: hasDropdown,
          is_active: isActive,
        },
      ];
      await persistMenus(next, `Menu "${label.trim()}" added.`);
    }
    resetForm();
  };

  const handleDelete = async (m: NavMenuItem) => {
    if (!confirm(`Remove "${m.label}" from header menu?`)) return;
    await persistMenus(
      menus.filter((item) => item.id !== m.id),
      `Menu "${m.label}" removed.`
    );
  };

  return (
    <div className="space-y-4 text-[#3c434a]">
      <div>
        <h1 className="text-[23px] font-normal text-[#1d2327]">Header Menus</h1>
        <p className="text-xs text-[#646970] mt-0.5">
          Separately control what appears in your website&apos;s green navigation bar (independent from Product Categories)
        </p>
      </div>

      {noticeMsg && (
        <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#00a32a] px-3 py-2 text-xs text-[#1d2327] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00a32a]" />
          <span>{noticeMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Edit Menu Item */}
        <form onSubmit={handleSave} className="lg:col-span-4 bg-white border border-[#c3c4c7] p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-[#1d2327]">
            {editing ? `Edit menu: ${editing.label}` : "Add menu item"}
          </h2>

          {/* Quick Pick from Category or Custom Page */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-[#646970] mb-1">
                Quick-pick Category
              </label>
              <select
                value=""
                onChange={(e) => {
                  const cat = categories.find((c) => c.slug === e.target.value);
                  if (!cat) return;
                  setLabel(cat.name);
                  setHref(`/category/${cat.slug}`);
                  setHrefEdited(true);
                }}
                className="w-full px-2 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#646970] mb-1">
                Quick-pick Page
              </label>
              <select
                value=""
                onChange={(e) => {
                  const pg = pages.find((p) => p.slug === e.target.value);
                  if (!pg) return;
                  setLabel(pg.title);
                  setHref(`/page/${pg.slug}`);
                  setHrefEdited(true);
                }}
                className="w-full px-2 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              >
                <option value="">Select page...</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">Menu Label *</label>
            <input
              required
              value={label}
              onChange={(e) => {
                const val = e.target.value;
                setLabel(val);
                if (!hrefEdited && !editing) {
                  setHref(`/category/${toSlug(val)}`);
                }
              }}
              placeholder="e.g. Mango"
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">
              Link URL (auto-filled) *
            </label>
            <input
              required
              value={href}
              onChange={(e) => {
                setHref(e.target.value);
                setHrefEdited(e.target.value.trim().length > 0 && e.target.value !== "/category/");
              }}
              placeholder="/category/mango or /page/about-us"
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">
              Parent Menu (Sub-menu হলে সিলেক্ট করুন)
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
            >
              <option value="">None (Main Menu Item)</option>
              {menus
                .filter((m) => !m.parent_id && (!editing || m.id !== editing.id))
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    Under: {m.label}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1">Sort order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              />
            </div>
            <div className="flex flex-col justify-end gap-1.5 pb-1">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDropdown}
                  onChange={(e) => setHasDropdown(e.target.checked)}
                />
                Dropdown arrow
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[3px] bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-medium cursor-pointer"
            >
              {editing ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {saving ? "Saving..." : editing ? "Update menu" : "Add to Menu"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 rounded-[3px] border border-[#8c8f94] text-xs cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Right: Current Header Menu List */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="bg-white border border-[#c3c4c7] overflow-x-auto">
            <table className="w-full text-[13px] text-left border-collapse">
              <thead className="bg-white border-b border-[#c3c4c7] text-xs">
                <tr>
                  <th className="px-3 py-2.5 font-medium text-[#2c3338]">Order</th>
                  <th className="px-3 py-2.5 font-medium text-[#2271b1]">Menu Label</th>
                  <th className="px-3 py-2.5 font-medium text-[#2c3338]">Link URL</th>
                  <th className="px-3 py-2.5 font-medium text-[#2c3338]">Status</th>
                  <th className="px-3 py-2.5 font-medium text-[#2c3338] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f1]">
                {menus.slice((page - 1) * perPage, page * perPage).map((m, idx) => (
                <tr
                  key={m.id}
                  className={idx % 2 === 0 ? "bg-[#f6f7f7]/60 hover:bg-[#f0f6fc]" : "bg-white hover:bg-[#f0f6fc]"}
                >
                  <td className="px-3 py-2.5 text-xs text-[#646970]">#{m.sort_order}</td>
                  <td className="px-3 py-2.5 font-semibold text-[#2271b1]">
                    {m.parent_id ? (
                      <span className="inline-flex items-center gap-1 pl-3 text-[#50575e]">
                        <span>&#8627;</span>
                        <span className="text-[#2271b1]">{m.label}</span>
                        <span className="text-[10px] font-normal text-[#646970]">
                          ({menus.find((p) => p.id === m.parent_id)?.label || "Sub"})
                        </span>
                      </span>
                    ) : (
                      m.label
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono text-[#50575e]">{m.href}</td>
                  <td className="px-3 py-2.5 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-[3px] text-[11px] font-medium ${
                        m.is_active ? "bg-[#c6e1c6] text-[#5b841b]" : "bg-[#f0f0f1] text-[#646970]"
                      }`}
                    >
                      {m.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        className="p-1 text-[#2271b1] hover:underline cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        className="p-1 text-[#b32d2e] hover:underline cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          {/* Pagination (10 per page) */}
          {menus.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <span className="text-[#646970]">
                {menus.length} items (10 per page)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
                >
                  &lsaquo;
                </button>
                {Array.from(
                  { length: Math.max(1, Math.ceil(menus.length / perPage)) },
                  (_, i) => i + 1
                ).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-7 h-[28px] rounded-[3px] border text-xs font-semibold cursor-pointer ${
                      pNum === page
                        ? "bg-[#2271b1] border-[#2271b1] text-white"
                        : "bg-[#f6f7f7] border-[#c3c4c7] text-[#2271b1]"
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={page >= Math.ceil(menus.length / perPage)}
                  onClick={() =>
                    setPage((p) => Math.min(Math.ceil(menus.length / perPage), p + 1))
                  }
                  className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
                >
                  &rsaquo;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
