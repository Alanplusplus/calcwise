/**
 * Data and calculations for the "Investment Income by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year) were read on 2026-12-01 from the Census Bureau's table-based ACS Summary
 * File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData, files
 * acsdt1y2025-b19054, -b19064, and -b19025). The Census API requires a key and was not used. Row labels
 * were checked against the Census variable list (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, the households total (B19054_001) and the households with interest,
 * dividends, or net rental income (B19054_002), the aggregate dollars of that income (B19064_001), and
 * the aggregate income of all households from every source (B19025_001), each with its published margin
 * of error. Means are aggregate dollars divided by the households that report the income, or by all
 * households; the margin of a share or a ratio follows the ACS General Handbook, chapter 8.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). In all 52 rows households with plus without the income equal the household total, and the
 * household total equals B19055_001, the count the retirement income report stores. The 51 state and DC
 * rows add up exactly to the U.S. row for households and for households with the income. The two dollar
 * aggregates add up to within $100 of the U.S. row, because the Census Bureau rounds each published
 * aggregate to a multiple of $100. No cell is missing or a Census placeholder.
 *
 * Median household income (B19013) is NOT stored again here: it comes from the mortgage affordability
 * report's STATE_ROWS, so all the reports use the same income figures. The guard below fails the build if
 * that report moves to a different ACS year before this one does.
 *
 * What the ACS counts: one survey line asks for interest, dividends, net rental income, royalty income,
 * and income from estates and trusts together. It does not ask for balances, capital gains, or the growth
 * of money inside a retirement account, and it cannot separate a bank's interest from a landlord's rent.
 * The balance behind the income (`balanceAtYield`) is a what-if: the income divided by one assumed yield.
 */

import { REPORT as AFFORDABILITY_REPORT, STATE_ROWS, US_ROW, pct1, usd0 } from "./mortgage-affordability-by-state";
import { ratio, share, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "investment-income-by-state",
  path: "/reports/investment-income-by-state",
  csvPath: "/reports/investment-income-by-state/data.csv",
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
  /** Yield used to express a yearly income as the money that would produce it. A what-if, not a measurement. */
  yieldPct: 4,
} as const;

if (AFFORDABILITY_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `investment-income-by-state uses ACS ${REPORT.acsYear} but mortgage-affordability-by-state now uses ACS ` +
      `${AFFORDABILITY_REPORT.acsYear}. Refresh the rows in src/lib/reports/investment-income-by-state.ts ` +
      `(tables B19054, B19064, B19025) in the same change.`,
  );
}

/** The balance that would produce a yearly income at a given yield, in percent. */
export const balanceAtYield = (yearlyIncome: number, yieldPct: number) => yearlyIncome / (yieldPct / 100);

export const REPORT_SOURCES = {
  acsInvestment: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19054 (interest, dividends, or net rental income for households)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19054",
  },
  acsInvestmentAggregate: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19064 (aggregate interest, dividends, or net rental income for households)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19064",
  },
  acsAggregateIncome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19025 (aggregate household income)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19025",
  },
  acsIncome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19013 (median household income), used for the median-income column",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19013",
  },
  acsFile: {
    label: "Census Bureau, 2025 ACS 1-year Summary File, table-based format (released Oct. 29, 2026)",
    href: "https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/",
  },
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (Income in the Past 12 Months)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  irsPermanentFundDividend: {
    label: "Internal Revenue Service, FAQ: Is a Permanent Fund Dividend received by a resident of Alaska taxable? (Schedule 1, line 8g)",
    href: "https://www.irs.gov/faqs/interest-dividends-other-types-of-income/1099-misc-independent-contractors-and-self-employed/1099-misc-independent-contractors-and-self-employed-6",
  },
} as const;

export interface InvestmentRow {
  fips: string;
  abbr: string;
  /** B19054_001: households */
  hh: number;
  hhMoe: number;
  /** B19054_002: households with interest, dividends, or net rental income */
  inv: number;
  invMoe: number;
  /** B19064_001: aggregate interest, dividends, and net rental income of households, dollars */
  invAgg: number;
  invAggMoe: number;
  /** B19025_001: aggregate income of all households from every source, dollars */
  incAgg: number;
  incAggMoe: number;
}

export const US_INVESTMENT_ROW: InvestmentRow =
{ fips: "00", abbr: "US", hh: 134063422, hhMoe: 130863, inv: 28164509, invMoe: 147428, invAgg: 888136108100, invAggMoe: 11144298632, incAgg: 15918618037400, incAggMoe: 40575950926 };

const INVESTMENT_ROWS: InvestmentRow[] = [
  { fips: "01", abbr: "AL", hh: 2070835, hhMoe: 13313, inv: 333284, invMoe: 8855, invAgg: 7735644800, invAggMoe: 660433552, incAgg: 193995208700, incAggMoe: 2951395211 },
  { fips: "02", abbr: "AK", hh: 278920, hhMoe: 3561, inv: 139638, invMoe: 5014, invAgg: 1813884400, invAggMoe: 213425735, incAgg: 34450305500, incAggMoe: 1215064718 },
  { fips: "04", abbr: "AZ", hh: 3040935, hhMoe: 13096, inv: 642434, invMoe: 13005, invAgg: 22226744000, invAggMoe: 1477402549, incAgg: 341855908100, incAggMoe: 4590788823 },
  { fips: "05", abbr: "AR", hh: 1277805, hhMoe: 8667, inv: 212799, invMoe: 7635, invAgg: 6458663100, invAggMoe: 881477744, incAgg: 116911217000, incAggMoe: 2355772613 },
  { fips: "06", abbr: "CA", hh: 13898622, hhMoe: 27332, inv: 3177563, invMoe: 31625, invAgg: 132671608000, invAggMoe: 3619112080, incAgg: 2016321803600, incAggMoe: 10708322229 },
  { fips: "08", abbr: "CO", hh: 2483142, hhMoe: 10139, inv: 631328, invMoe: 12684, invAgg: 22683473800, invAggMoe: 1586767626, incAgg: 332374967500, incAggMoe: 4282361377 },
  { fips: "09", abbr: "CT", hh: 1456915, hhMoe: 7398, inv: 351294, invMoe: 9593, invAgg: 13392216100, invAggMoe: 1305638010, incAgg: 210415888100, incAggMoe: 3750924665 },
  { fips: "10", abbr: "DE", hh: 422123, hhMoe: 4587, inv: 98864, invMoe: 5133, invAgg: 2326597600, invAggMoe: 364644045, incAgg: 50266110400, incAggMoe: 1541311465 },
  { fips: "11", abbr: "DC", hh: 333195, hhMoe: 4240, inv: 94383, invMoe: 5110, invAgg: 3535599400, invAggMoe: 608661983, incAgg: 52524446200, incAggMoe: 1624077049 },
  { fips: "12", abbr: "FL", hh: 9326796, hhMoe: 31150, inv: 1956588, invMoe: 27897, invAgg: 84716032900, invAggMoe: 3430283473, incAgg: 1064454730300, incAggMoe: 10347108901 },
  { fips: "13", abbr: "GA", hh: 4269857, hhMoe: 14138, inv: 712920, invMoe: 16150, invAgg: 20971181200, invAggMoe: 1549641619, incAgg: 480121989300, incAggMoe: 4434634432 },
  { fips: "15", abbr: "HI", hh: 500883, hhMoe: 5945, inv: 151273, invMoe: 5277, invAgg: 5193212300, invAggMoe: 576481776, incAgg: 69714748200, incAggMoe: 1996549314 },
  { fips: "16", abbr: "ID", hh: 765200, hhMoe: 5511, inv: 169627, invMoe: 6001, invAgg: 5418177100, invAggMoe: 760413914, incAgg: 83320484500, incAggMoe: 1843728655 },
  { fips: "17", abbr: "IL", hh: 5134283, hhMoe: 13761, inv: 1098896, invMoe: 16594, invAgg: 28637882900, invAggMoe: 1369077533, incAgg: 611823438800, incAggMoe: 5348704379 },
  { fips: "18", abbr: "IN", hh: 2816686, hhMoe: 9835, inv: 485243, invMoe: 10620, invAgg: 12215342400, invAggMoe: 1052012437, incAgg: 277981810300, incAggMoe: 3517150040 },
  { fips: "19", abbr: "IA", hh: 1355504, hhMoe: 6652, inv: 303024, invMoe: 6408, invAgg: 8083147200, invAggMoe: 625115193, incAgg: 136920261800, incAggMoe: 2233198274 },
  { fips: "20", abbr: "KS", hh: 1205638, hhMoe: 6563, inv: 257480, invMoe: 6890, invAgg: 6098973800, invAggMoe: 559879179, incAgg: 126595894300, incAggMoe: 2224155659 },
  { fips: "21", abbr: "KY", hh: 1885581, hhMoe: 9687, inv: 302076, invMoe: 8571, invAgg: 7317315000, invAggMoe: 612670900, incAgg: 172486698400, incAggMoe: 2766829585 },
  { fips: "22", abbr: "LA", hh: 1855847, hhMoe: 11110, inv: 281514, invMoe: 9959, invAgg: 7315766300, invAggMoe: 637206181, incAgg: 168896997200, incAggMoe: 2662412376 },
  { fips: "23", abbr: "ME", hh: 620759, hhMoe: 6210, inv: 148998, invMoe: 5768, invAgg: 4093164800, invAggMoe: 524037708, incAgg: 67771012600, incAggMoe: 1597818806 },
  { fips: "24", abbr: "MD", hh: 2428843, hhMoe: 9986, inv: 550636, invMoe: 12718, invAgg: 16151139500, invAggMoe: 1002911319, incAgg: 345198111900, incAggMoe: 4286580582 },
  { fips: "25", abbr: "MA", hh: 2827794, hhMoe: 12938, inv: 726652, invMoe: 12875, invAgg: 26086002100, invAggMoe: 1646190822, incAgg: 423306398500, incAggMoe: 5256701082 },
  { fips: "26", abbr: "MI", hh: 4150990, hhMoe: 12914, inv: 818169, invMoe: 13992, invAgg: 20392735300, invAggMoe: 1289859469, incAgg: 429307341200, incAggMoe: 4089181919 },
  { fips: "27", abbr: "MN", hh: 2391870, hhMoe: 8635, inv: 565707, invMoe: 9904, invAgg: 14856040900, invAggMoe: 934684083, incAgg: 291668061000, incAggMoe: 3380608232 },
  { fips: "28", abbr: "MS", hh: 1197317, hhMoe: 8286, inv: 148728, invMoe: 6531, invAgg: 3530597900, invAggMoe: 703141317, incAgg: 97671673900, incAggMoe: 1981232021 },
  { fips: "29", abbr: "MO", hh: 2604619, hhMoe: 11993, inv: 507673, invMoe: 9072, invAgg: 13168332400, invAggMoe: 1280337308, incAgg: 266972434000, incAggMoe: 3384329700 },
  { fips: "30", abbr: "MT", hh: 481275, hhMoe: 4632, inv: 131366, invMoe: 5283, invAgg: 3769131200, invAggMoe: 460099579, incAgg: 49829643500, incAggMoe: 1431296855 },
  { fips: "31", abbr: "NE", hh: 827249, hhMoe: 4929, inv: 179606, invMoe: 6018, invAgg: 5546284600, invAggMoe: 943121464, incAgg: 90186926100, incAggMoe: 2029481008 },
  { fips: "32", abbr: "NV", hh: 1245703, hhMoe: 8030, inv: 251456, invMoe: 9017, invAgg: 8680053900, invAggMoe: 871372980, incAgg: 144116408500, incAggMoe: 3327844279 },
  { fips: "33", abbr: "NH", hh: 574089, hhMoe: 5217, inv: 155715, invMoe: 6223, invAgg: 4907408900, invAggMoe: 550015163, incAgg: 79499348500, incAggMoe: 1747211712 },
  { fips: "34", abbr: "NJ", hh: 3565008, hhMoe: 10954, inv: 884186, invMoe: 15817, invAgg: 25560062500, invAggMoe: 1291787746, incAgg: 533421844900, incAggMoe: 5985331122 },
  { fips: "35", abbr: "NM", hh: 863010, hhMoe: 7332, inv: 167235, invMoe: 6762, invAgg: 5760394400, invAggMoe: 797263636, incAgg: 83766776900, incAggMoe: 1753230931 },
  { fips: "36", abbr: "NY", hh: 7867612, hhMoe: 17339, inv: 1674297, invMoe: 20601, invAgg: 57942113100, invAggMoe: 3215422313, incAgg: 1048757238600, incAggMoe: 10273312115 },
  { fips: "37", abbr: "NC", hh: 4539531, hhMoe: 17005, inv: 866227, invMoe: 15592, invAgg: 24368907600, invAggMoe: 1219321480, incAgg: 485377280900, incAggMoe: 5272223952 },
  { fips: "38", abbr: "ND", hh: 352013, hhMoe: 3073, inv: 81575, invMoe: 4441, invAgg: 2443974000, invAggMoe: 379282890, incAgg: 37449654000, incAggMoe: 1114941119 },
  { fips: "39", abbr: "OH", hh: 4957873, hhMoe: 12038, inv: 937423, invMoe: 16181, invAgg: 21627322000, invAggMoe: 1321709647, incAgg: 500019723900, incAggMoe: 4160245797 },
  { fips: "40", abbr: "OK", hh: 1616177, hhMoe: 6690, inv: 286019, invMoe: 7399, invAgg: 7775656700, invAggMoe: 801828009, incAgg: 151627955300, incAggMoe: 1972487548 },
  { fips: "41", abbr: "OR", hh: 1745361, hhMoe: 9072, inv: 426356, invMoe: 11457, invAgg: 12483108100, invAggMoe: 951530084, incAgg: 199416816700, incAggMoe: 2964952704 },
  { fips: "42", abbr: "PA", hh: 5405581, hhMoe: 14199, inv: 1240524, invMoe: 18324, invAgg: 31945246300, invAggMoe: 1703138671, incAgg: 604098010600, incAggMoe: 4701602229 },
  { fips: "44", abbr: "RI", hh: 450467, hhMoe: 4304, inv: 105908, invMoe: 5457, invAgg: 2758866900, invAggMoe: 392256887, incAgg: 55514592900, incAggMoe: 2078259502 },
  { fips: "45", abbr: "SC", hh: 2296350, hhMoe: 12026, inv: 408877, invMoe: 11064, invAgg: 12550862000, invAggMoe: 989375511, incAgg: 232620859500, incAggMoe: 3354763786 },
  { fips: "46", abbr: "SD", hh: 387580, hhMoe: 3932, inv: 90447, invMoe: 3913, invAgg: 2590397600, invAggMoe: 368248053, incAgg: 40330225500, incAggMoe: 1351320046 },
  { fips: "47", abbr: "TN", hh: 2954096, hhMoe: 11880, inv: 558878, invMoe: 11595, invAgg: 14220419800, invAggMoe: 1174159191, incAgg: 310265772400, incAggMoe: 4450046873 },
  { fips: "48", abbr: "TX", hh: 11607274, hhMoe: 26154, inv: 2043192, invMoe: 22435, invAgg: 65353068900, invAggMoe: 2799866072, incAgg: 1343947101300, incAggMoe: 8995306980 },
  { fips: "49", abbr: "UT", hh: 1208124, hhMoe: 6720, inv: 259678, invMoe: 8360, invAgg: 7636247700, invAggMoe: 816062926, incAgg: 152963345500, incAggMoe: 2489962431 },
  { fips: "50", abbr: "VT", hh: 285750, hhMoe: 2748, inv: 83460, invMoe: 4966, invAgg: 2178234000, invAggMoe: 339231440, incAgg: 32579864600, incAggMoe: 1161864834 },
  { fips: "51", abbr: "VA", hh: 3480219, hhMoe: 10199, inv: 824876, invMoe: 14386, invAgg: 24192818500, invAggMoe: 1340228939, incAgg: 470322694000, incAggMoe: 4978984530 },
  { fips: "53", abbr: "WA", hh: 3180129, hhMoe: 10710, inv: 854587, invMoe: 14264, invAgg: 28230949400, invAggMoe: 1835574521, incAgg: 447430908200, incAggMoe: 4851622202 },
  { fips: "54", abbr: "WV", hh: 747801, hhMoe: 6569, inv: 117377, invMoe: 4776, invAgg: 2088472300, invAggMoe: 392844602, incAgg: 62293365900, incAggMoe: 1403595442 },
  { fips: "55", abbr: "WI", hh: 2567583, hhMoe: 9080, inv: 599456, invMoe: 10747, invAgg: 13999701100, invAggMoe: 1286603891, incAgg: 271088911100, incAggMoe: 3089822031 },
  { fips: "56", abbr: "WY", hh: 256608, hhMoe: 3485, inv: 68997, invMoe: 3428, invAgg: 2436931300, invAggMoe: 524516277, incAgg: 28364826700, incAggMoe: 1246803489 },
];

export interface InvestmentResult extends InvestmentRow {
  name: string;
  /** 1 = the most investment income per household */
  rank: number;
  /** B19013 median household income */
  income: number;
  /** households with interest, dividends, or net rental income, as a share of all households */
  invShare: Share;
  /** mean investment income of the households that report it, dollars a year */
  invMean: Ratio;
  /** investment income dollars per household, counting households with none */
  invPerHh: Ratio;
  /** investment income as a share of the aggregate income of all households */
  incomeShare: Share;
  /** investment income per household divided by the report's assumed yield: the what-if balance behind it */
  balancePerHh: Ratio;
}

function compute(row: InvestmentRow, name: string, income: number): Omit<InvestmentResult, "rank"> {
  const invPerHh = ratio(row.invAgg, row.invAggMoe, row.hh, row.hhMoe);
  return {
    ...row,
    name,
    income,
    invShare: share(row.inv, row.invMoe, row.hh, row.hhMoe),
    invMean: ratio(row.invAgg, row.invAggMoe, row.inv, row.invMoe),
    invPerHh,
    incomeShare: share(row.invAgg, row.invAggMoe, row.incAgg, row.incAggMoe),
    balancePerHh: {
      value: balanceAtYield(invPerHh.value, REPORT.yieldPct),
      moe: balanceAtYield(invPerHh.moe, REPORT.yieldPct),
    },
  };
}

/** All 50 states and DC, ranked from the most to the least investment income per household. */
export const STATE_RESULTS: InvestmentResult[] = INVESTMENT_ROWS.map((row) => {
  const base = STATE_ROWS.find((s) => s.fips === row.fips);
  if (!base) throw new Error(`Missing income input for FIPS ${row.fips}`);
  if (base.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  return compute(row, base.name, base.income);
})
  .sort((a, b) => b.invPerHh.value - a.invPerHh.value)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<InvestmentResult, "rank"> = compute(US_INVESTMENT_ROW, "United States", US_ROW.income);

export function getStateResult(abbr: string): InvestmentResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_most_investment_income_per_household",
  "state",
  "abbr",
  "fips",
  "households",
  "households_with_investment_income",
  "households_with_investment_income_pct",
  "households_with_investment_income_moe90_pts",
  "investment_income_aggregate_usd",
  "investment_income_mean_per_recipient_household_usd",
  "investment_income_mean_per_recipient_household_moe90_usd",
  "investment_income_per_household_usd",
  "investment_income_per_household_moe90_usd",
  "investment_income_pct_of_aggregate_household_income",
  "investment_income_pct_of_aggregate_household_income_moe90_pts",
  "aggregate_household_income_usd",
  "implied_balance_per_household_at_assumed_yield_usd",
  "implied_balance_per_household_at_assumed_yield_moe90_usd",
  "median_household_income_usd",
] as const;

function csvLine(r: InvestmentResult | (Omit<InvestmentResult, "rank"> & { rank?: number })): string {
  const cells: (string | number)[] = [
    r.rank ?? "",
    r.name,
    r.abbr,
    r.fips,
    r.hh,
    r.inv,
    round(r.invShare.pct, 2),
    round(r.invShare.moe, 2),
    r.invAgg,
    round(r.invMean.value),
    round(r.invMean.moe),
    round(r.invPerHh.value),
    round(r.invPerHh.moe),
    round(r.incomeShare.pct, 2),
    round(r.incomeShare.moe, 2),
    r.incAgg,
    round(r.balancePerHh.value),
    round(r.balancePerHh.moe),
    r.income,
  ];
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
