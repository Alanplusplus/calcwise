"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface MillionDollarTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** owner-occupied homes worth $1 million or more, as a percent of owner-occupied homes */
  share: number;
  shareMoe: number;
  /** number of owner-occupied homes worth $1 million or more */
  homes: number;
  homesMoe: number;
  /** this place's $1 million homes as a percent of all such homes in the United States */
  usShare: number;
  /** homes worth $2 million or more, as a percent of owner-occupied homes */
  share2m: number;
  share2mMoe: number;
  /** B25077 median home value, dollars */
  value: number;
  /** annual income at which the payment on a $1 million home is the guideline share of income */
  incomeNeeded: number;
  incomeNeededMoe: number;
  /** income needed divided by the median household income */
  needOverMedian: number;
}

type SortKey =
  | "rank"
  | "name"
  | "share"
  | "homes"
  | "usShare"
  | "share2m"
  | "value"
  | "incomeNeeded"
  | "needOverMedian";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "share", label: "Homes worth $1M+", align: "left" },
  { key: "homes", label: "Number of $1M+ homes", align: "right" },
  { key: "usShare", label: "Share of all U.S. $1M+ homes", align: "right" },
  { key: "share2m", label: "Homes worth $2M+", align: "right" },
  { key: "value", label: "Median home value", align: "right" },
  { key: "incomeNeeded", label: "Income needed for a $1M home", align: "right" },
  { key: "needOverMedian", label: "That income vs. median income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

const count0 = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);

export function StateMillionDollarTable({
  rows,
  usShare,
}: {
  rows: MillionDollarTableRow[];
  usShare: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxShare = Math.max(...rows.map((r) => r.share));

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
            Share of owner-occupied homes worth $1 million or more
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1200px] text-sm">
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
                    className={`inline-flex items-center gap-1 uppercase hover:text-brand-600 ${col.align === "right" ? "ml-auto text-right" : "text-left"}`}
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
                      title={`${r.share.toFixed(1)}%, margin of error ±${r.shareMoe.toFixed(1)} points`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.share / maxShare) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usShare / maxShare) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-12 tabular-nums font-semibold text-ink-900">{r.share.toFixed(1)}%</span>
                  </div>
                  <span className="text-[0.65rem] text-ink-400">±{r.shareMoe.toFixed(1)}</span>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${count0(r.homesMoe)} homes`}
                >
                  {count0(r.homes)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.usShare.toFixed(1)}%</td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.share2mMoe.toFixed(1)} points`}
                >
                  {r.share2m.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.value)}</td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.incomeNeededMoe)}`}
                >
                  {usd0(r.incomeNeeded)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.needOverMedian.toFixed(2)}x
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
        Rank 1 is the highest share of owner-occupied homes worth $1 million or more, by the owner's own
        estimate of value. The thin vertical mark on each bar is the U.S. share ({usShare.toFixed(1)}%). The
        last two columns are a what-if for a $1 million purchase at the mortgage affordability report's
        terms and each state's effective property tax rate, not what any buyer paid.
      </p>
    </div>
  );
}
