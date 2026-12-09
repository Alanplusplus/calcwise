"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface IncomeByAgeTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** median household income of householders under 25, dollars a year */
  under25: number;
  under25Moe: number;
  /** 25 to 44 (the figure the rank is based on) */
  mid: number;
  midMoe: number;
  /** 45 to 64 */
  late: number;
  lateMoe: number;
  /** 65 and over */
  senior: number;
  seniorMoe: number;
  /** median of 65 and over divided by median of 45 to 64, as a percent */
  seniorOfLate: number;
  seniorOfLateMoe: number;
  /** payment on the median home as a percent of the 25-to-44 median income */
  paymentShare: number;
  paymentShareMoe: number;
}

type SortKey =
  | "rank"
  | "name"
  | "mid"
  | "under25"
  | "late"
  | "senior"
  | "seniorOfLate"
  | "paymentShare";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "mid", label: "Ages 25 to 44", align: "left" },
  { key: "under25", label: "Under 25", align: "right" },
  { key: "late", label: "Ages 45 to 64", align: "right" },
  { key: "senior", label: "65 and over", align: "right" },
  { key: "seniorOfLate", label: "65+ as % of 45 to 64", align: "right" },
  { key: "paymentShare", label: "Median-home payment, % of 25 to 44 income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

export function StateIncomeByAgeTable({
  rows,
  usMid,
}: {
  rows: IncomeByAgeTableRow[];
  usMid: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxMid = Math.max(...rows.map((r) => r.mid));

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
            Median household income, householder 25 to 44
          </li>
        </ul>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-card">
        <table className="w-full min-w-[1080px] text-sm">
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
                      title={`${usd0(r.mid)}, margin of error ±${usd0(r.midMoe)}`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.mid / maxMid) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usMid / maxMid) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-20 tabular-nums font-semibold text-ink-900">{usd0(r.mid)}</span>
                  </div>
                  <span className="text-[0.65rem] text-ink-400">±{usd0(r.midMoe)}</span>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.under25Moe)}`}
                >
                  {usd0(r.under25)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.lateMoe)}`}
                >
                  {usd0(r.late)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.seniorMoe)}`}
                >
                  {usd0(r.senior)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.seniorOfLateMoe.toFixed(1)} points`}
                >
                  {r.seniorOfLate.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.paymentShareMoe.toFixed(1)} points (income only)`}
                >
                  {r.paymentShare.toFixed(1)}%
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
        Rank 1 is the highest median household income for householders 25 to 44. The thin vertical mark on
        each bar is the U.S. median ({usd0(usMid)}). The last column is the monthly payment on each state's
        median home (principal, interest, and property tax at the mortgage affordability report's terms)
        divided by the 25-to-44 median income per month; it is a what-if, not what buyers actually pay.
      </p>
    </div>
  );
}
