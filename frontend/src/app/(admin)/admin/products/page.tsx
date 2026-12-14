"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { Upload, X, Star, ImageIcon, Download, ArrowLeft, Plus } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch, formatBDT } from "@/lib/api";
import type { Category, Product } from "@/lib/types";

interface VariantForm {
  id?: number;
  sku: string;
  name: string;
  priceBdt: string;
  comparePriceBdt: string;
  stockQty: string;
}

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

export default function AdminProductsPage() {
  const token = useStore((s) => s.token);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "draft">("");
  const [stockFilter, setStockFilter] = useState<"" | "in_stock" | "out_of_stock">("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkAction, setBulkAction] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Form fields
  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [targetSearch, setTargetSearch] = useState("");
  const [navMenuTargets, setNavMenuTargets] = useState<{ label: string; slug: string; tag: string }[]>([]);
  const [badge, setBadge] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [isFeatured, setIsFeatured] = useState(true);
  const [isCertified, setIsCertified] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<VariantForm[]>([
    { sku: "", name: "500g", priceBdt: "450", comparePriceBdt: "", stockQty: "50" },
  ]);

  const loadData = useCallback(() => {
    if (!token) return;
    const params = new URLSearchParams();
    params.set("per_page", "10");
    params.set("page", String(page));
    if (searchQ.trim()) params.set("q", searchQ.trim());
    if (filterCat) params.set("category_id", filterCat);
    apiFetch<{ data: Product[]; current_page?: number; last_page?: number; total?: number }>(
      `/admin/products?${params.toString()}`,
      { token }
    )
      .then((res) => {
        setProducts(res.data);
        setLastPage(res.last_page ?? 1);
        setTotalProducts(res.total ?? res.data.length);
        setSelectedIds([]);
      })
      .catch(() => {});
    apiFetch<{ data: Category[] }>("/admin/categories", { token })
      .then((res) => {
        setCategories(res.data);
        if (res.data[0] && !categoryId) setCategoryId(String(res.data[0].id));
      })
      .catch(() => {});
    apiFetch<{
      data: {
        nav_menus?: { label: string; href: string; slug?: string; parent_id?: number | null; is_active?: boolean }[];
        custom_pages?: { title: string; slug: string; is_active?: boolean }[];
      };
    }>("/admin/settings", { token })
      .then((res) => {
        const menuItems = (res.data?.nav_menus || [])
          .filter((m) => m.is_active !== false)
          .map((m) => ({
            label: m.label,
            slug: m.slug || m.href.replace(/^\/(category|page)\//, "").replace(/^\//, ""),
            tag: m.parent_id ? "Sub-menu" : "Menu",
          }))
          .filter((m) => m.slug.length > 0);
        const pageItems = (res.data?.custom_pages || [])
          .filter((p) => p.is_active !== false)
          .map((p) => ({
            label: p.title,
            slug: p.slug,
            tag: "Page",
          }))
          .filter((p) => p.slug.length > 0);
        setNavMenuTargets([...menuItems, ...pageItems]);
      })
      .catch(() => {});
  }, [token, page, searchQ, filterCat, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setName("");
    setNameBn("");
    setCategoryId(categories[0] ? String(categories[0].id) : "");
    setSelectedSlugs(categories[0] ? [categories[0].slug] : []);
    setBadge("");
    setShortDesc("");
    setDescription("");
    setImageUrl("");
    setGalleryUrls([]);
    setIsFeatured(true);
    setIsCertified(false);
    setIsActive(true);
    setVariants([
      {
        sku: `GB-${Math.floor(1000 + Math.random() * 9000)}`,
        name: "500g",
        priceBdt: "450",
        comparePriceBdt: "",
        stockQty: "50",
      },
    ]);
    setErrorMsg("");
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setNameBn(p.name_bn || "");
    setCategoryId(String(p.category_id));
    const existingSlugs = Array.isArray((p as unknown as { display_slugs?: string[] }).display_slugs)
      ? ((p as unknown as { display_slugs?: string[] }).display_slugs ?? [])
      : [];
    const fallbackSlug = p.category?.slug ? [p.category.slug] : [];
    setSelectedSlugs(existingSlugs.length > 0 ? existingSlugs : fallbackSlug);
    setBadge(p.badge || "");
    setShortDesc(p.short_description || "");
    setDescription(p.description || "");
    setImageUrl(p.images?.[0]?.url || "/images/hero-mustard-oil.jpg");
    setGalleryUrls(
      (p.images || [])
        .filter((img, idx) => !img.is_primary && idx > 0)
        .map((img) => img.url)
    );
    setIsFeatured(Boolean(p.is_featured));
    setIsCertified(Boolean(p.is_certified));
    setIsActive(Boolean(p.is_active));
    setVariants(
      p.variants.length > 0
        ? p.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            name: v.name,
            priceBdt: String(Math.round(v.price_paisa / 100)),
            comparePriceBdt: v.compare_at_price_paisa
              ? String(Math.round(v.compare_at_price_paisa / 100))
              : "",
            stockQty: String(v.stock_qty),
          }))
        : [{ sku: `GB-${p.id}`, name: "Default", priceBdt: "450", comparePriceBdt: "", stockQty: "20" }]
    );
    setErrorMsg("");
    setShowModal(true);
  };

  const uploadMainImageFile = async (file: File) => {
    if (!token) return;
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await uploadMainImageFile(file);
  };

  const uploadGalleryFiles = async (files: File[]) => {
    if (files.length === 0 || !token) return;
    setUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_ORIGIN}/api/v1/admin/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
          body: formData,
        });
        const json = await res.json();
        if (json.url) uploaded.push(json.url);
      }
      if (uploaded.length > 0) {
        setGalleryUrls((prev) => [...prev, ...uploaded]);
      }
    } catch {
      setErrorMsg("Gallery upload failed.");
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await uploadGalleryFiles(Array.from(e.target.files || []));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setErrorMsg("");

    try {
      const matchedCategory = categories.find((c) => selectedSlugs.includes(c.slug));
      const payload = {
        category_id: matchedCategory ? matchedCategory.id : categoryId ? Number(categoryId) : null,
        display_slugs: selectedSlugs,
        name: name.trim(),
        name_bn: nameBn.trim() || null,
        badge: badge.trim() || null,
        short_description: shortDesc.trim() || null,
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        gallery_urls: galleryUrls,
        is_featured: isFeatured,
        is_certified: isCertified,
        is_active: isActive,
        variants: variants.map((v, idx) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim() || `GB-${Date.now()}-${idx + 1}`,
          name: v.name.trim(),
          price_paisa: Math.max(100, Math.round(Number(v.priceBdt) * 100)),
          compare_at_price_paisa: v.comparePriceBdt
            ? Math.max(100, Math.round(Number(v.comparePriceBdt) * 100))
            : null,
          stock_qty: Math.max(0, Number(v.stockQty)),
        })),
      };

      if (editingProduct) {
        await apiFetch(`/admin/products/${editingProduct.id}`, {
          method: "PUT",
          token,
          body: JSON.stringify(payload),
        });
        setNoticeMsg(`Product "${payload.name}" updated.`);
      } else {
        await apiFetch("/admin/products", {
          method: "POST",
          token,
          body: JSON.stringify(payload),
        });
        setNoticeMsg(`Product "${payload.name}" added.`);
      }
      setShowModal(false);
      loadData();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!token || !confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    await apiFetch(`/admin/products/${product.id}`, { method: "DELETE", token });
    setNoticeMsg(`Product "${product.name}" deleted.`);
    loadData();
  };

  const handleStockUpdate = async (variantId: number, newStock: number) => {
    if (!token) return;
    await apiFetch(`/admin/variants/${variantId}/stock`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ stock_qty: Math.max(0, newStock) }),
    });
    loadData();
  };

  const visibleProducts = products.filter((p) => {
    if (statusFilter === "active" && !p.is_active) return false;
    if (statusFilter === "draft" && p.is_active) return false;
    const totalStock = p.variants.reduce((acc, v) => acc + v.stock_qty, 0);
    if (stockFilter === "in_stock" && totalStock <= 0) return false;
    if (stockFilter === "out_of_stock" && totalStock > 0) return false;
    return true;
  });

  const allSelected =
    visibleProducts.length > 0 && selectedIds.length === visibleProducts.length;

  const handleBulkApply = async () => {
    if (!token || !bulkAction) return;
    if (selectedIds.length === 0) {
      alert("আগে বাম পাশের চেকবক্স থেকে অন্তত ১টি প্রোডাক্ট সিলেক্ট করুন।");
      return;
    }
    if (bulkAction === "delete") {
      if (!confirm(`Delete ${selectedIds.length} selected product(s)?`)) return;
      for (const id of selectedIds) {
        await apiFetch(`/admin/products/${id}`, { method: "DELETE", token });
      }
      setNoticeMsg(`${selectedIds.length} product(s) deleted.`);
      setBulkAction("");
      loadData();
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ["Name", "SKU", "Category", "Price (BDT)", "Stock", "Status"],
      ...visibleProducts.map((p) => [
        p.name,
        p.variants[0]?.sku || "",
        p.category?.name || "",
        String(Math.round((p.variants[0]?.price_paisa ?? 0) / 100)),
        String(p.variants.reduce((acc, v) => acc + v.stock_qty, 0)),
        p.is_active ? "Published" : "Draft",
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ghorer-bazar-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderPagination = () => (
    <div className="flex items-center gap-1.5 text-xs">
      <span className="text-[#646970] mr-1">{totalProducts} items (10 per page)</span>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => setPage(1)}
        className="px-2 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
      >
        &laquo;
      </button>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => setPage((p) => Math.max(1, p - 1))}
        className="px-2 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
      >
        &lsaquo;
      </button>
      <span className="px-2.5 h-[28px] inline-flex items-center border border-[#8c8f94] rounded-[3px] bg-white font-semibold text-[#1d2327]">
        {page}
      </span>
      <span className="text-[#646970]">of {lastPage}</span>
      <button
        type="button"
        disabled={page >= lastPage}
        onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
        className="px-2 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
      >
        &rsaquo;
      </button>
      <button
        type="button"
        disabled={page >= lastPage}
        onClick={() => setPage(lastPage)}
        className="px-2 h-[28px] rounded-[3px] border border-[#c3c4c7] bg-[#f6f7f7] text-[#2271b1] disabled:opacity-40 cursor-pointer"
      >
        &raquo;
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
            setSelectedIds(e.target.checked ? visibleProducts.map((p) => p.id) : [])
          }
          className="cursor-pointer rounded-[2px]"
        />
      </th>
      <th className="px-3 py-2.5 w-14">
        <ImageIcon className="w-4 h-4 text-[#50575e]" />
      </th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Name</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">SKU</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338]">Stock</th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Price</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338]">Categories</th>
      <th className="px-3 py-2.5 font-medium text-[#2c3338] text-center">
        <Star className="w-3.5 h-3.5 inline text-[#50575e]" />
      </th>
      <th className="px-3 py-2.5 font-medium text-[#2271b1]">Date</th>
    </tr>
  );

  if (showModal) {
    return (
      <form onSubmit={handleSaveProduct} className="space-y-4 text-[#3c434a]">
        {/* Full Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-[#8c8f94] bg-white hover:bg-gray-50 text-xs font-medium text-[#2c3338] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
            </button>
            <h1 className="text-[22px] font-normal text-[#1d2327]">
              {editingProduct ? `Edit product: ${editingProduct.name}` : "Add new product"}
            </h1>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs">
            {errorMsg}
          </div>
        )}

        {/* 2-Column WooCommerce Full-Page Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Main Editor (8 Cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Product Name */}
            <div className="bg-white border border-[#c3c4c7] p-4">
              <label className="block text-xs font-semibold text-[#1d2327] mb-1">
                Product name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name (English / বাংলা)"
                className="w-full px-3 py-2 border border-[#8c8f94] rounded-[3px] text-sm bg-white"
              />
            </div>

            {/* Product Description */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] text-xs font-semibold text-[#1d2327]">
                Product description
              </div>
              <div className="p-4">
                <textarea
                  rows={6}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write full product description..."
                  className="w-full px-3 py-2 border border-[#8c8f94] rounded-[3px] text-sm bg-white"
                />
              </div>
            </div>

            {/* Product Short Description */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] text-xs font-semibold text-[#1d2327]">
                Product short description
              </div>
              <div className="p-4">
                <textarea
                  rows={2}
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  placeholder="Short summary shown below title..."
                  className="w-full px-3 py-2 border border-[#8c8f94] rounded-[3px] text-sm bg-white"
                />
              </div>
            </div>

            {/* Product Data / Variants */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1d2327]">
                  Product data — Pricing, SKU &amp; Stock Variants
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        sku: `GB-${Math.floor(1000 + Math.random() * 9000)}`,
                        name: "1kg",
                        priceBdt: "850",
                        comparePriceBdt: "",
                        stockQty: "25",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2271b1] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add variant
                </button>
              </div>
              <div className="p-4 space-y-2.5">
                <div className="grid grid-cols-4 gap-2 text-[11px] font-semibold text-[#646970]">
                  <span>Weight / Size *</span>
                  <span>Sale Price (৳) *</span>
                  <span>Regular Price (৳)</span>
                  <span>Stock Qty *</span>
                </div>
                {variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                    <input
                      required
                      value={v.name}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      placeholder="Weight"
                      className="px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
                    />
                    <input
                      required
                      type="number"
                      value={v.priceBdt}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, priceBdt: e.target.value } : item))
                        )
                      }
                      placeholder="Price ৳"
                      className="px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
                    />
                    <input
                      type="number"
                      value={v.comparePriceBdt}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, comparePriceBdt: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Old ৳"
                      className="px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        required
                        type="number"
                        value={v.stockQty}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, stockQty: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Stock"
                        className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
                      />
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 p-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Publish Box */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] text-xs font-semibold text-[#1d2327]">
                Publish
              </div>
              <div className="p-4 space-y-2.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                  Published (Visible on Store)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                  Featured (Top Selling ★)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isCertified} onChange={(e) => setIsCertified(e.target.checked)} />
                  Organic Certified
                </label>
                <div className="pt-1">
                  <label className="block text-[11px] font-semibold text-[#646970] mb-1">
                    Badge (e.g. Best Selling, Offer)
                  </label>
                  <input
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#8c8f94] rounded-[3px] text-xs"
                  />
                </div>
              </div>
              <div className="px-4 py-2.5 bg-[#f6f7f7] border-t border-[#c3c4c7] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="text-xs text-[#b32d2e] hover:underline cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-[3px] bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingProduct ? "Update" : "Publish"}
                </button>
              </div>
            </div>

            {/* Product Categories & Menu Pages (Multi-select) */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1d2327]">
                  Categories &amp; Menu Pages *
                </span>
                <span className="text-[11px] text-[#646970]">{selectedSlugs.length} selected</span>
              </div>
              <div className="px-3 pt-2.5">
                <input
                  type="text"
                  value={targetSearch}
                  onChange={(e) => setTargetSearch(e.target.value)}
                  placeholder="Search category / menu / page..."
                  className="w-full px-2.5 py-1 border border-[#8c8f94] rounded-[3px] text-xs bg-white"
                />
              </div>
              <div className="p-3 max-h-64 overflow-y-auto space-y-1.5 text-xs">
                {(() => {
                  const combined = new Map<string, { label: string; slug: string; tag: string }>();
                  categories.forEach((c) => {
                    combined.set(c.slug, { label: c.name, slug: c.slug, tag: "Category" });
                  });
                  navMenuTargets.forEach((m) => {
                    if (!combined.has(m.slug)) {
                      combined.set(m.slug, { label: m.label, slug: m.slug, tag: m.tag });
                    }
                  });
                  const BUILTIN_SUBMENUS = [
                    { label: "Sundarban Honey", slug: "sundarban-honey" },
                    { label: "Black Seed Honey", slug: "black-seed-honey" },
                    { label: "Lychee Flower Honey", slug: "lychee-flower-honey" },
                    { label: "African Organic Honey", slug: "african-organic-honey" },
                    { label: "Sidr Honey", slug: "sidr-honey" },
                    { label: "Honeycomb", slug: "honeycomb" },
                    { label: "Sachet Box", slug: "sachet-box" },
                    { label: "Safawi/kalmi", slug: "safawi-kalmi" },
                    { label: "Medjool", slug: "medjool" },
                    { label: "Sukkari", slug: "sukkari" },
                    { label: "Ajwa", slug: "ajwa" },
                    { label: "Mabroom", slug: "mabroom" },
                    { label: "Whole Spices", slug: "whole-spices" },
                    { label: "Basic Spices", slug: "basic-spices" },
                    { label: "Mixed Spices", slug: "mixed-spices" },
                    { label: "Nuts", slug: "nuts" },
                    { label: "Seeds", slug: "seeds" },
                    { label: "Dry Fruits", slug: "dry-fruits" },
                    { label: "Tea", slug: "tea" },
                    { label: "Coffee", slug: "coffee" },
                    { label: "Flours", slug: "flours" },
                    { label: "Lentils", slug: "lentils" },
                  ];
                  BUILTIN_SUBMENUS.forEach((sub) => {
                    if (!combined.has(sub.slug)) {
                      combined.set(sub.slug, { label: sub.label, slug: sub.slug, tag: "Sub-menu" });
                    }
                  });
                  const q = targetSearch.trim().toLowerCase();
                  return Array.from(combined.values())
                    .filter((item) => !q || item.label.toLowerCase().includes(q))
                    .map((item) => {
                      const checked = selectedSlugs.includes(item.slug);
                      return (
                        <label
                          key={item.slug}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded hover:bg-[#f0f6fc] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedSlugs((prev) =>
                                  prev.includes(item.slug)
                                    ? prev.filter((s) => s !== item.slug)
                                    : [...prev, item.slug]
                                )
                              }
                            />
                            <span className="text-[#1d2327]">{item.label}</span>
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f0f0f1] text-[#646970]">
                            {item.tag}
                          </span>
                        </label>
                      );
                    });
                })()}
              </div>
            </div>

            {/* Main Product Image (Upload + Drag & Drop, no URL box) */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] text-xs font-semibold text-[#1d2327]">
                Product image (Main)
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    uploadMainImageFile(file);
                  }
                }}
                className="p-4 space-y-3"
              >
                <div className="border-2 border-dashed border-[#c3c4c7] hover:border-[#2271b1] rounded-[3px] p-4 bg-[#f6f7f7] transition-colors">
                  {imageUrl ? (
                    <div className="relative">
                      <img
                        src={imageUrl}
                        alt="Main preview"
                        className="w-full h-44 object-contain rounded-[2px]"
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        title="Remove image"
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs cursor-pointer"
                      >
                        &times;
                      </button>
                    </div>
                  ) : (
                    <div className="h-36 flex flex-col items-center justify-center text-[#8c8f94]">
                      <ImageIcon className="w-10 h-10 mb-2" />
                      <p className="text-[11px] text-center text-[#646970]">
                        Drag &amp; drop an image here, or click Upload below
                      </p>
                    </div>
                  )}
                </div>
                <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] hover:bg-[#f0f0f1] text-[#2271b1] text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : "Upload Image"}
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Product Gallery (3-4+ Extra Images, Upload + Drag & Drop) */}
            <div className="bg-white border border-[#c3c4c7]">
              <div className="px-4 py-2.5 border-b border-[#c3c4c7] text-xs font-semibold text-[#1d2327]">
                Product gallery ({galleryUrls.length} images)
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const files = Array.from(e.dataTransfer.files || []).filter((f) =>
                    f.type.startsWith("image/")
                  );
                  if (files.length > 0) uploadGalleryFiles(files);
                }}
                className="p-4 space-y-3"
              >
                {galleryUrls.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {galleryUrls.map((gUrl, idx) => (
                      <div key={`${gUrl}-${idx}`} className="relative group border border-[#dcdcde] rounded-[2px] overflow-hidden">
                        <img
                          src={gUrl}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-20 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title="Remove image"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] opacity-90 hover:opacity-100 cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <label className="inline-flex items-center gap-1.5 text-xs text-[#2271b1] hover:underline font-medium cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  {uploadingGallery ? "Uploading gallery images..." : "Add product gallery images (select multiple)"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3 text-[#3c434a]">
      {/* Top Title Row (WooCommerce Style) */}
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-[23px] font-normal text-[#1d2327]">Products</h1>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-2.5 py-1 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
        >
          Add new product
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
        >
          <Download className="w-3 h-3" /> Export
        </button>
      </div>

      {noticeMsg && (
        <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#00a32a] px-3 py-2 text-xs text-[#1d2327] flex items-center justify-between">
          <span>{noticeMsg}</span>
          <button type="button" onClick={() => setNoticeMsg("")} className="cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* Sub-navigation + Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex items-center gap-1.5">
          {[
            { key: "", label: "All" },
            { key: "active", label: "Published" },
            { key: "draft", label: "Draft" },
          ].map((tab, i, arr) => (
            <span key={tab.key || "all"} className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter(tab.key as "" | "active" | "draft")}
                className={`cursor-pointer ${
                  statusFilter === tab.key
                    ? "font-semibold text-[#1d2327]"
                    : "text-[#2271b1] hover:text-[#135e96]"
                }`}
              >
                {tab.label}
                {tab.key === "" && <span className="text-[#50575e] ml-0.5">({totalProducts})</span>}
              </button>
              {i < arr.length - 1 && <span className="text-[#c3c4c7]">|</span>}
            </span>
          ))}
        </div>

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
            placeholder="Search products..."
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white w-48"
          />
          <button
            type="submit"
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Search products
          </button>
        </form>
      </div>

      {/* Bulk Actions & Filters + Top Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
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
            onClick={handleBulkApply}
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Apply
          </button>

          <select
            value={filterCat}
            onChange={(e) => {
              setFilterCat(e.target.value);
              setPage(1);
            }}
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338]"
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as "" | "in_stock" | "out_of_stock")}
            className="px-2.5 h-[30px] border border-[#8c8f94] rounded-[3px] text-xs bg-white text-[#2c3338]"
          >
            <option value="">Filter by stock status</option>
            <option value="in_stock">In stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>

          <button
            type="button"
            onClick={loadData}
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Filter
          </button>
        </div>

        {totalProducts > 0 && renderPagination()}
      </div>

      {/* WooCommerce-Style Products Table */}
      <div className="bg-white border border-[#c3c4c7] overflow-x-auto">
        <table className="w-full text-[13px] text-left border-collapse">
          <thead className="bg-white border-b border-[#c3c4c7] text-xs">
            {tableHeaderCols}
          </thead>
          <tbody className="divide-y divide-[#f0f0f1]">
            {visibleProducts.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-xs text-[#646970]">
                  No products found.
                </td>
              </tr>
            ) : (
              visibleProducts.map((p, idx) => {
                const totalStock = p.variants.reduce((acc, v) => acc + v.stock_qty, 0);
                const firstVar = p.variants[0];
                return (
                  <tr
                    key={p.id}
                    className={`group ${
                      idx % 2 === 0
                        ? "bg-[#f6f7f7]/60 hover:bg-[#f0f6fc]"
                        : "bg-white hover:bg-[#f0f6fc]"
                    }`}
                  >
                    <td className="px-3 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                          )
                        }
                        className="cursor-pointer rounded-[2px]"
                      />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <img
                        src={p.images?.[0]?.url || "/images/hero-mustard-oil.jpg"}
                        alt={p.name}
                        className="w-10 h-10 object-cover border border-[#dcdcde] rounded-[2px]"
                      />
                    </td>
                    <td className="px-3 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="font-semibold text-[#2271b1] hover:text-[#135e96] cursor-pointer text-left"
                      >
                        {p.name_bn ? `${p.name_bn} | ${p.name}` : p.name}
                      </button>
                      <div className="flex items-center gap-1.5 text-[11px] mt-1 opacity-80 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="text-[#2271b1] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <span className="text-[#c3c4c7]">|</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="text-[#b32d2e] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                        <span className="text-[#c3c4c7]">|</span>
                        <Link
                          href={`/products/${p.slug}`}
                          target="_blank"
                          className="text-[#2271b1] hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#50575e] font-mono">
                      {firstVar?.sku || "—"}
                    </td>
                    <td className="px-3 py-3 align-top text-xs">
                      <div className="space-y-1">
                        <span
                          className={`font-semibold ${
                            totalStock > 0 ? "text-[#5b841b]" : "text-[#b32d2e]"
                          }`}
                        >
                          {totalStock > 0 ? `In stock (${totalStock})` : "Out of stock"}
                        </span>
                        {firstVar && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStockUpdate(firstVar.id, firstVar.stock_qty - 5)}
                              className="px-1.5 py-0.5 bg-[#f0f0f1] hover:bg-[#dcdcde] rounded-[2px] text-[10px] cursor-pointer"
                            >
                              -5
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStockUpdate(firstVar.id, firstVar.stock_qty + 5)}
                              className="px-1.5 py-0.5 bg-[#f0f0f1] hover:bg-[#dcdcde] rounded-[2px] text-[10px] cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top text-xs whitespace-nowrap">
                      {p.variants.map((v) => (
                        <div key={v.id} className="py-0.5">
                          {v.compare_at_price_paisa && (
                            <span className="line-through text-[#8c8f94] block">
                              {formatBDT(v.compare_at_price_paisa)}
                            </span>
                          )}
                          <span className="text-[#50575e] font-medium">
                            {formatBDT(v.price_paisa)}
                          </span>
                        </div>
                      ))}
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#2271b1]">
                      {p.category?.name || "Uncategorized"}
                    </td>
                    <td className="px-3 py-3 align-top text-center">
                      <Star
                        className={`w-4 h-4 inline ${
                          p.is_featured
                            ? "fill-[#2271b1] text-[#2271b1]"
                            : "text-[#8c8f94]"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-[#50575e]">
                      <div>{p.is_active ? "Published" : "Draft"}</div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot className="bg-white border-t border-[#c3c4c7] text-xs">
            {tableHeaderCols}
          </tfoot>
        </table>
      </div>

      {/* Bottom Bulk Actions + Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
            onClick={handleBulkApply}
            className="px-3 h-[30px] rounded-[3px] border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#f0f0f1] text-xs font-medium cursor-pointer"
          >
            Apply
          </button>
        </div>

        {totalProducts > 0 && renderPagination()}
      </div>
    </div>
  );
}
