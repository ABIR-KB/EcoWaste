import type { ReactNode } from "react";

export type TableColumn = {
  key: string;
  header: ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
};

export type TableRow = {
  id?: string | number;
  cells: Record<string, ReactNode>;
};

export type TableProps = {
  columns: TableColumn[];
  rows: TableRow[];
  caption?: string;
  emptyMessage?: string;
  className?: string;
};

const alignClasses = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function Table({
  columns,
  rows,
  caption,
  emptyMessage = "Nothing to show yet.",
  className = "",
}: TableProps) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-stone-200 bg-white ${className}`}
    >
      <table className="w-full border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="bg-stone-50 text-stone-500">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 text-xs font-semibold tracking-wide uppercase ${
                  alignClasses[column.align ?? "left"]
                } ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-stone-500"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={row.id ?? index}
                className="transition-colors hover:bg-stone-50/70"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3 align-middle text-stone-700 ${
                      alignClasses[column.align ?? "left"]
                    } ${column.className ?? ""}`}
                  >
                    {row.cells[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
