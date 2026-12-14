"use client";

import { useEffect, useState } from "react";
import { Save, Upload, Eye, EyeOff, CheckCircle2, UserCog, Globe } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

export default function AdminProfileSettingsPage() {
  const token = useStore((s) => s.token);
  const user = useStore((s) => s.user);
  const setAuth = useStore((s) => s.setAuth);

  // Admin Account
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSaved, setAccountSaved] = useState("");
  const [accountError, setAccountError] = useState("");

  // Site Branding (Logo, Favicon, Site Name, Admin Avatar)
  const [siteName, setSiteName] = useState("Ghorer Bazar");
  const [logoUrl, setLogoUrl] = useState("/images/logo.png");
  const [faviconUrl, setFaviconUrl] = useState("/favicon.ico");
  const [adminAvatarUrl, setAdminAvatarUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandSaved, setBrandSaved] = useState("");

  useEffect(() => {
    if (!token) return;
    apiFetch<{
      data: {
        site_name?: string;
        logo_url?: string;
        favicon_url?: string;
        admin_avatar_url?: string;
      };
    }>("/admin/settings", { token })
      .then((res) => {
        if (res.data?.site_name) setSiteName(res.data.site_name);
        if (res.data?.logo_url) setLogoUrl(res.data.logo_url);
        if (res.data?.favicon_url) setFaviconUrl(res.data.favicon_url);
        if (res.data?.admin_avatar_url) setAdminAvatarUrl(res.data.admin_avatar_url);
      })
      .catch(() => {});
  }, [token]);

  const uploadFile = async (file: File): Promise<string | null> => {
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

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    setSavingAccount(true);
    setAccountError("");
    setAccountSaved("");
    try {
      const res = await apiFetch<{
        data: { id: number; name: string; email: string; phone: string | null; roles: string[] };
      }>(`/admin/users/${user.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          ...(password.trim() ? { password: password.trim() } : {}),
          role: user.roles?.[0] || "super-admin",
        }),
      });
      if (res.data) {
        setAuth(
          {
            ...user,
            name: res.data.name,
            email: res.data.email,
            phone: res.data.phone,
          },
          token
        );
      }
      setPassword("");
      setAccountSaved("Admin account & password updated!");
      setTimeout(() => setAccountSaved(""), 3500);
    } catch (err: unknown) {
      setAccountError(err instanceof Error ? err.message : "Failed to update account");
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingBrand(true);
    setBrandSaved("");
    try {
      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({
          settings: {
            site_name: siteName.trim(),
            logo_url: logoUrl.trim(),
            favicon_url: faviconUrl.trim(),
          },
        }),
      });
      window.dispatchEvent(new Event("gb:settings-updated"));
      setBrandSaved("Site name, Logo & Favicon updated!");
      setTimeout(() => setBrandSaved(""), 3500);
    } finally {
      setSavingBrand(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Settings</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Update your admin username, email, password, site logo, and browser favicon
        </p>
      </div>

      {/* 1. Admin Account & Password */}
      <form
        onSubmit={handleSaveAccount}
        autoComplete="off"
        className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <UserCog className="w-4 h-4 text-[#F58220]" />
            Admin Account &amp; Password
          </h2>
          <button
            type="submit"
            disabled={savingAccount}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F58220] hover:bg-[#e07316] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {savingAccount ? "Saving..." : "Save Account"}
          </button>
        </div>

        {accountSaved && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {accountSaved}
          </div>
        )}
        {accountError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs">
            {accountError}
          </div>
        )}

        <div className="flex items-center gap-4 pb-2">
          <div className="w-16 h-16 rounded-full bg-[#0B2D2A] text-white font-bold text-xl flex items-center justify-center overflow-hidden border-2 border-gray-200 shrink-0">
            {adminAvatarUrl ? (
              <img src={adminAvatarUrl} alt={name || "Admin"} className="w-full h-full object-cover" />
            ) : (
              name?.charAt(0).toUpperCase() || "A"
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-700">Admin Profile Photo</p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingAvatar ? "Uploading..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !token) return;
                  setUploadingAvatar(true);
                  try {
                    const url = await uploadFile(file);
                    if (url) {
                      setAdminAvatarUrl(url);
                      await apiFetch("/admin/settings", {
                        method: "PUT",
                        token,
                        body: JSON.stringify({ settings: { admin_avatar_url: url } }),
                      });
                      window.dispatchEvent(new Event("gb:settings-updated"));
                      setAccountSaved("Profile photo updated.");
                    }
                  } finally {
                    setUploadingAvatar(false);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Admin Name / Username *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Admin Email / Login ID *
            </label>
            <input
              required
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              New Password (leave blank to keep current)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password (min 6 chars)"
                className="w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* 2. Site Branding, Logo & Favicon */}
      <form
        onSubmit={handleSaveBranding}
        className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#0B2D2A]" />
            Site Title, Brand Logo &amp; Favicon
          </h2>
          <button
            type="submit"
            disabled={savingBrand}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2D2A] hover:bg-[#113d39] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {savingBrand ? "Saving..." : "Save Branding"}
          </button>
        </div>

        {brandSaved && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {brandSaved}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Site Name</label>
          <input
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>

        <div className="flex items-center gap-4 pb-2">
          <div className="w-16 h-16 rounded-full bg-[#0B2D2A] text-white font-bold text-xl flex items-center justify-center overflow-hidden border-2 border-gray-200 shrink-0">
            {adminAvatarUrl ? (
              <img src={adminAvatarUrl} alt={name || "Admin"} className="w-full h-full object-cover" />
            ) : (
              name?.charAt(0).toUpperCase() || "A"
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-700">Admin Profile Photo</p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingAvatar ? "Uploading..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !token) return;
                  setUploadingAvatar(true);
                  try {
                    const url = await uploadFile(file);
                    if (url) {
                      setAdminAvatarUrl(url);
                      await apiFetch("/admin/settings", {
                        method: "PUT",
                        token,
                        body: JSON.stringify({ settings: { admin_avatar_url: url } }),
                      });
                      window.dispatchEvent(new Event("gb:settings-updated"));
                      setAccountSaved("Profile photo updated.");
                    }
                  } finally {
                    setUploadingAvatar(false);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Logo */}
          <div className="p-4 border border-gray-200 rounded-xl space-y-3">
            <p className="text-xs font-bold text-gray-800">Brand Logo</p>
            <div className="h-20 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center p-2">
              <img
                src={logoUrl || "/images/logo.png"}
                alt="Brand Logo"
                className="max-h-14 w-auto object-contain"
              />
            </div>
            <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingLogo ? "Uploading..." : "Upload Logo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploadingLogo(true);
                  try {
                    const url = await uploadFile(f);
                    if (url) setLogoUrl(url);
                  } finally {
                    setUploadingLogo(false);
                  }
                }}
              />
            </label>
          </div>

          {/* Favicon */}
          <div className="p-4 border border-gray-200 rounded-xl space-y-3">
            <p className="text-xs font-bold text-gray-800">Browser Favicon (Tab Icon)</p>
            <div className="h-20 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center p-2">
              <img
                src={faviconUrl || "/favicon.ico"}
                alt="Favicon"
                className="w-10 h-10 object-contain"
              />
            </div>
            <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingFavicon ? "Uploading..." : "Upload Favicon"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploadingFavicon(true);
                  try {
                    const url = await uploadFile(f);
                    if (url) setFaviconUrl(url);
                  } finally {
                    setUploadingFavicon(false);
                  }
                }}
              />
            </label>
          </div>
        </div>
      </form>
    </div>
  );
}
