"use client";

import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, type TableColumn, type TableRow } from "@/components/ui/table";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { AdminUser, PaginatedResult } from "../service";

const LIMIT = 20;

type ToastState = { message: string; variant: "success" | "error" } | null;

export function AdminUsersView() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [result, setResult] = useState<PaginatedResult<AdminUser> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [toggling, setToggling] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q]);

  useEffect(() => {
    let active = true;

    const params = new URLSearchParams({
      page: String(page),
      limit: String(LIMIT),
    });
    if (debouncedQ) params.set("q", debouncedQ);

    apiClient
      .get<PaginatedResult<AdminUser>>(`/api/admin/users?${params}`)
      .then((data) => {
        if (!active) return;
        setResult(data);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(
          e instanceof ApiClientError ? e.message : "Could not load users.",
        );
      });

    return () => {
      active = false;
    };
  }, [page, debouncedQ, reloadKey]);

  async function handleToggle(user: AdminUser) {
    setToggling(user.id);
    try {
      const updated = await apiClient.patch<{ user: AdminUser }>(
        `/api/admin/users/${user.id}`,
        { isActive: !user.isActive },
      );
      setResult((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((u) =>
                u.id === updated.user.id ? updated.user : u,
              ),
            }
          : prev,
      );
      setToast({
        message: `${updated.user.name} ${updated.user.isActive ? "activated" : "deactivated"}.`,
        variant: "success",
      });
    } catch (e: unknown) {
      setToast({
        message:
          e instanceof ApiClientError ? e.message : "Could not update user.",
        variant: "error",
      });
    } finally {
      setToggling(null);
    }
  }

  const columns: TableColumn[] = [
    { key: "name", header: "Name" },
    { key: "email", header: "Email" },
    { key: "role", header: "Role", align: "center" },
    { key: "status", header: "Status", align: "center" },
    { key: "lots", header: "Lots", align: "right" },
    { key: "actions", header: "", align: "right" },
  ];

  const rows: TableRow[] = (result?.items ?? []).map((user) => ({
    id: user.id,
    cells: {
      name: <span className="font-medium text-stone-900">{user.name}</span>,
      email: <span className="text-stone-500">{user.email}</span>,
      role: (
        <Badge variant={user.role === "OFFICER" ? "info" : "neutral"}>
          {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
        </Badge>
      ),
      status: (
        <Badge variant={user.isActive ? "success" : "danger"}>
          {user.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
      lots: user.lotCount,
      actions:
        user.role !== "OFFICER" ? (
          <Button
            size="sm"
            variant={user.isActive ? "danger" : "outline"}
            onClick={() => handleToggle(user)}
            disabled={toggling === user.id}
          >
            {toggling === user.id
              ? "…"
              : user.isActive
                ? "Deactivate"
                : "Activate"}
          </Button>
        ) : (
          <span className="text-xs text-stone-400">—</span>
        ),
    },
  }));

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Search by name or email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search users"
        />
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center">
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div>
            <Table
              columns={columns}
              rows={rows}
              caption="Platform users"
              emptyMessage="No users match your search."
            />
          </div>

          {result && result.pages > 1 ? (
            <div className="flex justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="flex h-9 items-center px-3 text-sm text-stone-500">
                Page {page} of {result.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= result.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}

      {toast ? (
        <Toast
          variant={toast.variant}
          title={toast.message}
          onClose={() => setToast(null)}
        >
          {null}
        </Toast>
      ) : null}
    </div>
  );
}
