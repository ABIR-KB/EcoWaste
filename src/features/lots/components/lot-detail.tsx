"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  LOT_STATUS_BADGE_COLOURS,
  LOT_STATUS_LABELS,
  MATERIAL_BADGE_COLOURS,
  MATERIAL_LABELS,
} from "@/lib/constants";
import type { OrderView } from "@/features/orders/types";
import type { LotDetail } from "../types";

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatQuantity(quantity: number) {
  return Number.isInteger(quantity)
    ? String(quantity)
    : String(Number(quantity.toFixed(3)));
}

export function LotDetailView({
  lotId,
  viewerId,
}: {
  lotId: string;
  viewerId: number;
}) {
  const [lot, setLot] = useState<LotDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [ordering, setOrdering] = useState(false);
  const [notice, setNotice] = useState<{
    variant: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    apiClient
      .get<{ lot: LotDetail }>(`/api/lots/${encodeURIComponent(lotId)}`)
      .then((response) => {
        if (!active) return;
        setLot(response.lot);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(
          caught instanceof ApiClientError
            ? caught.message
            : "Unable to load this lot. Please try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [lotId, reloadKey]);

  async function placeOrder() {
    if (!lot || ordering) return;

    if (
      !window.confirm(
        "Reserve this whole lot? The seller will confirm the handover.",
      )
    ) {
      return;
    }

    setOrdering(true);

    try {
      const { order } = await apiClient.post<{ order: OrderView }>(
        "/api/orders",
        { lotId: lot.id },
      );

      setLot({ ...lot, status: order.lot.status });
      setNotice({
        variant: "success",
        title: "Order placed",
        message:
          "This lot is reserved for you. Track or cancel the order in My orders.",
      });
    } catch (caught) {
      setNotice({
        variant: "error",
        title: "Order failed",
        message:
          caught instanceof ApiClientError
            ? caught.message
            : "Unable to place this order. Please try again.",
      });
    } finally {
      setOrdering(false);
    }
  }

  if (error) {
    return (
      <Card>
        <CardContent className="space-y-4 py-12 text-center">
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLot(null);
                setError(null);
                setReloadKey((key) => key + 1);
              }}
            >
              Try again
            </Button>
            <Link
              href="/marketplace"
              className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
            >
              Back to marketplace
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!lot) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="aspect-[4/3] animate-pulse bg-stone-200" />
        </Card>
        <Card>
          <CardContent className="space-y-4">
            <div className="h-6 w-32 animate-pulse rounded bg-stone-200" />
            <div className="h-10 w-2/3 animate-pulse rounded bg-stone-200" />
            <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-stone-100" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwner = viewerId === lot.sellerId;
  const orderHeading =
    isOwner && lot.status === "AVAILABLE"
      ? "Your listing"
      : lot.status === "AVAILABLE"
        ? "Order this lot"
        : lot.status === "RESERVED"
          ? "Lot reserved"
          : lot.status === "SOLD"
            ? "Lot sold"
            : "Listing removed";

  return (
    <div className="space-y-6">
      {notice ? (
        <Toast
          variant={notice.variant}
          title={notice.title}
          onClose={() => setNotice(null)}
        >
          {notice.message}
        </Toast>
      ) : null}

      <Link
        href="/marketplace"
        className="inline-flex items-center gap-1 text-sm font-medium text-stone-600 transition-colors hover:text-eco-700"
      >
        <span aria-hidden="true">←</span>
        Back to marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden">
          <div className="relative aspect-[4/3] bg-stone-100">
            {lot.photoPath ? (
              <Image
                src={lot.photoPath}
                alt={`${MATERIAL_LABELS[lot.material]} lot photo`}
                width={960}
                height={720}
                unoptimized
                priority
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-stone-100 to-eco-50 text-stone-400">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-12"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="m21 15-4.5-4.5L9 18" />
                </svg>
                <p className="text-sm font-medium">No photo provided</p>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={MATERIAL_BADGE_COLOURS[lot.material]}>
                  {MATERIAL_LABELS[lot.material]}
                </Badge>
                <Badge className={LOT_STATUS_BADGE_COLOURS[lot.status]}>
                  {LOT_STATUS_LABELS[lot.status]}
                </Badge>
                <span className="text-xs text-stone-400">Lot #{lot.id}</span>
              </div>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950">
                {formatQuantity(lot.quantity)} {lot.unit}
                {lot.status === "AVAILABLE" ? " available" : ""}
              </h1>
            </CardHeader>
            <CardContent className="space-y-5">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-stone-500">Material</dt>
                  <dd className="mt-0.5 font-medium text-stone-900">
                    {MATERIAL_LABELS[lot.material]}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Quantity</dt>
                  <dd className="mt-0.5 font-medium text-stone-900">
                    {formatQuantity(lot.quantity)} {lot.unit}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-stone-500">Location</dt>
                  <dd className="mt-0.5 font-medium text-stone-900">
                    {lot.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Listed by</dt>
                  <dd className="mt-0.5 font-medium text-stone-900">
                    {lot.sellerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Listed on</dt>
                  <dd className="mt-0.5 font-medium text-stone-900">
                    {dateFormatter.format(new Date(lot.createdAt))}
                  </dd>
                </div>
              </dl>

              {lot.aiLabel ? (
                <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
                  AI suggestion: {MATERIAL_LABELS[lot.aiLabel]}
                  {lot.aiConfidence !== null
                    ? ` (${Math.round(lot.aiConfidence * 100)}% confidence)`
                    : ""}
                  . The seller confirmed{" "}
                  {MATERIAL_LABELS[lot.material]}.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <section
            aria-labelledby="order-heading"
            className="rounded-2xl border border-stone-200 bg-white p-5"
          >
            <h2
              id="order-heading"
              className="text-base font-semibold text-stone-900"
            >
              {orderHeading}
            </h2>

            {lot.status === "AVAILABLE" ? (
              isOwner ? (
                <>
                  <p className="mt-2 text-sm text-stone-500">
                    This is your listing, so you cannot order it. Manage it from
                    My lots.
                  </p>
                  <Link
                    href="/my-lots"
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 shadow-sm transition-colors hover:border-eco-300 hover:bg-eco-50"
                  >
                    Manage in My lots
                  </Link>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm text-stone-500">
                    This reserves the whole lot. The seller confirms the
                    handover; you can cancel while the order is pending.
                  </p>
                  <Button
                    type="button"
                    className="mt-4 w-full"
                    onClick={() => void placeOrder()}
                    disabled={ordering}
                  >
                    {ordering ? "Placing order…" : "Order this lot"}
                  </Button>
                </>
              )
            ) : lot.status === "RESERVED" ? (
              <>
                <p className="mt-2 text-sm text-stone-500">
                  {isOwner
                    ? "A buyer has reserved this lot. Confirm the handover in My orders once you have handed it over."
                    : "This lot is reserved. If you placed the order, track or cancel it in My orders."}
                </p>
                <Link
                  href="/my-orders"
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 shadow-sm transition-colors hover:border-eco-300 hover:bg-eco-50"
                >
                  Go to My orders
                </Link>
              </>
            ) : lot.status === "SOLD" ? (
              <p className="mt-2 text-sm text-stone-500">
                This lot has been sold and the handover is complete.
              </p>
            ) : (
              <p className="mt-2 text-sm text-stone-500">
                This listing has been removed by the seller.
              </p>
            )}
          </section>
        </div>
      </div>

      <section
        aria-labelledby="timeline-heading"
        className="rounded-2xl border border-dashed border-stone-300 bg-white p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2
            id="timeline-heading"
            className="text-base font-semibold text-stone-900"
          >
            Lot timeline
          </h2>
          <Badge variant="neutral">T6</Badge>
        </div>
        <p className="mt-2 text-sm text-stone-500">
          The lot&apos;s creation, label confirmation, edits and handover events
          will appear here in T6.
        </p>
      </section>
    </div>
  );
}
