"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, X, Eye, EyeOff, Pencil } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

interface UserRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  roles: string[];
  created_at: string;
}

const ROLES = ["super-admin", "store-manager", "order-operator", "customer"] as const;

export default function AdminCustomersPage() {
  const token = useStore((s) => s.token);
  const currentUser = useStore((s) => s.user);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [viewingUser, setViewingUser] = useState<UserRow | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<string>("store-manager");
  const [errorMsg, setErrorMsg] = useState("");

  const loadAll = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: UserRow[] }>("/admin/users", { token })
      .then((res) => setUsers(res.data))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setRole("store-manager");
    setErrorMsg("");
    setShowModal(true);
  };

  const openEditModal = (u: UserRow) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPhone(u.phone || "");
    setPassword("");
    setRole(u.roles?.[0] || "customer");
    setErrorMsg("");
    setShowModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg("");
    try {
      if (editingUser) {
        await apiFetch(`/admin/users/${editingUser.id}`, {
          method: "PUT",
          token,
          body: JSON.stringify({
            name,
            email,
            phone: phone || null,
            ...(password.trim() ? { password } : {}),
            role,
          }),
        });
      } else {
        await apiFetch("/admin/users", {
          method: "POST",
          token,
          body: JSON.stringify({ name, email, phone: phone || null, password, role }),
        });
      }
      setShowModal(false);
      loadAll();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save user");
    }
  };

  const handleDeleteUser = async (u: UserRow) => {
    if (!token || !confirm(`Remove account "${u.name}"?`)) return;
    try {
      await apiFetch(`/admin/users/${u.id}`, { method: "DELETE", token });
      loadAll();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Cannot delete user");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers, Staff &amp; Roles</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            View, add, edit, or remove customer &amp; staff accounts
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F58220] text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Staff / User
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs text-gray-600 uppercase">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.slice((page - 1) * perPage, page * perPage).map((u) => {
              const userRole = u.roles?.[0] || "customer";
              const badgeClass =
                userRole === "super-admin"
                  ? "bg-orange-50 text-[#F58220] border-orange-200"
                  : userRole === "store-manager"
                  ? "bg-teal-50 text-[#0B2D2A] border-teal-200"
                  : userRole === "order-operator"
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-gray-100 text-gray-700 border-gray-200";
              return (
                <tr key={u.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3 text-gray-600">{u.phone || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-semibold ${badgeClass}`}
                    >
                      {userRole}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingUser(u)}
                        title="View Details"
                        className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        title="Edit User"
                        className="p-1.5 rounded-lg border border-gray-200 text-[#0B2D2A] hover:bg-gray-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {currentUser?.id !== u.id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          title="Remove User"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination (10 per page) */}
      {users.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 text-xs">
          <p className="text-gray-600">
            Showing <span className="font-bold text-gray-900">{(page - 1) * perPage + 1}</span>–
            <span className="font-bold text-gray-900">{Math.min(page * perPage, users.length)}</span> of{" "}
            <span className="font-bold text-gray-900">{users.length}</span> accounts (10 per page)
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            {Array.from(
              { length: Math.max(1, Math.ceil(users.length / perPage)) },
              (_, i) => i + 1
            ).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-8 h-8 rounded-lg font-bold cursor-pointer transition-colors ${
                  pNum === page
                    ? "bg-[#F58220] text-white"
                    : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= Math.ceil(users.length / perPage)}
              onClick={() => setPage((p) => Math.min(Math.ceil(users.length / perPage), p + 1))}
              className="px-3 py-1.5 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* View User Modal */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">Account Details</h2>
              <button type="button" onClick={() => setViewingUser(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Name</span>
                <span className="font-semibold text-gray-900">{viewingUser.name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Email</span>
                <span className="text-gray-800">{viewingUser.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Phone</span>
                <span className="text-gray-800">{viewingUser.phone || "—"}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Role</span>
                <span className="font-semibold text-[#F58220]">{viewingUser.roles?.[0] || "customer"}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-gray-500">Joined</span>
                <span className="text-gray-800">
                  {new Date(viewingUser.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const u = viewingUser;
                  setViewingUser(null);
                  openEditModal(u);
                }}
                className="px-4 py-2 rounded-lg bg-[#0B2D2A] text-white text-xs font-semibold cursor-pointer"
              >
                Edit User
              </button>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">
                {editingUser ? `Edit: ${editingUser.name}` : "Add Staff or Customer"}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {errorMsg && <div className="p-2.5 rounded-lg bg-red-50 text-red-600 text-xs">{errorMsg}</div>}
            <form onSubmit={handleSaveUser} className="space-y-3" autoComplete="off">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email *"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {editingUser ? "Set New Password (optional)" : "Password *"}
                </label>
                <div className="relative">
                  <input
                    required={!editingUser}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      editingUser
                        ? "Leave blank to keep current password"
                        : "Password (min 6 chars) *"
                    }
                    className="w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={currentUser?.id === editingUser?.id}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white disabled:opacity-60"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#F58220] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingUser ? "Update Account" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
