"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, CheckCircle2, Save } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

interface CustomPageItem {
  id: number;
  title: string;
  slug: string;
  content: string;
  is_active: boolean;
}

const toSlug = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function AdminPagesPage() {
  const token = useStore((s) => s.token);
  const [pages, setPages] = useState<CustomPageItem[]>([]);
  const [editing, setEditing] = useState<CustomPageItem | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [content, setContent] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState("");

  const loadPages = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: { custom_pages?: CustomPageItem[] } }>("/admin/settings", { token })
      .then((res) => setPages(res.data?.custom_pages || []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  const persistPages = async (nextPages: CustomPageItem[], msg: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({ settings: { custom_pages: nextPages } }),
      });
      setPages(nextPages);
      setNoticeMsg(msg);
      setTimeout(() => setNoticeMsg(""), 3500);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditing(null);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setContent("");
    setIsActive(true);
  };

  const startEdit = (p: CustomPageItem) => {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setSlugEdited(true);
    setContent(p.content);
    setIsActive(p.is_active);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlug = slug.trim() || toSlug(title);
    if (editing) {
      const next = pages.map((p) =>
        p.id === editing.id
          ? { ...p, title: title.trim(), slug: finalSlug, content, is_active: isActive }
          : p
      );
      await persistPages(next, `Page "${title.trim()}" updated.`);
    } else {
      const next = [
        ...pages,
        { id: Date.now(), title: title.trim(), slug: finalSlug, content, is_active: isActive },
      ];
      await persistPages(next, `Page "${title.trim()}" created.`);
    }
    resetForm();
  };

  const handleDelete = async (p: CustomPageItem) => {
    if (!confirm(`Delete page "${p.title}"?`)) return;
    await persistPages(
      pages.filter((x) => x.id !== p.id),
      `Page "${p.title}" deleted.`
    );
  };

  return (
    <div className="space-y-4 text-[#3c434a]">
      <div>
        <h1 className="text-[23px] font-normal text-[#1d2327]">Pages</h1>
        <p className="text-xs text-[#646970] mt-0.5">
          Create &amp; manage custom storefront pages (About Us, Privacy Policy, Return Policy, etc.)
        </p>
      </div>

      {noticeMsg && (
        <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#00a32a] px-3 py-2 text-xs text-[#1d2327] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00a32a]" />
          <span>{noticeMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-[#c3c4c7] p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-[#1d2327]">
            {editing ? `Edit page: ${editing.title}` : "Add new page"}
          </h2>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">Page Title *</label>
            <input
              required
              value={title}
              onChange={(e) => {
                const v = e.target.value;
                setTitle(v);
                if (!slugEdited && !editing) setSlug(toSlug(v));
              }}
              placeholder="e.g. Privacy Policy"
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">URL Slug *</label>
            <input
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(e.target.value.trim().length > 0);
              }}
              placeholder="privacy-policy"
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white font-mono"
            />
            <p className="text-[11px] text-[#646970] mt-1">URL: /page/{slug || "your-slug"}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1d2327] mb-1">Page Content *</label>
            <textarea
              required
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your page content here..."
              className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
            />
          </div>

          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Published (visible on website)
          </label>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[3px] bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-medium cursor-pointer"
            >
              {editing ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {saving ? "Saving..." : editing ? "Update page" : "Publish page"}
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

        <div className="lg:col-span-7 bg-white border border-[#c3c4c7] overflow-x-auto">
          <table className="w-full text-[13px] text-left border-collapse">
            <thead className="bg-white border-b border-[#c3c4c7] text-xs">
              <tr>
                <th className="px-3 py-2.5 font-medium text-[#2271b1]">Title</th>
                <th className="px-3 py-2.5 font-medium text-[#2c3338]">URL</th>
                <th className="px-3 py-2.5 font-medium text-[#2c3338]">Status</th>
                <th className="px-3 py-2.5 font-medium text-[#2c3338] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f1]">
              {pages.map((p, idx) => (
                <tr
                  key={p.id}
                  className={idx % 2 === 0 ? "bg-[#f6f7f7]/60 hover:bg-[#f0f6fc]" : "bg-white hover:bg-[#f0f6fc]"}
                >
                  <td className="px-3 py-2.5 font-semibold text-[#2271b1]">{p.title}</td>
                  <td className="px-3 py-2.5 text-xs font-mono text-[#50575e]">/page/{p.slug}</td>
                  <td className="px-3 py-2.5 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-[3px] text-[11px] font-medium ${
                        p.is_active ? "bg-[#c6e1c6] text-[#5b841b]" : "bg-[#f0f0f1] text-[#646970]"
                      }`}
                    >
                      {p.is_active ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/page/${p.slug}`}
                        target="_blank"
                        className="text-xs text-[#2271b1] hover:underline"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="p-1 text-[#2271b1] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="p-1 text-[#b32d2e] cursor-pointer"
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
      </div>
    </div>
  );
}
