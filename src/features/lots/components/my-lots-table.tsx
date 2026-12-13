"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, type TableColumn } from "@/components/ui/table";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  LOT_STATUS_BADGE_COLOURS,
  LOT_STATUS_LABELS,
  MATERIAL_BADGE_COLOURS,
  MATERIAL_LABELS,
} from "@/lib/constants";
import type { LotView } from "../types";

type Notice = {
  variant: "success" | "error";
  title: string;
  message: string;
};

type EditingLot = {
  id: number;
  quantity: string;
  location: string;
};

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function formatQuantity(quantity: number) {
  return Number.isInteger(quantity)
    ? String(quantity)
    : String(Number(quantity.toFixed(3)));
}

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof ApiClientError ? caught.message : fallback;
}

const columns: TableColumn[] = [
  { key: "material", header: "Material" },
  { key: "quantity", header: "Quantity" },
  { key: "location", header: "Location" },
  { key: "status", header: "Status" },
  { key: "created", header: "Listed" },
  { key: "actions", header: "Actions", align: "right" },
];

export function MyLotsTable({ justCreated = false }: { justCreated?: boolean }) {
  const [lots, setLots] = useState<LotView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<EditingLot | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(
    justCreated
      ? {
          variant: "success",
          title: "Lot published",
          message: "Your listing now appears in My lots.",
        }
      : null,
  );

  useEffect(() => {
    let active = true;

    apiClient
      .get<{ lots: LotView[] }>("/api/lots/mine")
      .then((response) => {
        if (!active) return;
        setLots(response.lots);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setLoadError(
          errorMessage(caught, "Unable to load your lots. Please try again."),
        );
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function startEditing(lot: LotView) {
    setNotice(null);
    setEditing({
      id: lot.id,
      quantity: String(lot.quantity),
      location: lot.location,
    });
  }

  function replaceLot(updated: LotView) {
    setLots((current) =>
      current
        ? current.map((lot) => (lot.id === updated.id ? updated : lot))
        : current,
    );
  }

  async function saveEditing() {
    if (!editing) return;

    const quantity = Number(editing.quantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setNotice({
        variant: "error",
        title: "Check the quantity",
        message: "Quantity must be greater than 0.",
      });
      return;
    }

    if (!editing.location.trim()) {
      setNotice({
        variant: "error",
        title: "Check the location",
        message: "Location is required.",
      });
      return;
    }

    setBusyId(editing.id);

    try {
      const { lot } = await apiClient.patch<{ lot: LotView }>(
        `/api/lots/${editing.id}`,
        {
          quantity,
          location: editing.location.trim(),
        },
      );

      replaceLot(lot);
      setEditing(null);
      setNotice({
        variant: "success",
        title: "Lot updated",
        message: "Your changes are saved.",
      });
    } catch (caught) {
      setNotice({
        variant: "error",
        title: "Update failed",
        message: errorMessage(caught, "Unable to update this lot."),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function removeLot(lot: LotView) {
    if (
      !window.confirm(
        "Remove this listing? It will stay in your history as removed.",
      )
    ) {
      return;
    }

    setBusyId(lot.id);

    try {
      const { lot: removed } = await apiClient.delete<{ lot: LotView }>(
        `/api/lots/${lot.id}`,
      );

      replaceLot(removed);
      if (editing?.id === lot.id) {
        setEditing(null);
      }
      setNotice({
        variant: "success",
        title: "Lot removed",
        message: "The listing is no longer available to buyers.",
      });
    } catch (caught) {
      setNotice({
        variant: "error",
        title: "Remove failed",
        message: errorMessage(caught, "Unable to remove this lot."),
      });
    } finally {
      setBusyId(null);
    }
  }

  function renderActions(lot: LotView) {
    if (editing?.id === lot.id) {
      return (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            onClick={() => void saveEditing()}
            disabled={busyId === lot.id}
          >
            {busyId === lot.id ? "Saving…" : "Save"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEditing(null)}
            disabled={busyId === lot.id}
          >
            Cancel
          </Button>
        </div>
      );
    }

    if (lot.status !== "AVAILABLE") {
      return (
        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/lots/${lot.id}#history`}
            className="text-sm font-medium text-eco-700 hover:underline"
          >
            View history
          </Link>
          <span className="text-xs text-stone-400">Locked</span>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-end gap-2">
        <Link
          href={`/lots/${lot.id}#history`}
          className="mr-1 text-sm font-medium text-eco-700 hover:underline"
        >
          View history
        </Link>
        <Button
          size="sm"
          variant="outline"
          onClick={() => startEditing(lot)}
          disabled={busyId !== null}
        >
          Edit
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => void removeLot(lot)}
          disabled={busyId !== null}
        >
          {busyId === lot.id ? "Removing…" : "Remove"}
        </Button>
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardContent className="space-y-4 py-10 text-center">
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoadError(null);
              setLots(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!lots) {
    return (
      <Card>
        <CardContent className="py-10">
          <p className="text-center text-sm text-stone-500">
            Loading your lots…
          </p>
        </CardContent>
      </Card>
    );
  }

  if (lots.length === 0) {
    return (
      <>
        {notice ? (
          <Toast
            variant={notice.variant}
            title={notice.title}
            onClose={() => setNotice(null)}
          >
            {notice.message}
          </Toast>
        ) : null}
        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p className="text-base font-semibold text-stone-900">
              You have not listed anything yet.
            </p>
            <p className="text-sm text-stone-500">
              Turn a leftover material into someone else&apos;s resource.
            </p>
            <Link
              href="/lots/new"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-eco-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-eco-700"
            >
              List your first lot
            </Link>
          </CardContent>
        </Card>
      </>
    );
  }

  const rows = lots.map((lot) => {
    const isEditing = editing?.id === lot.id;

    return {
      id: lot.id,
      cells: {
        material: (
          <div className="flex items-center gap-2">
            <Badge className={MATERIAL_BADGE_COLOURS[lot.material]}>
              {MATERIAL_LABELS[lot.material]}
            </Badge>
            <span className="text-xs text-stone-400">#{lot.id}</span>
          </div>
        ),
        quantity: isEditing ? (
          <Input
            aria-label="Quantity"
            name={`quantity-${lot.id}`}
            type="number"
            min="0.01"
            step="any"
            className="h-9 w-28"
            value={editing.quantity}
            onChange={(event) =>
              setEditing({ ...editing, quantity: event.target.value })
            }
          />
        ) : (
          `${formatQuantity(lot.quantity)} ${lot.unit}`
        ),
        location: isEditing ? (
          <Input
            aria-label="Location"
            name={`location-${lot.id}`}
            className="h-9 min-w-44"
            maxLength={120}
            value={editing.location}
            onChange={(event) =>
              setEditing({ ...editing, location: event.target.value })
            }
          />
        ) : (
          lot.location
        ),
        status: (
          <Badge className={LOT_STATUS_BADGE_COLOURS[lot.status]}>
            {LOT_STATUS_LABELS[lot.status]}
          </Badge>
        ),
        created: dateFormatter.format(new Date(lot.createdAt)),
        actions: renderActions(lot),
      },
    };
  });

  return (
    <>
      {notice ? (
        <Toast
          variant={notice.variant}
          title={notice.title}
          onClose={() => setNotice(null)}
        >
          {notice.message}
        </Toast>
      ) : null}

      <Table
        columns={columns}
        rows={rows}
        caption="Your lots"
        emptyMessage="You have not listed anything yet."
      />
    </>
  );
}
