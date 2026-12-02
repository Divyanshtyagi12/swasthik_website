"use client";

import { FormEvent, useEffect, useState } from "react";

import { useAdminUser } from "@/components/admin/AdminProvider";
import { authFetch } from "@/lib/auth/authFetch";
import { formatDate } from "@/lib/format";

interface AdminUser {
  _id: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const ROLE_FILTERS = [
  ["", "All"],
  ["customer", "Customers"],
  ["shop_owner", "Shop owners"],
  ["admin", "Admins"],
];

const ROLE_LABELS: Record<string, string> = {
  customer: "Customer",
  shop_owner: "Shop owner",
  shop_manager: "Shop manager",
  shop_staff: "Shop staff",
  admin: "Admin",
};

export default function AdminUsersPage() {
  const user = useAdminUser();

  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");

  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [limit, setLimit] = useState(100);
  const [error, setError] = useState("");

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const params = new URLSearchParams();

        if (role) params.set("role", role);
        if (query) params.set("q", query);

        const result = await authFetch<{ users: AdminUser[]; limit: number }>(
          user,
          `/api/admin/users?${params}`
        );

        setUsers(result.users);
        setLimit(result.limit);
        setError("");
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, role, query]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setQuery(search.trim());
  };

  const toggleActive = async (target: AdminUser) => {
    const label = target.name || target.email || target.phoneNumber;

    if (
      target.isActive &&
      !window.confirm(`Block ${label}? They won't be able to log in to Swasthik.`)
    ) {
      return;
    }

    setUpdatingId(target._id);
    setUpdateError("");

    try {
      const result = await authFetch<{ user: AdminUser }>(
        user,
        `/api/admin/users/${target._id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: !target.isActive }),
        }
      );

      setUsers((current) =>
        (current || []).map((item) =>
          item._id === result.user._id ? result.user : item
        )
      );
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : "Update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold">Users</h1>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {ROLE_FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setRole(value)}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${
                role === value
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submitSearch} className="flex gap-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or phone"
            className="rounded border px-3 py-1 text-sm"
          />
          <button
            type="submit"
            className="rounded border px-3 py-1 text-sm font-medium hover:bg-gray-50"
          >
            Search
          </button>
        </form>
      </div>

      {updateError && <p className="text-sm text-red-600">{updateError}</p>}

      {error ? (
        <p className="text-red-600">{error}</p>
      ) : !users ? (
        <p>Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-gray-600">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Role</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((item) => (
                <tr key={item._id}>
                  <td className="p-3 font-medium">{item.name || "No name"}</td>
                  <td className="p-3 text-gray-600">
                    {[item.email, item.phoneNumber].filter(Boolean).join(" · ")}
                  </td>
                  <td className="p-3">{ROLE_LABELS[item.role] || item.role}</td>
                  <td className="p-3 text-gray-600">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="p-3">
                    {item.isActive ? (
                      <span className="text-green-700">Active</span>
                    ) : (
                      <span className="text-red-700">Blocked</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {item.role !== "admin" && (
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        disabled={Boolean(updatingId)}
                        className={`font-medium underline disabled:text-gray-400 ${
                          item.isActive ? "text-red-600" : "text-green-700"
                        }`}
                      >
                        {updatingId === item._id
                          ? "Saving..."
                          : item.isActive
                            ? "Block"
                            : "Unblock"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {users && users.length === limit && (
        <p className="text-xs text-gray-500">
          Showing the newest {limit}. Search to find others.
        </p>
      )}
    </>
  );
}
