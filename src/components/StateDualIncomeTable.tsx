"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface DualIncomeTableRow {
  rank: number;
  name: string;
  abbr: string;
  /** median family income of families with two earners, dollars a year */
  two: number;
  twoMoe: number;
  /** Census top-coded at $250,001: show as $250,000 or more, no MOE on the median */
  twoTopCoded: boolean;
  one: number;
  oneMoe: number;
  gain: number;
  gainMoe: number;
  twoOverOne: number;
  twoOverOneMoe: number;
  twoPlusShare: number;
  twoPlusShareMoe: number;
  oneShare: number;
  oneShareMoe: number;
  twoShare: number;
  twoShareMoe: number;
}

type SortKey =
  | "rank"
  | "name"
  | "two"
  | "one"
  | "gain"
  | "twoOverOne"
  | "twoPlusShare"
  | "oneShare"
  | "twoShare";

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "two", label: "Two-earner family median", align: "left" },
  { key: "one", label: "One-earner median", align: "right" },
  { key: "gain", label: "Gap", align: "right" },
  { key: "twoOverOne", label: "Two-earner ÷ one-earner", align: "right" },
  { key: "twoPlusShare", label: "Families with 2+ earners", align: "right" },
  { key: "oneShare", label: "Median-home payment, % of one-earner income", align: "right" },
  { key: "twoShare", label: "Median-home payment, % of two-earner income", align: "right" },
];

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

function twoLabel(r: Pick<DualIncomeTableRow, "two" | "twoTopCoded">) {
  return r.twoTopCoded ? "$250,000 or more" : usd0(r.two);
}

export function StateDualIncomeTable({
  rows,
  usTwo,
}: {
  rows: DualIncomeTableRow[];
  usTwo: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxTwo = Math.max(...rows.filter((r) => !r.twoTopCoded).map((r) => r.two));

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
            Median family income, two earners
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
                      title={
                        r.twoTopCoded
                          ? "$250,000 or more (Census top-coded; no margin of error published)"
                          : `${usd0(r.two)}, margin of error ±${usd0(r.twoMoe)}`
                      }
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{
                          width: `${r.twoTopCoded ? 100 : Math.min(100, (r.two / maxTwo) * 100)}%`,
                        }}
                      />
                      {!r.twoTopCoded && (
                        <div
                          className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                          style={{ left: `${(usTwo / maxTwo) * 100}%` }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="w-28 tabular-nums font-semibold text-ink-900">{twoLabel(r)}</span>
                  </div>
                  {!r.twoTopCoded && (
                    <span className="text-[0.65rem] text-ink-400">±{usd0(r.twoMoe)}</span>
                  )}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.oneMoe)}`}
                >
                  {usd0(r.one)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={
                    r.twoTopCoded
                      ? `At least ${usd0(r.gain)} (two-earner median is top-coded)`
                      : `Margin of error ±${usd0(r.gainMoe)}`
                  }
                >
                  {r.twoTopCoded ? `≥${usd0(r.gain)}` : usd0(r.gain)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={
                    r.twoTopCoded
                      ? `At least ${r.twoOverOne.toFixed(2)} (two-earner median is top-coded)`
                      : `Margin of error ±${r.twoOverOneMoe.toFixed(2)}`
                  }
                >
                  {r.twoTopCoded ? `≥${r.twoOverOne.toFixed(2)}` : r.twoOverOne.toFixed(2)}
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.twoPlusShareMoe.toFixed(1)} points`}
                >
                  {r.twoPlusShare.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${r.oneShareMoe.toFixed(1)} points (income only)`}
                >
                  {r.oneShare.toFixed(1)}%
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={
                    r.twoTopCoded
                      ? `At most ${r.twoShare.toFixed(1)}% (two-earner median is top-coded)`
                      : `Margin of error ±${r.twoShareMoe.toFixed(1)} points (income only)`
                  }
                >
                  {r.twoTopCoded ? `≤${r.twoShare.toFixed(1)}%` : `${r.twoShare.toFixed(1)}%`}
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
        Rank 1 is the highest median family income of families with two earners. The thin vertical mark on each
        bar is the U.S. median ({usd0(usTwo)}). DC's two-earner median is top-coded at $250,000 or more, so its
        gap, ratio, and two-earner payment share are lower or upper bounds. The last two columns are what-ifs at
        the mortgage affordability report's pinned terms (principal, interest, and property tax on the state's
        median home), not what families actually pay.
      </p>
    </div>
  );
}