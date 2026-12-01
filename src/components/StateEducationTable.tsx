"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface EducationTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** median bachelor's earnings minus median high school earnings, dollars a year */
  premium: number;
  /** 90% margin of error of premium, dollars */
  premiumMoe: number;
  /** median earnings of bachelor's degree holders, dollars */
  earnBa: number;
  /** median earnings of high school graduates, dollars */
  earnHs: number;
  /** bachelor's median divided by high school median */
  premiumRatio: number;
  /** adults 25+ with a bachelor's degree or higher, percent */
  baPlus: number;
  /** unemployment rate of high school graduates ages 25 to 64, percent */
  unempHs: number;
  /** unemployment rate of people with a bachelor's degree or higher ages 25 to 64, percent */
  unempBaPlus: number;
  /** median household income, dollars */
  income: number;
}

type SortKey =
  | "rank"
  | "name"
  | "premium"
  | "earnBa"
  | "earnHs"
  | "premiumRatio"
  | "baPlus"
  | "unempHs"
  | "unempBaPlus"
  | "income";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "premium", label: "Bachelor's premium", align: "left" },
  { key: "earnBa", label: "Median earnings, bachelor's", align: "right" },
  { key: "earnHs", label: "Median earnings, high school", align: "right" },
  { key: "premiumRatio", label: "Bachelor's ÷ high school", align: "right" },
  { key: "baPlus", label: "Bachelor's degree or higher", align: "right" },
  { key: "unempHs", label: "Unemployment, high school", align: "right" },
  { key: "unempBaPlus", label: "Unemployment, bachelor's+", align: "right" },
  { key: "income", label: "Median household income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export function StateEducationTable({
  rows,
  usPremium,
  acsYear,
}: {
  rows: EducationTableRow[];
  usPremium: number;
  acsYear: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxPremium = Math.max(...rows.map((r) => r.premium));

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
            placeholder="e.g. Maryland or MD"
            className="w-52 rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm text-ink-900 shadow-input transition-colors focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          />
        </label>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <li className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-600" />
            {"Bachelor's premium over high school (median earnings)"}
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1180px] text-sm">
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
                      title={`${usd0(r.premium)} a year, margin of error ±${usd0(r.premiumMoe)}`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.premium / maxPremium) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usPremium / maxPremium) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-20 tabular-nums font-semibold text-ink-900">{usd0(r.premium)}</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.earnBa)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.earnHs)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.premiumRatio.toFixed(2)}x</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.baPlus.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.unempHs.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.unempBaPlus.toFixed(1)}%</td>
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
        {`Rank 1 is the state with the largest dollar premium of median bachelor's earnings over median high school earnings. The thin vertical mark on each bar is the U.S. premium (${usd0(usPremium)}); hover a bar for its margin of error. Earnings are medians for people 25 and over with earnings in the past 12 months, in ${acsYear} dollars before tax. Unemployment rates are for people 25 to 64 in the civilian labor force. The bachelor's-or-higher share is adults 25 and over with a bachelor's or graduate degree.`}
      </p>
    </div>
  );
}