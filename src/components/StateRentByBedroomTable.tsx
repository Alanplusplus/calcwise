"use client";

import { useMemo, useState } from "react";
import { StateNameLink } from "./StateNameLink";

export interface RentByBedroomTableRow {
  rank: number;
  name: string;
  abbr: string;
  twoBr: number;
  twoBrMoe: number;
  studio: number;
  studioMoe: number;
  oneBr: number;
  oneBrMoe: number;
  threeBr: number;
  threeBrMoe: number;
  splitSaving: number;
  splitSavingMoe: number;
  need2Br: number;
  need2BrMoe: number;
  hourly2Br: number;
  hourly2BrMoe: number;
}

type SortKey =
  | "rank"
  | "name"
  | "twoBr"
  | "studio"
  | "oneBr"
  | "threeBr"
  | "splitSaving"
  | "need2Br"
  | "hourly2Br";

const usd0 = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    n,
  );

const wage = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

const columns: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "rank", label: "Rank", align: "left" },
  { key: "name", label: "State", align: "left" },
  { key: "twoBr", label: "2 bedrooms", align: "left" },
  { key: "studio", label: "Studio", align: "right" },
  { key: "oneBr", label: "1 bedroom", align: "right" },
  { key: "threeBr", label: "3 bedrooms", align: "right" },
  { key: "splitSaving", label: "Roommate saving", align: "right" },
  { key: "need2Br", label: "Income for 2BR at 30%", align: "right" },
  { key: "hourly2Br", label: "Hourly for 2BR", align: "right" },
];

export function StateRentByBedroomTable({
  rows,
  usTwoBr,
}: {
  rows: RentByBedroomTableRow[];
  usTwoBr: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");

  const maxTwoBr = Math.max(...rows.map((r) => r.twoBr));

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
            Median gross rent, 2 bedrooms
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
                      title={`${usd0(r.twoBr)} a month, margin of error ±${usd0(r.twoBrMoe)}`}
                    >
                      <div
                        className="h-2.5 rounded-full bg-brand-600"
                        style={{ width: `${(r.twoBr / maxTwoBr) * 100}%` }}
                      />
                      <div
                        className="absolute top-[-2px] h-[14px] w-px bg-ink-700"
                        style={{ left: `${(usTwoBr / maxTwoBr) * 100}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="tabular-nums">
                      <span className="font-semibold text-ink-900">{usd0(r.twoBr)}</span>
                      <span className="block text-[0.6875rem] text-ink-500">±{usd0(r.twoBrMoe)}</span>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(r.studio)}
                  <span className="block text-[0.6875rem] text-ink-500">±{usd0(r.studioMoe)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(r.oneBr)}
                  <span className="block text-[0.6875rem] text-ink-500">±{usd0(r.oneBrMoe)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(r.threeBr)}
                  <span className="block text-[0.6875rem] text-ink-500">±{usd0(r.threeBrMoe)}</span>
                </td>
                <td
                  className="px-3 py-2 text-right tabular-nums text-ink-700"
                  title={`Margin of error ±${usd0(r.splitSavingMoe)}`}
                >
                  {usd0(r.splitSaving)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(r.need2Br)}
                  <span className="block text-[0.6875rem] text-ink-500">±{usd0(r.need2BrMoe)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {wage(r.hourly2Br)}
                  <span className="block text-[0.6875rem] text-ink-500">±{wage(r.hourly2BrMoe)}</span>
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
        Rank 1 is the highest median gross rent for 2 bedrooms. The bar shows that rent; the thin vertical mark
        is the U.S. figure ({usd0(usTwoBr)}). Roommate saving is one-bedroom rent minus half of the 2-bedroom
        median (what one person saves by splitting a 2BR instead of renting a 1BR alone). Income and hourly
        figures use the 30% housing cost line and {`2,080`} paid hours a year. Margins are 90% ACS margins.
        Medians for 4 and 5+ bedrooms are in the CSV; they are often noisier than studio through 3.
      </p>
    </div>
  );
}