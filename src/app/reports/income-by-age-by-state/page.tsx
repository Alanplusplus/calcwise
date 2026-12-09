import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateIncomeByAgeTable } from "@/components/StateIncomeByAgeTable";
import {
  AFFORDABILITY_PINNED,
  AGE,
  AGE_GROUPS,
  CSV_HEADER,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  correlation,
  millions,
  pct1,
  usShareBelow,
  usd0,
  type IncomeAgeResult,
} from "@/lib/reports/income-by-age-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Household Income by Age by State: Who Earns What";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

const ORDINALS = new Intl.PluralRules("en-US", { type: "ordinal" });
const SUFFIX: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
const ordinal = (n: number) => `${n}${SUFFIX[ORDINALS.select(n)]}`;

type Result = IncomeAgeResult;

const YOUNG = AGE.under25;
const MID = AGE.from25to44;
const LATE = AGE.from45to64;
const OLD = AGE.over65;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));
const medianOf = (r: { ages: Result["ages"] }, age: number) => r.ages[age].median.value;

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;

// 25 to 44 (the ranking column)
const byMid = STATE_RESULTS;
const midHigh = byMid[0];
const midSecond = byMid[1];
const midLow = byMid[total - 1];
const midTop = byMid.slice(0, 5);
const midBottom = byMid.slice(-5).reverse();
const midAt100k = STATE_RESULTS.filter((r) => medianOf(r, MID) >= 100_000).length;
const midTie = Math.abs(medianOf(midHigh, MID) - medianOf(midSecond, MID)) <
  Math.hypot(midHigh.ages[MID].median.moe, midSecond.ages[MID].median.moe);
const midSpread = medianOf(midHigh, MID) / medianOf(midLow, MID);

// 45 to 64
const byLate = sortedBy((r) => medianOf(r, LATE));
const lateHigh = byLate[0];
const lateLow = byLate[total - 1];
const lateAt100k = STATE_RESULTS.filter((r) => medianOf(r, LATE) >= 100_000).length;
const lateAt120k = STATE_RESULTS.filter((r) => medianOf(r, LATE) >= 120_000).length;

// 65 and over
const byOld = sortedBy((r) => medianOf(r, OLD));
const oldHigh = byOld[0];
const oldLow = byOld[total - 1];
const oldAt60k = STATE_RESULTS.filter((r) => medianOf(r, OLD) >= 60_000).length;

// under 25
const byYoung = sortedBy((r) => medianOf(r, YOUNG));
const youngHigh = byYoung[0];
const youngLow = byYoung[total - 1];
const youngMoe5k = STATE_RESULTS.filter((r) => r.ages[YOUNG].median.moe >= 5_000).length;

// Where income peaks
const peakLate = STATE_RESULTS.filter((r) => r.peakAge === LATE).length;
const peakMid = STATE_RESULTS.filter((r) => r.peakAge === MID).map((r) => r.abbr).sort();
const risesAfter44 = STATE_RESULTS.filter((r) => r.lateOverMid.value - 1 > r.lateOverMid.moe).length;
const fallsAfter44 = STATE_RESULTS.filter((r) => 1 - r.lateOverMid.value > r.lateOverMid.moe).length;
const byRise = sortedBy((r) => r.lateOverMid.value);
const riseHigh = byRise[0];
const riseTop = byRise.slice(0, 4);
const riseLow = byRise[total - 1];

// After 65
const bySenior = sortedBy((r) => r.seniorOverLate.value);
const seniorHigh = bySenior[0];
const seniorTop = bySenior.slice(0, 3);
const seniorLow = bySenior[total - 1];
const seniorBottom = bySenior.slice(-3).reverse();

// Share of households with $100,000 or more, ages 25 to 44
const byHigh = sortedBy((r) => r.ages[MID].over100k.pct);
const highTop = byHigh.slice(0, 3);
const highBottom = byHigh.slice(-3).reverse();

// Payment on the median home against the 25-to-44 median income
const byPay = sortedBy((r) => r.paymentShare.pct);
const payTop = byPay.slice(0, 3);
const payBottom = byPay.slice(-3).reverse();
const payAbove28 = STATE_RESULTS.filter((r) => r.paymentShare.pct > AFFORDABILITY_PINNED.guidelinePct).length;
const corrIncomePay = correlation(
  STATE_RESULTS.map((r) => medianOf(r, MID)),
  STATE_RESULTS.map((r) => r.paymentShare.pct),
);
const corrMidLate = correlation(
  STATE_RESULTS.map((r) => medianOf(r, MID)),
  STATE_RESULTS.map((r) => medianOf(r, LATE)),
);
const corrMidOld = correlation(
  STATE_RESULTS.map((r) => medianOf(r, MID)),
  STATE_RESULTS.map((r) => medianOf(r, OLD)),
);

const dc = STATE_RESULTS.find((r) => r.abbr === "DC")!;

const ageCurveRows = AGE_GROUPS.map((g, i) => {
  const byAge = sortedBy((r) => r.ages[i].median.value);
  const hi = byAge[0];
  const lo = byAge[total - 1];
  const a = us.ages[i];
  return {
    label: g.label,
    median: a.median.value,
    moe: a.median.moe,
    hhShare: a.hhShare.pct,
    under50k: a.under50k.pct,
    over100k: a.over100k.pct,
    over200k: a.over200k.pct,
    highName: short(hi),
    highValue: hi.ages[i].median.value,
    lowName: short(lo),
    lowValue: lo.ages[i].median.value,
  };
});

const PERCENTILE_INCOMES = [50_000, 75_000, 100_000, 150_000, 200_000];
const percentileRows = PERCENTILE_INCOMES.map((income) => ({
  income,
  shares: AGE_GROUPS.map((_, a) => usShareBelow(a, income)),
}));
const at100k = percentileRows[2].shares;

if (
  midHigh.abbr !== "DC" ||
  midSecond.abbr !== "MA" ||
  !midTie ||
  midLow.abbr !== "MS" ||
  midTop.map((r) => r.abbr).join(",") !== "DC,MA,NH,NJ,WA" ||
  midBottom.map((r) => r.abbr).join(",") !== "MS,LA,AR,WV,OK" ||
  midAt100k !== 17 ||
  midSpread < 1.95 ||
  midSpread > 2.05 ||
  lateHigh.abbr !== "MD" ||
  lateLow.abbr !== "MS" ||
  lateAt100k !== 30 ||
  lateAt120k !== 14 ||
  oldHigh.abbr !== "HI" ||
  oldLow.abbr !== "WV" ||
  oldAt60k !== 30 ||
  youngHigh.abbr !== "HI" ||
  youngLow.abbr !== "MS" ||
  youngMoe5k !== 15 ||
  peakLate !== 48 ||
  peakMid.join(",") !== "DC,NM,WV" ||
  risesAfter44 !== 38 ||
  fallsAfter44 !== 0 ||
  riseHigh.abbr !== "UT" ||
  riseTop.map((r) => r.abbr).join(",") !== "UT,AK,DE,MD" ||
  riseLow.abbr !== "DC" ||
  seniorHigh.abbr !== "WY" ||
  seniorTop.map((r) => r.abbr).join(",") !== "WY,HI,NM" ||
  seniorLow.abbr !== "MA" ||
  seniorBottom.map((r) => r.abbr).join(",") !== "MA,UT,DC" ||
  highTop.map((r) => r.abbr).join(",") !== "NH,MA,DC" ||
  highBottom.map((r) => r.abbr).join(",") !== "MS,AR,WV" ||
  payTop.map((r) => r.abbr).join(",") !== "HI,CA,DC" ||
  payBottom.map((r) => r.abbr).join(",") !== "WV,IA,AL" ||
  payAbove28 !== 25 ||
  corrIncomePay < 0.62 ||
  corrIncomePay > 0.72 ||
  corrMidLate < 0.9 ||
  corrMidOld < 0.78 ||
  corrMidOld > 0.86 ||
  medianOf(us, LATE) <= medianOf(us, MID) ||
  medianOf(us, MID) <= medianOf(us, OLD) ||
  medianOf(us, OLD) <= medianOf(us, YOUNG) ||
  us.paymentShare.pct <= AFFORDABILITY_PINNED.guidelinePct ||
  at100k[YOUNG] < 80 ||
  at100k[MID] < 50 ||
  at100k[MID] > 54 ||
  at100k[LATE] < 46 ||
  at100k[LATE] > 50 ||
  at100k[OLD] < 68 ||
  at100k[OLD] > 72 ||
  dc.lateOverMid.value >= 1
) {
  throw new Error(
    "The income-by-age findings no longer match the data. Rewrite rankings, the peak-age findings, the percentile text, and the correlation findings.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  under25: r.ages[YOUNG].median.value,
  under25Moe: r.ages[YOUNG].median.moe,
  mid: r.ages[MID].median.value,
  midMoe: r.ages[MID].median.moe,
  late: r.ages[LATE].median.value,
  lateMoe: r.ages[LATE].median.moe,
  senior: r.ages[OLD].median.value,
  seniorMoe: r.ages[OLD].median.moe,
  seniorOfLate: r.seniorOverLate.value * 100,
  seniorOfLateMoe: r.seniorOverLate.moe * 100,
  paymentShare: r.paymentShare.pct,
  paymentShareMoe: r.paymentShare.moe,
}));

const extremeRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: `${short(midHigh)} (highest 25-to-44 median)`, r: midHigh },
  { label: `${short(midLow)} (lowest 25-to-44 median)`, r: midLow },
  { label: `${short(lateHigh)} (highest 45-to-64 median)`, r: lateHigh },
  { label: `${short(oldHigh)} (highest median at 65 and over and under 25)`, r: oldHigh },
  { label: `${short(riseHigh)} (largest rise after 44)`, r: riseHigh },
];

const findings: { lead: string; body: string }[] = [
  {
    lead: `The median U.S. household headed by someone 25 to 44 has ${usd0(medianOf(us, MID))} of income a year; at 45 to 64 it is ${usd0(medianOf(us, LATE))}.`,
    body: `That is ${((us.lateOverMid.value - 1) * 100).toFixed(1)}% more at 45 to 64, with a margin of error of ±${(us.lateOverMid.moe * 100).toFixed(1)} points on the ratio. The 45-to-64 median is the highest of the four age groups in ${peakLate} of ${total} places. ${longList(peakMid.map((abbr) => short(STATE_RESULTS.find((s) => s.abbr === abbr)!)))} are the exceptions, and in each the difference is inside the margin of error. In ${risesAfter44} places the 45-to-64 median is above the 25-to-44 median by more than the margin of error on the ratio; in none is it below by more than that margin.`,
  },
  {
    lead: `Median household income falls to ${usd0(medianOf(us, OLD))} at 65 and over, ${pct1(us.seniorOverLate.value * 100)} of the 45-to-64 median.`,
    body: `The 65-and-over median is ${usd0(medianOf(oldHigh, OLD))} in ${short(oldHigh)} and ${usd0(medianOf(oldLow, OLD))} in ${short(oldLow)}; ${oldAt60k} of ${total} places are at or above $60,000. The drop is smallest in ${longList(seniorTop.map((r) => `${short(r)} (${pct1(r.seniorOverLate.value * 100)})`))} and largest in ${longList(seniorBottom.map((r) => `${short(r)} (${pct1(r.seniorOverLate.value * 100)})`))}. These are households with a householder 65 or older, so they mix retirees with people still working.`,
  },
  {
    lead: `Households headed by someone 25 to 44 earn from ${usd0(medianOf(midLow, MID))} in ${short(midLow)} to ${usd0(medianOf(midHigh, MID))} in ${short(midHigh)}, a ${midSpread.toFixed(2)}-to-1 spread.`,
    body: `${short(midHigh)} and ${short(midSecond)} are a statistical tie at the top (the difference of ${usd0(medianOf(midHigh, MID) - medianOf(midSecond, MID))} is inside the combined margin of error of ±${usd0(Math.hypot(midHigh.ages[MID].median.moe, midSecond.ages[MID].median.moe))}). The top five are ${longList(midTop.map((r) => `${short(r)} (${usd0(medianOf(r, MID))})`))}; the lowest five are ${longList(midBottom.map((r) => `${short(r)} (${usd0(medianOf(r, MID))})`))}. ${midAt100k} of ${total} places have a 25-to-44 median of $100,000 or more.`,
  },
  {
    lead: `A household income of $100,000 is above ${pct1(at100k[YOUNG])} of households under 25, ${pct1(at100k[MID])} of those 25 to 44, ${pct1(at100k[LATE])} of those 45 to 64, and ${pct1(at100k[OLD])} of those 65 and over.`,
    body: `Those are exact shares of U.S. households with income below $100,000 in each age group, summed from the published brackets of table B19037. For the 25-to-44 group the share of households at $100,000 or more is ${pct1(us.ages[MID].over100k.pct)}; it runs from ${pct1(highBottom[0].ages[MID].over100k.pct)} in ${short(highBottom[0])} to ${pct1(highTop[0].ages[MID].over100k.pct)} in ${short(highTop[0])}, with ${longList(highTop.slice(1).map((r) => `${short(r)} (${pct1(r.ages[MID].over100k.pct)})`))} next.`,
  },
  {
    lead: `Low incomes are common at the two ends of the age range, and top incomes are rare outside 25 to 64.`,
    body: `Nationally ${pct1(us.ages[YOUNG].under50k.pct)} of households under 25 and ${pct1(us.ages[OLD].under50k.pct)} of households 65 and over have income under $50,000, against ${pct1(us.ages[MID].under50k.pct)} at 25 to 44 and ${pct1(us.ages[LATE].under50k.pct)} at 45 to 64. Income of $200,000 or more reaches ${pct1(us.ages[LATE].over200k.pct)} of households at 45 to 64 and ${pct1(us.ages[MID].over200k.pct)} at 25 to 44, but only ${pct1(us.ages[OLD].over200k.pct)} at 65 and over and ${pct1(us.ages[YOUNG].over200k.pct)} under 25.`,
  },
  {
    lead: `A state that is rich or poor for one age group is rich or poor for the others, with some slippage.`,
    body: `Across the ${total} places the correlation between the 25-to-44 median and the 45-to-64 median is ${corrMidLate.toFixed(2)}, and with the 65-and-over median it is ${corrMidOld.toFixed(2)}. The step up after 44 is largest in ${longList(riseTop.map((r) => `${short(r)} (+${((r.lateOverMid.value - 1) * 100).toFixed(1)}%)`))} and smallest in ${short(riseLow)}, where the 45-to-64 median is lower than the 25-to-44 median (${usd0(medianOf(riseLow, LATE))} against ${usd0(medianOf(riseLow, MID))}) by less than the margin of error.`,
  },
  {
    lead: `The payment on the median home takes ${pct1(us.paymentShare.pct)} of the monthly 25-to-44 median income nationally, above the ${AFFORDABILITY_PINNED.guidelinePct}% guideline.`,
    body: `The share is highest in ${longList(payTop.map((r) => `${short(r)} (${pct1(r.paymentShare.pct)})`))} and lowest in ${longList(payBottom.map((r) => `${short(r)} (${pct1(r.paymentShare.pct)})`))}; ${payAbove28} of ${total} places are above ${AFFORDABILITY_PINNED.guidelinePct}%. The correlation of this share with the 25-to-44 median income is ${corrIncomePay.toFixed(2)}: higher-income places tend to have a larger share, not a smaller one, because their median home payments are higher by more than their incomes. The payment is the one in the mortgage affordability report (${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, ${AFFORDABILITY_PINNED.termYears}-year fixed), not what buyers of any age actually pay.`,
  },
  {
    lead: `The under-25 column is the noisiest: its margin of error is $5,000 or more in ${youngMoe5k} places.`,
    body: `The under-25 median runs from ${usd0(medianOf(youngLow, YOUNG))} in ${short(youngLow)} to ${usd0(medianOf(youngHigh, YOUNG))} in ${short(youngHigh)} (margin ±${usd0(youngHigh.ages[YOUNG].median.moe)}), and only ${pct1(us.ages[YOUNG].hhShare.pct)} of U.S. households have a householder that young. Compare the under-25 figure with the margin before ranking places on it.`,
  },
  {
    lead: `Every column in the sortable table is also in the CSV, with margins of error.`,
    body: `Medians come straight from table B19049; shares come from the 16 income brackets of table B19037. Household counts match the homeownership rate report row for row, and the 65-and-over median matches the retirement income report.`,
  },
];

const faqs = [
  {
    question: "What is the median household income by age?",
    answer: `In the ${REPORT.acsYear} ACS, the U.S. median household income is ${usd0(medianOf(us, YOUNG))} when the householder is under 25, ${usd0(medianOf(us, MID))} at 25 to 44, ${usd0(medianOf(us, LATE))} at 45 to 64, and ${usd0(medianOf(us, OLD))} at 65 and over. For all households it is ${usd0(us.income)}. These are medians (half of households earn less), not averages, and they are household income, which adds up everyone in the home.`,
  },
  {
    question: "At what age is household income highest?",
    answer: `At 45 to 64: the 45-to-64 median is the highest of the four age groups in ${peakLate} of ${total} places and nationally (${usd0(medianOf(us, LATE))}, against ${usd0(medianOf(us, MID))} at 25 to 44). In ${longList(peakMid.map((abbr) => short(STATE_RESULTS.find((s) => s.abbr === abbr)!)))} the 25-to-44 estimate is a little higher, but by less than the margin of error. The table counts the householder's age, not each person's earnings.`,
  },
  {
    question: "Is $100,000 a good household income for my age?",
    answer: `It depends on the age group. In the U.S. data a $100,000 household income is above ${pct1(at100k[YOUNG])} of households under 25, ${pct1(at100k[MID])} of households 25 to 44, ${pct1(at100k[LATE])} of households 45 to 64, and ${pct1(at100k[OLD])} of households 65 and over. At 25 to 44 it is close to the middle, since the median there is ${usd0(medianOf(us, MID))}. Cost of living changes what the same income buys: ${short(midLow)} and ${short(midHigh)} differ by ${usd0(medianOf(midHigh, MID) - medianOf(midLow, MID))} at the 25-to-44 median.`,
  },
  {
    question: "Which state has the highest income for ages 25 to 44?",
    answer: `${short(midHigh)} has the highest 25-to-44 median at ${usd0(medianOf(midHigh, MID))} (margin ±${usd0(midHigh.ages[MID].median.moe)}), in a statistical tie with ${short(midSecond)} (${usd0(medianOf(midSecond, MID))}). ${longList(midTop.slice(2).map((r) => `${short(r)} (${usd0(medianOf(r, MID))})`))} follow. ${short(midLow)} is lowest at ${usd0(medianOf(midLow, MID))}. Rankings and margins are in the CSV.`,
  },
  {
    question: "How much does household income drop after 65?",
    answer: `Nationally the 65-and-over median (${usd0(medianOf(us, OLD))}) is ${pct1(us.seniorOverLate.value * 100)} of the 45-to-64 median (${usd0(medianOf(us, LATE))}). By place the ratio runs from ${pct1(seniorLow.seniorOverLate.value * 100)} in ${short(seniorLow)} to ${pct1(seniorHigh.seniorOverLate.value * 100)} in ${short(seniorHigh)}. The 65-and-over group includes households still working, so the figure is not the income of retirees alone; the retirement income report looks at Social Security and retirement income directly.`,
  },
  {
    question: "Can I reuse the data from this report?",
    answer: `Yes. The figures calculated by ${site.name} are licensed under CC BY 4.0: use them anywhere, including commercially, with a link to this page. The underlying Census Bureau data are public domain.`,
  },
];

const longDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const description = `Median household income by householder age in 50 states and DC: ${usd0(medianOf(us, MID))} at 25 to 44, ${usd0(medianOf(us, LATE))} at 45 to 64, ${usd0(medianOf(us, OLD))} at 65+. ACS ${REPORT.acsYear} CSV.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} | ${site.name}`,
    description,
    type: "article",
    publishedTime: REPORT.datePublished,
    modifiedTime: REPORT.dateModified,
  },
};

const citation = reportCitation(REPORT.slug);

function DatasetJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${h1} (${REPORT.acsYear} ACS data)`,
    description: `Median household income of householders under 25, 25 to 44, 45 to 64, and 65 and over, households by age group, shares of each age group with income under $50,000 and $100,000 or more, the ratio of incomes between age groups, a ${REPORT.savingsPct}% savings what-if, and the payment on the median home as a share of the 25-to-44 median income, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
    url: `${site.url}${REPORT.path}`,
    identifier: `${site.url}${REPORT.path}`,
    datePublished: REPORT.datePublished,
    dateModified: REPORT.dateModified,
    inLanguage: "en",
    creator: { "@type": "Organization", name: site.name, url: site.url },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    license: "https://creativecommons.org/licenses/by/4.0/",
    isAccessibleForFree: true,
    temporalCoverage: String(REPORT.acsYear),
    spatialCoverage: { "@type": "Place", name: "United States (50 states and District of Columbia)" },
    keywords: [
      "median household income by age",
      "household income by age by state",
      "average income by age",
      "income by age of householder",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsMedian.href,
      REPORT_SOURCES.acsDistribution.href,
      REPORT_SOURCES.acsIncome.href,
      REPORT_SOURCES.acsHome.href,
      REPORT_SOURCES.acsTax.href,
    ],
    variableMeasured: CSV_HEADER.map((name) => ({ "@type": "PropertyValue", name })),
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: `${site.url}${REPORT.csvPath}`,
      },
    ],
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
  );
}

const thClass = "px-3 py-2.5 text-right font-semibold";
const linkClass = "text-brand-600 underline";

export default function IncomeByAgeByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Household Income by Age by State", href: REPORT.path },
        ]}
      />
      <ArticleJsonLd
        title={h1}
        description={description}
        slug={REPORT.slug}
        datePublished={REPORT.datePublished}
        dateModified={REPORT.dateModified}
        urlPrefix="/reports"
      />
      <DatasetJsonLd />
      <FaqJsonLd faqs={faqs} />

      <nav className="mb-6 text-sm text-ink-500">
        <Link href="/" className="hover:text-brand-600">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link href="/reports" className="hover:text-brand-600">
          Data Reports
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink-700">Household Income by Age by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B19049, B19037, B19013, B25077, B25103`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, the median U.S. household whose householder is 25 to 44 has `}
          <strong>{usd0(medianOf(us, MID))}</strong>
          {` of income a year. At 45 to 64 it is `}
          <strong>{usd0(medianOf(us, LATE))}</strong>
          {`, at 65 and over `}
          <strong>{usd0(medianOf(us, OLD))}</strong>
          {`, and under 25 `}
          <strong>{usd0(medianOf(us, YOUNG))}</strong>
          {`. For ages 25 to 44 the median runs from ${usd0(medianOf(midLow, MID))} in ${short(midLow)} to ${usd0(medianOf(midHigh, MID))} in ${short(midHigh)}.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Median income, ages 25 to 44",
            value: usd0(medianOf(us, MID)),
            note: `Highest: ${short(midHigh)} ${usd0(medianOf(midHigh, MID))}. Lowest: ${short(midLow)} ${usd0(medianOf(midLow, MID))}`,
          },
          {
            label: "Median income, ages 45 to 64",
            value: usd0(medianOf(us, LATE)),
            note: `Highest: ${short(lateHigh)} ${usd0(medianOf(lateHigh, LATE))}. Lowest: ${short(lateLow)} ${usd0(medianOf(lateLow, LATE))}`,
          },
          {
            label: "Median income, 65 and over",
            value: usd0(medianOf(us, OLD)),
            note: `${pct1(us.seniorOverLate.value * 100)} of the 45-to-64 median. Highest: ${short(oldHigh)} ${usd0(medianOf(oldHigh, OLD))}. Lowest: ${short(oldLow)} ${usd0(medianOf(oldLow, OLD))}`,
          },
          {
            label: "Median-home payment vs 25 to 44 income",
            value: pct1(us.paymentShare.pct),
            note: `${usd0(us.payment)} a month. Highest: ${short(payTop[0])} ${pct1(payTop[0].paymentShare.pct)}. Lowest: ${short(payBottom[0])} ${pct1(payBottom[0].paymentShare.pct)}`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-ink-200 border-t-[3px] border-t-gold-500 bg-white p-4 shadow-card"
          >
            <p className="text-[0.6875rem] font-semibold uppercase leading-snug tracking-[0.09em] text-ink-500">
              {card.label}
            </p>
            <p className="numeral mt-2 text-[1.75rem] font-semibold leading-none text-ink-900">{card.value}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>What the numbers show</h2>
        <ul>
          {findings.map((f) => (
            <li key={f.lead}>
              <strong>{f.lead}</strong>
              {" "}
              {f.body}
            </li>
          ))}
        </ul>

        <h2>Household income by age of householder</h2>
        <p>
          {`The ACS publishes household income for four age groups, defined by the age of the person who owns or rents the home (the householder). The ${millions(us.hh)} U.S. households split almost evenly across three of them: ${pct1(us.ages[MID].hhShare.pct)} are headed by someone 25 to 44, ${pct1(us.ages[LATE].hhShare.pct)} by someone 45 to 64, and ${pct1(us.ages[OLD].hhShare.pct)} by someone 65 or older; only ${pct1(us.ages[YOUNG].hhShare.pct)} are headed by someone under 25. If you are comparing your own household with a benchmark, use the row for your age group, not the ${usd0(us.income)} median for all ages, which blends the four.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Age of householder
              </th>
              <th scope="col" className={thClass}>
                U.S. median income
              </th>
              <th scope="col" className={thClass}>
                Share of U.S. households
              </th>
              <th scope="col" className={thClass}>
                Income under $50,000
              </th>
              <th scope="col" className={thClass}>
                $100,000 or more
              </th>
              <th scope="col" className={thClass}>
                $200,000 or more
              </th>
              <th scope="col" className={thClass}>
                Highest place
              </th>
              <th scope="col" className={thClass}>
                Lowest place
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {ageCurveRows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 text-ink-800">{row.label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(row.median)}{" "}
                  <span className="text-xs text-ink-400">±{usd0(row.moe)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.hhShare.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.under50k.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.over100k.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.over200k.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {row.highName} {usd0(row.highValue)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {row.lowName} {usd0(row.lowValue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        The three share columns are shares of the households in that age group. The margins beside the medians are 90% margins of error.
      </p>

      <div className="prose mt-10 max-w-none">
        <h2>Where a household income puts you within your age group</h2>
        <p>
          {`The income brackets of table B19037 make it possible to say what share of households in an age group earn less than a given amount. Every amount below is an edge between two published brackets, so the shares are sums of published counts, not estimates between brackets. Read down the column for your age group: at $100,000, a household 25 to 44 is at about the ${ordinal(Math.round(at100k[MID]))} percentile of its own age group, while a household 65 and over is at about the ${ordinal(Math.round(at100k[OLD]))}. The `}
          <Link href="/guides/average-income-by-age" className={linkClass}>
            average income by age guide
          </Link>
          {" "}
          walks through the same table with a worked example, and the{" "}
          <Link href="/guides/is-100k-a-good-salary" className={linkClass}>
            is $100K a good salary guide
          </Link>
          {" "}
          covers individual earnings, which are lower than household income.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Household income of
              </th>
              {AGE_GROUPS.map((g) => (
                <th key={g.key} scope="col" className={thClass}>
                  {`${g.label}: share below`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {percentileRows.map((row) => (
              <tr key={row.income} className={row.income === 100_000 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{usd0(row.income)}</td>
                {row.shares.map((s, a) => (
                  <td key={AGE_GROUPS[a].key} className="px-3 py-2 text-right tabular-nums text-ink-700">
                    {s.toFixed(1)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`Share of U.S. households in the age group with income below the amount in the first column. Household income adds up everyone in the home, so a couple with two earners is compared with other households, not with single earners.`}
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the highest median household income for
          householders 25 to 44. The bar shows that median; the other columns give the medians for the
          other three age groups, how far income falls after 65, and the payment on the median home as a
          share of the 25-to-44 median.
        </p>
        <div className="mt-4">
          <StateIncomeByAgeTable rows={tableRows} usMid={medianOf(us, MID)} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={REPORT.csvPath}
            download
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            Download the full dataset (CSV)
          </a>
          <span className="text-xs text-ink-500">
            {`${total + 1} rows (states, DC, and the U.S.), ${CSV_HEADER.length} columns, CC BY 4.0`}
          </span>
        </div>
      </section>

      <div className="prose mt-12 max-w-none">
        <h2>The extremes side by side</h2>
        <p>
          {`The four medians for the national benchmark, the places with the highest and lowest 25-to-44 medians, and the places that lead on the 45-to-64 median, the 65-and-over and under-25 medians, and the rise after age 44.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Under 25
              </th>
              <th scope="col" className={thClass}>
                25 to 44
              </th>
              <th scope="col" className={thClass}>
                45 to 64
              </th>
              <th scope="col" className={thClass}>
                65 and over
              </th>
              <th scope="col" className={thClass}>
                65+ as % of 45 to 64
              </th>
              <th scope="col" className={thClass}>
                Home payment vs 25 to 44 income
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremeRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(medianOf(r, YOUNG))}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(medianOf(r, MID))}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(medianOf(r, LATE))}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(medianOf(r, OLD))}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {pct1(r.seniorOverLate.value * 100)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.paymentShare.pct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>Using this report</h2>
        <ul>
          <li>
            <strong>Benchmark your household against your own age group.</strong>
            {" "}
            {`A household 25 to 44 with ${usd0(medianOf(us, MID))} is at the national median for its age; the same amount is ${usd0(medianOf(us, MID) - medianOf(midLow, MID))} above the 25-to-44 median in ${short(midLow)} and ${usd0(medianOf(midHigh, MID) - medianOf(us, MID))} below the one in ${short(midHigh)}. Start with the `}
            <Link href="/guides/average-income-by-age" className={linkClass}>
              average income by age guide
            </Link>
            {" "}
            and the{" "}
            <Link href="/reports/six-figure-households-by-state" className={linkClass}>
              six-figure households report
            </Link>
            .
          </li>
          <li>
            <strong>Plan around the income peak.</strong>
            {" "}
            {`The national median at 45 to 64 is ${usd0(medianOf(us, LATE) - medianOf(us, MID))} a year above the 25-to-44 median, and ${usd0(medianOf(us, LATE) - medianOf(us, OLD))} above the 65-and-over median. The `}
            <Link href="/calculators/retirement" className={linkClass}>
              retirement calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/net-worth-by-age" className={linkClass}>
              net worth by age guide
            </Link>
            {" "}
            show what saving through those peak years can build.
          </li>
          <li>
            <strong>Test a home payment against the income of your age group.</strong>
            {" "}
            {`The ${usd0(us.payment)} monthly payment on the U.S. median home is ${pct1(us.paymentShare.pct)} of the 25-to-44 median income. Use the `}
            <Link href="/calculators/home-affordability" className={linkClass}>
              home affordability calculator
            </Link>
            {" "}
            with your own income, and the{" "}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability by state report
            </Link>
            {" "}
            for the same payment against the all-ages median income.
          </li>
          <li>
            <strong>Turn the median into a savings target.</strong>
            {" "}
            {`Saving ${REPORT.savingsPct}% of the 25-to-44 median income is ${usd0(us.savings.value)} a month before taxes. The `}
            <Link href="/calculators/budget-50-30-20" className={linkClass}>
              50/30/20 budget calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/calculators/savings-goal" className={linkClass}>
              savings goal calculator
            </Link>
            {" "}
            turn a share of your own income into a monthly plan.
          </li>
          <li>
            <strong>Read the 65-and-over column next to the retirement report.</strong>
            {" "}
            {`The 65-and-over median is ${usd0(medianOf(us, OLD))}. The `}
            <Link href="/reports/retirement-income-by-state" className={linkClass}>
              Social Security and retirement income report
            </Link>
            {" "}
            states the same median for each place and adds how many households receive Social Security and how much it pays.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Median income by age</strong>
            {" "}
            comes from ACS table B19049: median household income in the past 12 months, in {REPORT.acsYear} dollars,
            for householders under 25, 25 to 44, 45 to 64, and 65 and over (B19049_002 to B19049_005). The
            all-ages median is B19013.
          </li>
          <li>
            <strong>Shares of households</strong>
            {" "}
            sum the cells of table B19037 (age of householder by household income, 16 brackets) and divide by
            the households in the age group. Under $50,000 is the first nine brackets; $100,000 or more is
            the last four; $200,000 or more is the last one.
          </li>
          <li>
            <strong>Ratios between age groups</strong>
            {" "}
            divide one median by another. Their margins follow the ratio formula of the ACS General Handbook,
            chapter 8. Margins of shares use the square root of the sum of squared published margins.
          </li>
          <li>
            <strong>The home-payment column</strong>
            {" "}
            takes the monthly payment on each state's median home from the mortgage affordability report
            {` (${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, the Freddie Mac average for the week of ${AFFORDABILITY_PINNED.rateDate}, ${AFFORDABILITY_PINNED.termYears}-year fixed, plus the median property tax bill) and divides it by the 25-to-44 median income per month. Its margin reflects the income only.`}
          </li>
          <li>
            <strong>The savings what-if</strong>
            {" "}
            {`is ${REPORT.savingsPct}% of the 25-to-44 median income divided by 12.`}
          </li>
          <li>
            <strong>Checks</strong>
            {" "}
            in the data module require the age groups to add up to the households of each place, income
            brackets to add up to the age-group total, state rows to add to the U.S. row, household counts to
            match the homeownership rate report, and the 65-and-over median to match the retirement income
            report.
          </li>
          <li>
            <strong>Margins of error</strong>
            {" "}
            are 90% margins from the published ACS tables and appear in the CSV.
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>Age is the householder's age,</strong>
            {" "}
            not the age of every adult in the home. Household income adds up everyone in the home, so a
            household with two earners and one with a single earner are compared as equals.
          </li>
          <li>
            <strong>The figures are medians.</strong>
            {" "}
            The median is the middle household: half earn less. The average (mean) is higher because a few
            very high incomes pull it up, and it is not in this report.
          </li>
          <li>
            <strong>Income is not wealth.</strong>
            {" "}
            A household 65 or older may have a low income and a large home or savings balance. The Census
            definition of income counts cash income before taxes and excludes capital gains and noncash
            benefits.
          </li>
          <li>
            <strong>65 and over is a wide bucket.</strong>
            {" "}
            It mixes people who still work with retirees, and recent retirees with households in their
            eighties.
          </li>
          <li>
            <strong>Cost of living is not adjusted.</strong>
            {" "}
            {`The same ${usd0(medianOf(us, MID))} buys different things in different states; the home-payment column is one way to see the difference.`}
          </li>
          <li>
            <strong>The home-payment column is a what-if.</strong>
            {" "}
            It uses the median home of the whole state and a fixed mortgage rate, not what households of any
            age can buy or pay, and many households 25 to 44 rent.
          </li>
          <li>
            <strong>One-year estimates move.</strong>
            {" "}
            {`Thin age cells carry wide margins: the under-25 median has a margin of $5,000 or more in ${youngMoe5k} places. Check the margin columns before ranking places that are close.`}
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsMedian,
          REPORT_SOURCES.acsDistribution,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsHome,
          REPORT_SOURCES.acsTax,
          REPORT_SOURCES.acsTenureAge,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.pmms,
        ]}
        checked="December 2026"
        note={`The estimates and margins for tables B19049 and B19037 were read from the Census Bureau's ACS ${REPORT.acsYear} 1-year Summary File on December 9, 2026. Median home value, property tax, and the monthly payment match the mortgage affordability report; household counts tie to the homeownership rate report, and the 65-and-over median to the retirement income report, for all ${total + 1} places.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (shares, ratios, the payment share, the savings what-if,
          margins, rankings) are licensed under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-600 underline"
          >
            CC BY 4.0
          </a>
          : you may copy, chart, and republish them, including commercially, with a link back to this page.
          The Census Bureau inputs are public domain.
        </p>
        <p className="mt-3 rounded-lg bg-ink-50 p-3 text-xs leading-relaxed text-ink-700">{citation}</p>
        <p className="mt-3 text-sm text-ink-600">
          Writing about this data? The{" "}
          <Link href="/reports/press" className="text-brand-600 underline">
            press page
          </Link>{" "}
          has a citation for every report, the data dictionary of each CSV, and the limits of the data.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-ink-900">Frequently asked questions</h2>
        <div className="mt-4 divide-y divide-ink-200 rounded-xl border border-ink-200 bg-white">
          {faqs.map((faq) => (
            <div key={faq.question} className="p-5">
              <h3 className="text-base font-semibold text-ink-900">{faq.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-ink-900">Run your own numbers</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              href: "/calculators/budget-50-30-20",
              label: "50/30/20 Budget Calculator",
              note: `Split your own income; the 25-to-44 median is ${usd0(medianOf(us, MID) / 12)} a month before taxes`,
            },
            {
              href: "/calculators/savings-goal",
              label: "Savings Goal Calculator",
              note: `Plan a deposit toward ${REPORT.savingsPct}% of that income: ${usd0(us.savings.value)} a month`,
            },
            {
              href: "/calculators/retirement",
              label: "Retirement Calculator",
              note: `Project savings from your age and income; the 65-and-over median is ${usd0(medianOf(us, OLD))}`,
            },
            {
              href: "/calculators/home-affordability",
              label: "Home Affordability Calculator",
              note: `See what income a home needs against the ${usd0(medianOf(us, MID))} 25-to-44 median`,
            },
            {
              href: "/calculators/net-worth",
              label: "Net Worth Calculator",
              note: "Add up assets and debts, then compare with others of your age",
            },
            {
              href: "/calculators/income-tax",
              label: "Income Tax Calculator",
              note: "Turn a gross household income into take-home pay",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-ink-200 bg-white p-4 transition-shadow hover:shadow-card-hover"
            >
              <h3 className="text-sm font-semibold text-ink-800">{item.label}</h3>
              <p className="mt-1 text-xs text-ink-500">{item.note}</p>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-600">
          Related:{" "}
          <Link href="/reports/million-dollar-homes-by-state" className={linkClass}>
            million-dollar homes by state
          </Link>
          ,{" "}
          <Link href="/reports/homeownership-rate-by-state" className={linkClass}>
            homeownership rate by state
          </Link>
          ,{" "}
          <Link href="/reports/education-earnings-by-state" className={linkClass}>
            education and earnings by state
          </Link>
          , and guides{" "}
          <Link href="/guides/average-income-by-age" className={linkClass}>
            average income by age
          </Link>
          ,{" "}
          <Link href="/guides/net-worth-by-age" className={linkClass}>
            net worth by age
          </Link>
          , and{" "}
          <Link href="/guides/is-100k-a-good-salary" className={linkClass}>
            is $100K a good salary
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
