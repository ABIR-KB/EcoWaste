"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import {
  LOT_STATUS_LABELS,
  MATERIAL_BADGE_COLOURS,
  MATERIAL_LABELS,
  ORDER_STATUS_BADGE_COLOURS,
  ORDER_STATUS_LABELS,
} from "@/lib/constants";
import type { MyOrdersMode, OrderView } from "../types";

type Notice = {
  variant: "success" | "error";
  title: string;
  message: string;
};

const TABS: Array<{ value: MyOrdersMode; label: string }> = [
  { value: "buyer", label: "Orders I placed" },
  { value: "seller", label: "Orders for my lots" },
];

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatQuantity(quantity: number) {
  return Number.isInteger(quantity)
    ? String(quantity)
    : String(Number(quantity.toFixed(3)));
}

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof ApiClientError ? caught.message : fallback;
}

export function MyOrdersView() {
  const [tab, setTab] = useState<MyOrdersMode>("buyer");
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let active = true;

    apiClient
      .get<{ orders: OrderView[] }>(`/api/orders/mine?as=${tab}`)
      .then((response) => {
        if (!active) return;
        setOrders(response.orders);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setLoadError(
          errorMessage(caught, "Unable to load your orders. Please try again."),
        );
      });

    return () => {
      active = false;
    };
  }, [tab, reloadKey]);

  function switchTab(next: MyOrdersMode) {
    if (next === tab) return;
    setTab(next);
    setOrders(null);
    setLoadError(null);
    setNotice(null);
  }

  function replaceOrder(updated: OrderView) {
    setOrders((current) =>
      current
        ? current.map((order) => (order.id === updated.id ? updated : order))
        : current,
    );
  }

  async function cancelOrder(order: OrderView) {
    if (
      !window.confirm(
        "Cancel this order? The lot will become available to other buyers.",
      )
    ) {
      return;
    }

    setBusyId(order.id);

    try {
      const { order: cancelled } = await apiClient.patch<{ order: OrderView }>(
        `/api/orders/${order.id}/cancel`,
      );

      replaceOrder(cancelled);
      setNotice({
        variant: "success",
        title: "Order cancelled",
        message: "The lot is available again.",
      });
    } catch (caught) {
      setNotice({
        variant: "error",
        title: "Cancel failed",
        message: errorMessage(caught, "Unable to cancel this order."),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmHandover(order: OrderView) {
    if (
      !window.confirm(
        "Confirm that you have handed over this lot? This completes the order and marks the lot as sold.",
      )
    ) {
      return;
    }

    setBusyId(order.id);

    try {
      const { order: completed } = await apiClient.patch<{ order: OrderView }>(
        `/api/orders/${order.id}/confirm-handover`,
      );

      replaceOrder(completed);
      setNotice({
        variant: "success",
        title: "Handover confirmed",
        message: "The order is complete and the lot is marked as sold.",
      });
    } catch (caught) {
      setNotice({
        variant: "error",
        title: "Confirmation failed",
        message: errorMessage(caught, "Unable to confirm this handover."),
      });
    } finally {
      setBusyId(null);
    }
  }

  function retry() {
    setOrders(null);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  function renderOrders() {
    if (loadError) {
      return (
        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p role="alert" className="text-sm text-red-600">
              {loadError}
            </p>
            <Button type="button" variant="outline" onClick={retry}>
              Try again
            </Button>
          </CardContent>
        </Card>
      );
    }

    if (!orders) {
      return (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-sm text-stone-500">
              Loading orders…
            </p>
          </CardContent>
        </Card>
      );
    }

    if (orders.length === 0) {
      return (
        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p className="text-base font-semibold text-stone-900">
              {tab === "buyer"
                ? "You have not placed any orders yet."
                : "No one has ordered your lots yet."}
            </p>
            <p className="text-sm text-stone-500">
              {tab === "buyer"
                ? "Reserve a whole lot from the marketplace."
                : "List a lot and it will appear here when a buyer reserves it."}
            </p>
            <Link
              href={tab === "buyer" ? "/marketplace" : "/my-lots"}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-eco-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-eco-700"
            >
              {tab === "buyer" ? "Browse the marketplace" : "Go to My lots"}
            </Link>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id}>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={MATERIAL_BADGE_COLOURS[order.lot.material]}>
                    {MATERIAL_LABELS[order.lot.material]}
                  </Badge>
                  <Badge
                    className={ORDER_STATUS_BADGE_COLOURS[order.status]}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </Badge>
                  <span className="text-xs text-stone-400">
                    Order #{order.id}
                  </span>
                </div>

                <Link
                  href={`/lots/${order.lot.id}`}
                  className="block text-lg font-semibold text-stone-950 transition-colors hover:text-eco-700"
                >
                  {formatQuantity(order.lot.quantity)} {order.lot.unit} of{" "}
                  {MATERIAL_LABELS[order.lot.material]}
                </Link>

                <p className="text-sm text-stone-600">{order.lot.location}</p>

                <p className="text-sm text-stone-500">
                  {tab === "buyer" ? "Seller" : "Buyer"}:{" "}
                  <span className="font-medium text-stone-800">
                    {order.otherPartyName}
                  </span>
                </p>

                <p className="text-xs text-stone-400">
                  Placed {dateFormatter.format(new Date(order.createdAt))}
                  {order.completedAt
                    ? ` · Completed ${dateFormatter.format(
                        new Date(order.completedAt),
                      )}`
                    : ""}
                  {` · Lot ${LOT_STATUS_LABELS[order.lot.status].toLowerCase()}`}
                </p>

                <Link
                  href={`/lots/${order.lot.id}#history`}
                  className="inline-flex text-sm font-medium text-eco-700 hover:underline"
                >
                  View history
                </Link>
              </div>

              {order.status === "PENDING" ? (
                <div className="flex shrink-0 flex-wrap gap-2">
                  {tab === "seller" ? (
                    <Button
                      size="sm"
                      onClick={() => void confirmHandover(order)}
                      disabled={busyId !== null}
                    >
                      {busyId === order.id
                        ? "Confirming…"
                        : "Confirm handover"}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void cancelOrder(order)}
                    disabled={busyId !== null}
                  >
                    {busyId === order.id ? "Cancelling…" : "Cancel order"}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notice ? (
        <Toast
          variant={notice.variant}
          title={notice.title}
          onClose={() => setNotice(null)}
        >
          {notice.message}
        </Toast>
      ) : null}

      <div
        role="tablist"
        aria-label="Order views"
        className="inline-flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1 shadow-sm"
      >
        {TABS.map((item) => (
          <button
            key={item.value}
            id={`orders-tab-${item.value}`}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            aria-controls="orders-panel"
            onClick={() => switchTab(item.value)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.value
                ? "bg-eco-600 text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        id="orders-panel"
        role="tabpanel"
        aria-labelledby={`orders-tab-${tab}`}
      >
        {renderOrders()}
      </div>
    </div>
  );
}
