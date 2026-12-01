"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface InvestmentTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** investment income dollars per household, all households, a year */
  invPerHh: number;
  /** 90% margin of error of invPerHh */
  invPerHhMoe: number;
  /** percent of households with interest, dividends, or net rental income */
  invShare: number;
  /** 90% margin of error of invShare, percentage points */
  invShareMoe: number;
  /** mean investment income of households that report it, a year */
  invMean: number;
  /** investment income as a percent of aggregate household income */
  incomeShare: number;
  /** median household income */
  income: number;
}

type SortKey =
  | "rank"
  | "name"
  | "invPerHh"
  | "invShare"
  | "invMean"
  | "incomeShare"
  | "income";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "invPerHh", label: "Per household", align: "left" },
  { key: "invShare", label: "Households with the income", align: "right" },
  { key: "invMean", label: "Mean per recipient household", align: "right" },
  { key: "incomeShare", label: "Share of household income", align: "right" },
  { key: "income", label: "Median household income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export function StateInvestmentTable({
  rows,
  usPerHh,
}: {
  rows: InvestmentTableRow[];
  usPerHh: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxPerHh = Math.max(...rows.map((r) => r.invPerHh));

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
            Investment income per household (all households)
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1020px] text-sm">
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
                    className="inline-flex items-center gap-1 text-left uppercase hover:text-brand-600"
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
                      title={`${usd0(r.invPerHh)} a year per household, margin of error ±${usd0(r.invPerHhMoe)}`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.invPerHh / maxPerHh) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usPerHh / maxPerHh) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-16 tabular-nums font-semibold text-ink-900">{usd0(r.invPerHh)}</span>
                  </div>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.invShareMoe.toFixed(1)} percentage points`}
                >
                  {r.invShare.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.invMean)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.incomeShare.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.income)}</td>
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
        Rank 1 is the state with the most investment income per household, counting households with none.
        The thin vertical mark on each bar is the U.S. figure ({usd0(usPerHh)}); hover a bar for its margin
        of error. The mean column is for households that report the income, not for all households. The
        survey line combines interest, dividends, net rental income, royalties, and income from estates and
        trusts.
      </p>
    </div>
  );
}