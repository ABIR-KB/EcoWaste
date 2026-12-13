"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, type TableColumn, type TableRow } from "@/components/ui/table";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  LOT_STATUS_BADGE_COLOURS,
  LOT_STATUS_OPTIONS,
  MATERIAL_BADGE_COLOURS,
  MATERIAL_LABELS,
  MATERIAL_OPTIONS,
} from "@/lib/constants";
import type { AdminLot, PaginatedResult } from "../service";

const LIMIT = 20;

type Filters = {
  q: string;
  material: string;
  status: string;
};

type ToastState = { message: string; variant: "success" | "error" } | null;

const statusOptions = [
  { value: "", label: "All statuses" },
  ...LOT_STATUS_OPTIONS,
];

const materialOptions = [
  { value: "", label: "All materials" },
  ...MATERIAL_OPTIONS,
];

export function AdminLotsView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({
    q: "",
    material: "",
    status: "",
  });
  const [pendingQ, setPendingQ] = useState("");
  const [result, setResult] = useState<PaginatedResult<AdminLot> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [removing, setRemoving] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    let active = true;

    const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (filters.q) params.set("q", filters.q);
    if (filters.material) params.set("material", filters.material);
    if (filters.status) params.set("status", filters.status);

    apiClient
      .get<PaginatedResult<AdminLot>>(`/api/admin/lots?${params}`)
      .then((data) => {
        if (!active) return;
        setResult(data);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(
          e instanceof ApiClientError ? e.message : "Could not load lots.",
        );
      });

    return () => {
      active = false;
    };
  }, [page, filters, reloadKey]);

  function applySearch() {
    setFilters((f) => ({ ...f, q: pendingQ }));
    setPage(1);
  }

  function handleFilterChange(key: keyof Filters, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  async function handleRemove(lotId: number) {
    setRemoving(lotId);
    setConfirmId(null);
    try {
      await apiClient.patch<{ lot: AdminLot }>(
        `/api/admin/lots/${lotId}/remove`,
      );
      setToast({ message: `Lot #${lotId} removed.`, variant: "success" });
      setReloadKey((k) => k + 1);
    } catch (e: unknown) {
      setToast({
        message:
          e instanceof ApiClientError ? e.message : "Could not remove lot.",
        variant: "error",
      });
    } finally {
      setRemoving(null);
    }
  }

  const columns: TableColumn[] = [
    { key: "id", header: "ID", align: "right" },
    { key: "material", header: "Material" },
    { key: "qty", header: "Qty", align: "right" },
    { key: "location", header: "Location" },
    { key: "seller", header: "Seller" },
    { key: "status", header: "Status", align: "center" },
    { key: "actions", header: "", align: "right" },
  ];

  const rows: TableRow[] = (result?.items ?? []).map((lot) => ({
    id: lot.id,
    cells: {
      id: <span className="tabular-nums text-stone-400">#{lot.id}</span>,
      material: (
        <Badge
          className={
            MATERIAL_BADGE_COLOURS[
              lot.material as keyof typeof MATERIAL_BADGE_COLOURS
            ]
          }
        >
          {MATERIAL_LABELS[lot.material as keyof typeof MATERIAL_LABELS] ??
            lot.material}
        </Badge>
      ),
      qty: (
        <span className="tabular-nums">
          {lot.quantity} {lot.unit}
        </span>
      ),
      location: (
        <span className="block max-w-[180px] truncate text-stone-700">
          {lot.location}
        </span>
      ),
      seller: <span className="text-stone-500">{lot.sellerName}</span>,
      status: (
        <Badge
          className={
            LOT_STATUS_BADGE_COLOURS[
              lot.status as keyof typeof LOT_STATUS_BADGE_COLOURS
            ]
          }
        >
          {lot.status.charAt(0) + lot.status.slice(1).toLowerCase()}
        </Badge>
      ),
      actions: (
        <div className="flex items-center justify-end gap-2">
          <Link
            href={`/lots/${lot.id}#history`}
            className="text-xs font-medium text-eco-700 hover:underline"
          >
            Timeline
          </Link>
          {lot.status !== "SOLD" && lot.status !== "REMOVED" ? (
            confirmId === lot.id ? (
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleRemove(lot.id)}
                  disabled={removing === lot.id}
                >
                  {removing === lot.id ? "…" : "Confirm"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmId(null)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmId(lot.id)}
              >
                Remove
              </Button>
            )
          ) : null}
        </div>
      ),
    },
  }));

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-2">
          <Input
            placeholder="Search location…"
            value={pendingQ}
            onChange={(e) => setPendingQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applySearch();
            }}
            aria-label="Search lots by location"
            className="w-52"
          />
          <Button variant="outline" size="sm" onClick={applySearch}>
            Search
          </Button>
        </div>
        <Select
          options={materialOptions}
          value={filters.material}
          onChange={(e) => handleFilterChange("material", e.target.value)}
          aria-label="Filter by material"
          className="w-44"
        />
        <Select
          options={statusOptions}
          value={filters.status}
          onChange={(e) => handleFilterChange("status", e.target.value)}
          aria-label="Filter by status"
          className="w-44"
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
              caption="All platform lots"
              emptyMessage="No lots match your filters."
            />
          </div>

          {result && result.total > 0 ? (
            <p className="text-xs text-stone-400">
              {result.total} lot{result.total !== 1 ? "s" : ""} total
            </p>
          ) : null}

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
