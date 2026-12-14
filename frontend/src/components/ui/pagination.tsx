import Link from "next/link";

export type PaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage?: (page: number) => string;
  className?: string;
};

const linkClasses =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 transition-colors hover:border-eco-300 hover:bg-eco-50 hover:text-eco-800";

const disabledClasses =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-stone-200 bg-stone-100 px-3 text-sm font-medium text-stone-400";

export function Pagination({
  page,
  totalPages,
  hrefForPage = (target) => `?page=${target}`,
  className = "",
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const current = Math.min(Math.max(page, 1), totalPages);
  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  ).filter(
    (number) =>
      number === 1 ||
      number === totalPages ||
      Math.abs(number - current) <= 1,
  );

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}
    >
      {current > 1 ? (
        <Link
          href={hrefForPage(current - 1)}
          className={linkClasses}
          aria-label="Previous page"
        >
          Previous
        </Link>
      ) : (
        <span className={disabledClasses} aria-disabled="true">
          Previous
        </span>
      )}

      {pageNumbers.map((number, index) => {
        const previous = pageNumbers[index - 1];
        const hasGap = previous !== undefined && number - previous > 1;

        return (
          <span key={number} className="contents">
            {hasGap ? (
              <span className="px-1 text-sm text-stone-400">…</span>
            ) : null}
            {number === current ? (
              <span
                aria-current="page"
                className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-eco-600 px-3 text-sm font-semibold text-white"
              >
                {number}
              </span>
            ) : (
              <Link
                href={hrefForPage(number)}
                className={linkClasses}
                aria-label={`Page ${number}`}
              >
                {number}
              </Link>
            )}
          </span>
        );
      })}

      {current < totalPages ? (
        <Link
          href={hrefForPage(current + 1)}
          className={linkClasses}
          aria-label="Next page"
        >
          Next
        </Link>
      ) : (
        <span className={disabledClasses} aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}
