"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { ImageIcon, Upload } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";
import type { Category } from "@/lib/types";

interface AdminCategory extends Category {
  products_count?: number;
}

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

export default function AdminCategoriesPage() {
  const token = useStore((s) => s.token);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  // Left-column Add/Edit Form
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const toSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [hasDropdown, setHasDropdown] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadCategories = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: AdminCategory[] }>("/admin/categories", { token })
      .then((res) => {
        setCategories(res.data);
        setSelectedIds([]);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugEdited(false);
    setParentId("");
    setDescription("");
    setImageUrl("");
    setSortOrder(String(categories.length + 1));
    setHasDropdown(false);
    setIsActive(true);
    setErrorMsg("");
  };

  const startEdit = (c: AdminCategory) => {
    setEditing(c);
    setName(c.name);
    setSlug(c.slug);
    setSlugEdited(true);
    setParentId(c.parent_id ? String(c.parent_id) : "");
    setDescription(c.description || "");
    setImageUrl(c.image_url || "");
    setSortOrder(String(c.sort_order));
    setHasDropdown(Boolean(c.has_dropdown));
    setIsActive(Boolean(c.is_active));
    setErrorMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_ORIGIN}/api/v1/admin/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        body: formData,
      });
      const json = await res.json();
      if (json.url) setImageUrl(json.url);
    } catch {
      setErrorMsg("Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || null,
        parent_id: parentId ? Number(parentId) : null,
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        sort_order: Number(sortOrder) || 0,
        has_dropdown: hasDropdown,
        is_active: isActive,
      };
      if (editing) {
        await apiFetch(`/admin/categories/${editing.id}`, {
          method: "PUT",
          token,
          body: JSON.stringify(payload),
        });
        setNoticeMsg(`Category "${payload.name}" updated.`);
      } else {
        await apiFetch("/admin/categories", {
          method: "POST",
          token,
          body: JSON.stringify(payload),
        });
        setNoticeMsg(`Category "${payload.name}" added.`);
      }
      resetForm();
      loadCategories();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: AdminCategory) => {
    if (!token || !confirm(`Delete category "${c.name}"?`)) return;
    try {
      await apiFetch(`/admin/categories/${c.id}`, { method: "DELETE", token });
      setNoticeMsg(`Category "${c.name}" deleted.`);
      loadCategories();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Cannot delete category");
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.description || "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / perPage));
  const paginatedCategories = filteredCategories.slice((page - 1) * perPage, page * perPage);
  const allSelected =
    paginatedCategories.length > 0 && selectedIds.length === paginatedCategories.length;

  const handleBulkDelete = async () => {
    if (!token || bulkAction !== "delete") return;
    if (selectedIds.length === 0) {
      alert("আগে বাম পাশের চেকবক্স থেকে অন্তত ১টি ক্যাটাগরি সিলেক্ট করুন।");
      return;
    }
    if (!confirm(`Delete ${selectedIds.length} selected category(s)?`)) return;
    for (const id of selectedIds) {
      try {
        await apiFetch(`/admin/categories/${id}`, { method: "DELETE", token });
      } catch {
        // skip categories that still have products
      }
    }
    setBulkAction("");
    setNoticeMsg("Selected empty categories deleted.");
    loadCategories();
  };

  const renderBulkBar = () => (
    <div className="flex items-center gap-1.5">
      <select
        value={bulkAction}
        onChange={(e) => setBulkAction(e.target.value)}
        className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338]"
      >
        <option value="">Bulk actions</option>
        <option value="delete">Delete</option>
      </select>
      <button
        type="button"
        onClick={handleBulkDelete}
        className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
      >
        Apply
      </button>
    </div>
  );

  const tableHeaderCols = (
    <tr>
      <th className="px-3 py-2.5 w-9">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={(e) =>
            setSelectedIds(e.target.checked ? paginatedCategories.map((c) => c.id) : [])
          }
          className="cursor-pointer rounded-[2px]"
        />
      </th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338] w-14">Image</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Name</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Description</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Slug</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1] text-right">Count</th>
    </tr>
  );

  return (
    <div className="space-y-4 text-[#3c434a]">
      <h1 className="text-[23px] font-normal text-[#1d2327]">Product categories</h1>

      {noticeMsg && (
        <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#00a32a] px-3 py-2 text-xs text-[#1d2327] flex items-center justify-between">
          <span>{noticeMsg}</span>
          <button
            type="button"
            onClick={() => setNoticeMsg("")}
            className="text-[#646970] cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* WooCommerce 2-Column Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Add / Edit Category Form */}
        <div className="lg:col-span-4 space-y-4">
          <p className="text-xs text-[#50575e] leading-relaxed">
            Product categories for your store can be managed here. You can add, edit, or organize
            hierarchy and thumbnails.
          </p>

          <form onSubmit={handleSave} className="space-y-3.5">
            <h2 className="text-sm font-semibold text-[#1d2327]">
              {editing ? `Edit category: ${editing.name}` : "Add new category"}
            </h2>

            {errorMsg && (
              <div className="p-2.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1">Name</label>
              <input
                required
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugEdited && !editing) {
                    setSlug(toSlug(val));
                  }
                }}
                className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              />
              <p className="text-[11px] text-[#646970] mt-1">
                The name is how it appears on your site.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1">Slug</label>
              <input
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugEdited(e.target.value.trim().length > 0);
                }}
                className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              />
              <p className="text-[11px] text-[#646970] mt-1">
                The &ldquo;slug&rdquo; is the URL-friendly version of the name.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1">
                Parent category
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-48 px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              >
                <option value="">None</option>
                {categories
                  .filter((c) => !editing || c.id !== editing.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <p className="text-[11px] text-[#646970] mt-1">
                Assign a parent term to create a hierarchy.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
              />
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

            {/* Thumbnail */}
            <div>
              <label className="block text-xs font-medium text-[#1d2327] mb-1.5">Thumbnail</label>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 border border-[#c3c4c7] bg-white rounded-[2px] flex items-center justify-center overflow-hidden shrink-0">
                  {imageUrl ? (
                    <img src={imageUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[#c3c4c7]" />
                  )}
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : "Upload/Add image"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-[3px] bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Update category" : "Add new category"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-1.5 rounded-[3px] border border-[#8c8f94] bg-white text-xs text-[#2c3338] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Column: Categories Table */}
        <div className="lg:col-span-8 space-y-2.5">
          {/* Search Right */}
          <div className="flex justify-end">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchQ(searchInput);
                setPage(1);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white w-48"
              />
              <button
                type="submit"
                className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
              >
                Search categories
              </button>
            </form>
          </div>

          {/* Top Bulk & Count */}
          <div className="flex items-center justify-between">
            {renderBulkBar()}
            <span className="text-xs text-[#646970]">{filteredCategories.length} items</span>
          </div>

          {/* Table */}
          <div className="bg-white border border-[#c3c4c7] overflow-x-auto">
            <table className="w-full text-[13px] text-left border-collapse">
              <thead className="bg-white border-b border-[#c3c4c7] text-xs">
                {tableHeaderCols}
              </thead>
              <tbody className="divide-y divide-[#f0f0f1]">
                {paginatedCategories.map((c, idx) => (
                  <tr
                    key={c.id}
                    className={`group ${
                      idx % 2 === 0 ? "bg-[#f6f7f7]/60 hover:bg-[#f0f6fc]" : "bg-white hover:bg-[#f0f6fc]"
                    }`}
                  >
                    <td className="px-3 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                          )
                        }
                        className="cursor-pointer rounded-[2px]"
                      />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="w-10 h-10 border border-[#dcdcde] bg-white rounded-[2px] flex items-center justify-center overflow-hidden">
                        {c.image_url ? (
                          <img src={c.image_url} alt={c.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-[#c3c4c7]" />
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="font-semibold text-[#2271b1] hover:text-[#135e96] cursor-pointer text-left"
                      >
                        {c.name}
                      </button>
                      <div className="flex items-center gap-1.5 text-[11px] mt-1 opacity-80 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="text-[#2271b1] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <span className="text-[#c3c4c7]">|</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="text-[#b32d2e] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                        <span className="text-[#c3c4c7]">|</span>
                        <Link
                          href={`/category/${c.slug}`}
                          target="_blank"
                          className="text-[#2271b1] hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#50575e] max-w-[200px]">
                      {c.description || "—"}
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#50575e]">{c.slug}</td>
                    <td className="px-3 py-3 align-top text-right font-medium text-[#2271b1]">
                      {c.products_count ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-white border-t border-[#c3c4c7] text-xs">
                {tableHeaderCols}
              </tfoot>
            </table>
          </div>

          {/* Bottom Bulk & Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {renderBulkBar()}

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#646970] mr-2">
                {filteredCategories.length} items (10 per page)
              </span>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
              >
                &lsaquo;
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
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
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
              >
                &rsaquo;
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
