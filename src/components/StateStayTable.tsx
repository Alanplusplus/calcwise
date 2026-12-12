"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface StayTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** median years the owner householder has been in the home */
  ownYears: number;
  ownYearsMoe: number;
  /** B25039 median year the owner moved in */
  ownMedYear: number;
  ownMedYearMoe: number;
  /** owners who moved in 2009 or earlier, as a percent of owner-occupied units */
  own16plus: number;
  own16plusMoe: number;
  /** owners who moved in 2020 or later */
  ownSince2020: number;
  ownSince2020Moe: number;
  /** renters who moved in 2023 or later */
  rentSince2023: number;
  rentSince2023Moe: number;
  /** renters who moved in 2019 or earlier (about six years or more) */
  rent6plus: number;
  rent6plusMoe: number;
  /** principal repaid in a stay as long as the median owner's, dollars */
  principalPaid: number;
  principalPaidMoe: number;
  /** that principal as a percent of the loan on the median home */
  principalPaidPct: number;
  principalPaidPctMoe: number;
}

type SortKey =
  | "rank"
  | "name"
  | "ownYears"
  | "ownMedYear"
  | "own16plus"
  | "ownSince2020"
  | "rentSince2023"
  | "rent6plus"
  | "principalPaidPct";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "ownYears", label: "Median owner stay", align: "left" },
  { key: "ownMedYear", label: "Year moved in", align: "right" },
  { key: "own16plus", label: "Owners in home 16+ years", align: "right" },
  { key: "ownSince2020", label: "Owners moved in 2020 or later", align: "right" },
  { key: "rentSince2023", label: "Renters moved in 2023 or later", align: "right" },
  { key: "rent6plus", label: "Renters 6+ years", align: "right" },
  { key: "principalPaidPct", label: "Principal repaid in median stay", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

export function StateStayTable({ rows, usYears }: { rows: StayTableRow[]; usYears: number }) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxYears = Math.max(...rows.map((r) => r.ownYears));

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
            Median years the owner householder has lived in the home
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1280px] text-sm">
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
                      title={`${r.ownYears} years, margin of error ±${r.ownYearsMoe} years`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.ownYears / maxYears) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usYears / maxYears) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-14 tabular-nums font-semibold text-ink-900">{r.ownYears} yr</span>
                  </div>
                  <span className="text-[0.65rem] text-ink-400">±{r.ownYearsMoe} yr</span>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.ownMedYearMoe} years on the median year`}
                >
                  {r.ownMedYear}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.own16plusMoe.toFixed(1)} points`}
                >
                  {r.own16plus.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.ownSince2020Moe.toFixed(1)} points`}
                >
                  {r.ownSince2020.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.rentSince2023Moe.toFixed(1)} points`}
                >
                  {r.rentSince2023.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.rent6plusMoe.toFixed(1)} points`}
                >
                  {r.rent6plus.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Principal margin ±${usd0(r.principalPaidMoe)}; percent margin ±${r.principalPaidPctMoe.toFixed(1)} points`}
                >
                  <span className="block">{usd0(r.principalPaid)}</span>
                  <span className="text-xs text-ink-500">{r.principalPaidPct.toFixed(1)}% of loan</span>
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
        Rank 1 is the longest median stay of owner householders. The thin vertical mark on each bar is the U.S.
        median ({usYears} years). Many places tie because the Census Bureau publishes the median year moved in
        as a whole number, so ranks within a year or two are one tier. The last column is principal repaid on
        the loan for a stay as long as the typical owner's at the mortgage affordability report's pinned terms,
        not what any household paid.
      </p>
    </div>
  );
}