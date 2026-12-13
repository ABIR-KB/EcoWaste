"use client";

import type { ReactNode } from "react";

type ToastVariant = "success" | "error" | "info";

const variants: Record<ToastVariant, string> = {
  success: "border-eco-200 bg-eco-50 text-eco-900",
  error: "border-red-200 bg-red-50 text-red-900",
  info: "border-sky-200 bg-sky-50 text-sky-900",
};

export type ToastProps = {
  title?: string;
  children: ReactNode;
  variant?: ToastVariant;
  onClose?: () => void;
  className?: string;
};

export function Toast({
  title,
  children,
  variant = "info",
  onClose,
  className = "",
}: ToastProps) {
  return (
    <div
      role="status"
      className={`fixed right-4 bottom-4 z-50 w-full max-w-sm rounded-xl border p-4 shadow-lg ${variants[variant]} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          {title ? <p className="text-sm font-semibold">{title}</p> : null}
          <div className="text-sm">{children}</div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="-mr-1 rounded-md p-1 text-current/70 transition-colors hover:bg-black/5 hover:text-current"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="size-4"
            >
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}
