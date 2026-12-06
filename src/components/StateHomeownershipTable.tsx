"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface HomeownershipTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** homeownership rate, percent */
  rate: number;
  rateMoe: number;
  /** under-35 householder tenure rate, percent */
  under35: number;
  under35Moe: number;
  /** 65 and over householder tenure rate, percent */
  over65: number;
  over65Moe: number;
  /** 65+ minus under-35 rate, percentage points */
  gap: number;
  gapMoe: number;
  /** B25077 median home value */
  value: number;
  /** 20% of median home value */
  down20: number;
  /** 20% down in years of median household income */
  down20Years: number;
}

type SortKey =
  | "rank"
  | "name"
  | "rate"
  | "under35"
  | "over65"
  | "gap"
  | "value"
  | "down20"
  | "down20Years";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "rate", label: "Homeownership rate", align: "left" },
  { key: "under35", label: "Under 35", align: "right" },
  { key: "over65", label: "65 and over", align: "right" },
  { key: "gap", label: "Gap, 65+ minus under 35", align: "right" },
  { key: "value", label: "Median home value", align: "right" },
  { key: "down20", label: "20% down payment", align: "right" },
  { key: "down20Years", label: "20% down as years of income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

export function StateHomeownershipTable({
  rows,
  usRate,
}: {
  rows: HomeownershipTableRow[];
  usRate: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxRate = Math.max(...rows.map((r) => r.rate));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.abbr.toLowerCase() === q)
      : rows;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv)
          : (av as number) - (bv as number);
      return asc ? cmp : -cmp;
    });
  }, [rows, sortKey, asc, query]);

  function toggle(key: SortKey) {
    if (key === sortKey) {
      setAsc(!asc);
    } else {
      setSortKey(key);
      setAsc(key === "rank" || key === "name");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-ink-600">
          <span className="font-medium text-ink-800">Find a state</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Colorado or CO"
            className="w-52 rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm text-ink-900 shadow-input transition-colors focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          />
        </label>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-600" />
            Owner-occupied share of occupied housing units
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1120px] text-sm">
          <thead className="bg-paper-2 text-[0.6875rem] uppercase tracking-[0.07em] text-ink-600">
            <tr className="border-b-2 border-brand-800">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={col.key === sortKey ? (asc ? "ascending" : "descending") : "none"}
                  className={`px-3 py-3 font-semibold ${col.align === "right" ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(col.key)}
                    className={`inline-flex items-center gap-1 uppercase hover:text-brand-600 ${col.align === "right" ? "ml-auto" : "text-left"}`}
                  >
                    {col.label}
                    <span aria-hidden="true" className="text-ink-400">
                      {col.key === sortKey ? (asc ? "▲" : "▼") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {visible.map((r) => (
              <tr key={r.abbr} className="transition-colors hover:bg-gold-50">
                <td className="px-3 py-2 text-ink-500">{r.rank}</td>
                <td className="px-3 py-2 font-medium text-ink-900">
                  <StateNameLink abbr={r.abbr} name={r.name} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="relative h-2.5 w-24 shrink-0 rounded-full bg-ink-100"
                      title={`${r.rate.toFixed(1)}%, margin of error ±${r.rateMoe.toFixed(1)} points`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.rate / maxRate) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usRate / maxRate) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-12 tabular-nums font-semibold text-ink-900">{r.rate.toFixed(1)}%</span>
                  </div>
                  <span className="text-[0.65rem] text-ink-400">±{r.rateMoe.toFixed(1)}</span>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.under35Moe.toFixed(1)} points`}
                >
                  {r.under35.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.over65Moe.toFixed(1)} points`}
                >
                  {r.over65.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.gapMoe.toFixed(1)} points`}
                >
                  {r.gap.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.down20)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.down20Years.toFixed(2)} yrs
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-ink-500">
                  No state matches that search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Rank 1 is the highest homeownership rate. The thin vertical mark on each bar is the U.S. rate (
        {usRate.toFixed(1)}%). The gap is the 65-and-over rate minus the under-35 rate, in percentage
        points. Down payment and years-of-income columns are what-ifs on each place's median home value, not
        amounts buyers actually paid.
      </p>
    </div>
  );
}