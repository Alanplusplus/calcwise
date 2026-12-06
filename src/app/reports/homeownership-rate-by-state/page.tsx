import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateHomeownershipTable } from "@/components/StateHomeownershipTable";
import {
  AGE_GROUPS,
  CSV_HEADER,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  correlation,
  count0,
  millions,
  pct1,
  usd0,
  type TenureResult,
} from "@/lib/reports/homeownership-rate-by-state";
import { rss } from "@/lib/reports/retirement-income-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Homeownership Rate by State: Who Owns by Age";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = TenureResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));

const statTie = (a: { rate: { pct: number; moe: number } }, b: { rate: { pct: number; moe: number } }) =>
  Math.abs(a.rate.pct - b.rate.pct) < rss([a.rate.moe, b.rate.moe]);

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;
const young = us.ages[0];
const old = us.ages[us.ages.length - 1];

const byRate = STATE_RESULTS;
const rateHigh = byRate[0];
const rateSecond = byRate[1];
const rateLow = byRate[total - 1];
const rateTop = byRate.slice(0, 5);
const rateBottom = byRate.slice(-6).reverse();
const aboveUsRate = STATE_RESULTS.filter((r) => r.rate.pct > us.rate.pct).length;
const atOrAbove70 = STATE_RESULTS.filter((r) => r.rate.pct >= 70).length;
const below60 = STATE_RESULTS.filter((r) => r.rate.pct < 60).length;

const byYoung = sortedBy((r) => r.ages[0].rate.pct);
const youngHigh = byYoung[0];
const youngLow = byYoung[total - 1];
const youngTop = byYoung.slice(0, 5);
const youngBottom = byYoung.slice(-5).reverse();
const youngAt40 = STATE_RESULTS.filter((r) => r.ages[0].rate.pct >= 40).length;
const youngBelow30 = STATE_RESULTS.filter((r) => r.ages[0].rate.pct < 30).length;

const byGap = sortedBy((r) => r.gap.pct);
const gapHigh = byGap[0];
const gapWideTop = byGap.slice(0, 4);
const gapNarrowBottom = byGap.slice(-4).reverse();

const byOwners65 = sortedBy((r) => r.owners65Share.pct);
const owners65High = byOwners65[0];
const owners65Top = byOwners65.slice(0, 4);
const owners65Low = byOwners65[total - 1];
const owners65Bottom = byOwners65.slice(-4).reverse();

const byDownHigh = sortedBy((r) => r.downHigh.value);
const byDownYears = sortedBy((r) => r.downHighYears.value);
const downHighMax = byDownHigh[0];
const downHighMin = byDownHigh[total - 1];
const downYearsMax = byDownYears[0];
const downYearsMin = byDownYears[total - 1];
const downLowMin = Math.min(...STATE_RESULTS.map((r) => r.downLow.value));
const downLowMax = Math.max(...STATE_RESULTS.map((r) => r.downLow.value));

const dc = STATE_RESULTS.find((r) => r.abbr === "DC")!;

const curveExceptions = STATE_RESULTS.filter((r) => r.ages[4].rate.pct <= r.ages[3].rate.pct)
  .map((r) => r.abbr)
  .sort();
let risingEveryAgeStep = 0;
const nonMonotonic: string[] = [];
for (const r of STATE_RESULTS) {
  let mono = true;
  for (let i = 0; i < 4; i++) {
    if (r.ages[i + 1].rate.pct < r.ages[i].rate.pct) mono = false;
  }
  if (mono) risingEveryAgeStep++;
  else nonMonotonic.push(r.abbr);
}
nonMonotonic.sort();

// National steps between neighboring age groups, in percentage points
const ageSteps = us.ages.slice(1).map((a, i) => a.rate.pct - us.ages[i].rate.pct);
const firstStep = ageSteps[0];

// Places where the 65-and-over rate is at or below the 55-to-64 rate, and the ones where that drop is larger than the combined margin of error
const curveExceptionsSig = STATE_RESULTS.filter(
  (r) =>
    r.ages[3].rate.pct - r.ages[4].rate.pct > 0 &&
    r.ages[3].rate.pct - r.ages[4].rate.pct > rss([r.ages[3].rate.moe, r.ages[4].rate.moe]),
);
const dcDrop = dc.ages[2].rate.pct - dc.ages[3].rate.pct;
const dcDropMoe = rss([dc.ages[2].rate.moe, dc.ages[3].rate.moe]);

const priceToIncome = STATE_RESULTS.map((r) => r.value / r.income);
const corrYoungPriceIncome = correlation(
  STATE_RESULTS.map((r) => r.ages[0].rate.pct),
  priceToIncome,
);
const corrYoungDownYears = correlation(
  STATE_RESULTS.map((r) => r.ages[0].rate.pct),
  STATE_RESULTS.map((r) => r.downHighYears.value),
);
const corrRateValue = correlation(
  STATE_RESULTS.map((r) => r.rate.pct),
  STATE_RESULTS.map((r) => r.value),
);
const corrRateIncome = correlation(
  STATE_RESULTS.map((r) => r.rate.pct),
  STATE_RESULTS.map((r) => r.income),
);
const corrRateYoung = correlation(
  STATE_RESULTS.map((r) => r.rate.pct),
  STATE_RESULTS.map((r) => r.ages[0].rate.pct),
);
const corrRateOld = correlation(
  STATE_RESULTS.map((r) => r.rate.pct),
  STATE_RESULTS.map((r) => r.ages[4].rate.pct),
);
const corrYoungOld = correlation(
  STATE_RESULTS.map((r) => r.ages[0].rate.pct),
  STATE_RESULTS.map((r) => r.ages[4].rate.pct),
);

const ageCurveRows = AGE_GROUPS.map((g, i) => {
  const byAge = sortedBy((r) => r.ages[i].rate.pct);
  const hi = byAge[0];
  const lo = byAge[total - 1];
  const usAge = us.ages[i];
  return {
    label: g.label,
    usRate: usAge.rate.pct,
    usRateMoe: usAge.rate.moe,
    usShare: usAge.hhShare.pct,
    highName: short(hi),
    highPct: hi.ages[i].rate.pct,
    lowName: short(lo),
    lowPct: lo.ages[i].rate.pct,
  };
});

if (
  rateHigh.abbr !== "WV" ||
  rateSecond.abbr !== "DE" ||
  !statTie(rateHigh, rateSecond) ||
  rateLow.abbr !== "DC" ||
  rateBottom.map((r) => r.abbr).join(",") !== "DC,NY,CA,NV,ND,TX" ||
  youngHigh.abbr !== "WV" ||
  youngLow.abbr !== "DC" ||
  gapHigh.abbr !== "OR" ||
  gapNarrowBottom[0].abbr !== "MI" ||
  owners65High.abbr !== "HI" ||
  owners65Low.abbr !== "UT" ||
  downYearsMax.abbr !== "HI" ||
  downYearsMin.abbr !== "WV" ||
  aboveUsRate !== 39 ||
  atOrAbove70 !== 13 ||
  below60 !== 3 ||
  youngAt40 !== 14 ||
  youngBelow30 !== 7 ||
  risingEveryAgeStep !== 45 ||
  curveExceptions.join(",") !== "MA,ME,MN,PA,WI" ||
  curveExceptionsSig.map((r) => r.abbr).sort().join(",") !== "ME,MN" ||
  dcDrop <= dcDropMoe ||
  ageSteps.some((s, i) => i > 0 && s >= firstStep) ||
  dc.value / dc.income <= us.value / us.income ||
  us.ages[1].rate.pct <= 60 ||
  us.ages[0].rate.pct >= 60 ||
  us.ages[3].rate.pct <= 75 ||
  Math.abs(dc.gap.pct - us.gap.pct) > 3 ||
  dc.ages[0].rate.pct >= 15 ||
  nonMonotonic.join(",") !== "DC,MA,ME,MN,PA,WI" ||
  corrYoungPriceIncome > -0.68 ||
  corrYoungPriceIncome < -0.75 ||
  corrYoungDownYears > -0.68 ||
  corrYoungDownYears < -0.75 ||
  corrRateValue > -0.52 ||
  corrRateValue < -0.62 ||
  corrRateIncome > -0.4 ||
  corrRateIncome < -0.5 ||
  corrRateYoung < 0.9 ||
  corrRateOld < 0.85 ||
  corrYoungOld < 0.72
) {
  throw new Error(
    "The homeownership-rate findings no longer match the data. Rewrite rankings, age-curve exceptions, and correlation findings.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  rate: r.rate.pct,
  rateMoe: r.rate.moe,
  under35: r.ages[0].rate.pct,
  under35Moe: r.ages[0].rate.moe,
  over65: r.ages[4].rate.pct,
  over65Moe: r.ages[4].rate.moe,
  gap: r.gap.pct,
  gapMoe: r.gap.moe,
  value: r.value,
  down20: r.downHigh.value,
  down20Years: r.downHighYears.value,
}));

const downWhatIfPlaces = ["US", "WV", "HI", "CA", "DC", "MA"].map((abbr) => {
  if (abbr === "US") {
    return {
      label: "United States",
      r: us as Omit<Result, "rank">,
    };
  }
  const r = STATE_RESULTS.find((s) => s.abbr === abbr)!;
  return { label: r.name, r };
});

const extremeRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: `${short(rateHigh)} (highest overall rate, tied with ${short(rateSecond)})`, r: rateHigh },
  { label: `${short(rateLow)} (lowest overall rate)`, r: rateLow },
  { label: `${short(youngHigh)} (highest under-35 rate)`, r: youngHigh },
  { label: `${short(youngLow)} (lowest under-35 rate)`, r: youngLow },
  { label: `${short(downYearsMax)} (highest 20% down in years of income)`, r: downYearsMax },
];

const findings: { lead: string; body: string }[] = [
  {
    lead: `Nationally, ${pct1(us.rate.pct)} of occupied housing units are owner-occupied (${millions(us.own)} of ${millions(us.hh)} households), with a 90% margin of about ±${us.rate.moe.toFixed(1)} percentage points.`,
    body: `${short(rateHigh)} and ${short(rateSecond)} tie for the highest overall rate at ${pct1(rateHigh.rate.pct)} (the difference is inside the combined margin of error of ±${rss([rateHigh.rate.moe, rateSecond.rate.moe]).toFixed(1)} points). ${longList(rateTop.slice(2).map((r) => `${short(r)} (${pct1(r.rate.pct)})`))} round out the top five. At the bottom, ${longList(rateBottom.map((r) => `${short(r)} (${pct1(r.rate.pct)})`))} are the six lowest; only ${below60} places are below 60%. ${aboveUsRate} of ${total} places exceed the U.S. rate, and ${atOrAbove70} are at or above 70%.`,
  },
  {
    lead: `Homeownership rises with the householder's age in almost every state, but not everywhere at 65 and over.`,
    body: `In ${risingEveryAgeStep} of ${total} places the rate increases at every step from under 35 through 65 and over. In ${longList(curveExceptions.map((abbr) => short(STATE_RESULTS.find((s) => s.abbr === abbr)!)))}, the 65-and-over rate is at or below the 55-to-64 rate; the drop is larger than the combined margin of error only in ${longList(curveExceptionsSig.map((r) => short(r)))}, and the tables do not show why. ${short(dc)} is a separate pattern: under-35 ownership is ${pct1(dc.ages[0].rate.pct)}, the 45-to-54 rate is ${pct1(dc.ages[2].rate.pct)}, and the 55-to-64 rate is lower at ${pct1(dc.ages[3].rate.pct)}, a drop of ${dcDrop.toFixed(1)} points that exceeds its ±${dcDropMoe.toFixed(1)} margin.`,
  },
  {
    lead: `Under-35 homeownership runs from ${pct1(youngLow.ages[0].rate.pct)} in ${short(youngLow)} to ${pct1(youngHigh.ages[0].rate.pct)} in ${short(youngHigh)}.`,
    body: `${longList(youngTop.map((r) => `${short(r)} (${pct1(r.ages[0].rate.pct)})`))} lead the young-household ranks; ${youngAt40} places are at 40% or higher. The lowest cluster is ${longList(youngBottom.map((r) => `${short(r)} (${pct1(r.ages[0].rate.pct)})`))}, and ${youngBelow30} places are below 30%.`,
  },
  {
    lead: `The gap between 65-and-over and under-35 rates is ${us.gap.pct.toFixed(1)} points nationally (${pct1(old.rate.pct)} minus ${pct1(young.rate.pct)}).`,
    body: `It is widest in ${short(gapHigh)} (${gapHigh.gap.pct.toFixed(1)} points), followed by ${longList(gapWideTop.slice(1).map((r) => `${short(r)} (${r.gap.pct.toFixed(1)} points)`))}. The narrowest gaps are ${longList(gapNarrowBottom.map((r) => `${short(r)} (${r.gap.pct.toFixed(1)} points)`))}. ${short(dc)} has a gap of ${dc.gap.pct.toFixed(1)} points, close to the national figure, but both ends are far below the U.S. rates: ${pct1(dc.ages[0].rate.pct)} under 35 and ${pct1(dc.ages[4].rate.pct)} at 65 and over.`,
  },
  {
    lead: `A what-if ${REPORT.downPaymentHighPct}% down payment on the median home equals ${usd0(us.downHigh.value)} nationally, or ${us.downHighYears.value.toFixed(2)} years of median household income (${usd0(us.income)}).`,
    body: `At the ${REPORT.downPaymentLowPct}% minimum that FHA-insured loans allow for borrowers with a 580 or higher credit score, the national figure is ${usd0(us.downLow.value)}, ranging from about ${usd0(downLowMin)} to ${usd0(downLowMax)} across places. Twenty percent down is highest in ${short(downHighMax)} (${usd0(downHighMax.downHigh.value)}) and lowest in ${short(downHighMin)} (${usd0(downHighMin.downHigh.value)}). Measured in years of income, ${short(downYearsMax)} is highest at ${downYearsMax.downHighYears.value.toFixed(2)} years and ${short(downYearsMin)} lowest at ${downYearsMin.downHighYears.value.toFixed(2)} years.`,
  },
  {
    lead: `Where the median home costs more relative to income, young households own less and the age gap tends to widen.`,
    body: `Across the ${total} places, the correlation of the under-35 rate with median home value divided by median income is ${corrYoungPriceIncome.toFixed(2)}, and with 20% down expressed in years of income it is ${corrYoungDownYears.toFixed(2)}. The overall rate correlates ${corrRateValue.toFixed(2)} with median home value and ${corrRateIncome.toFixed(2)} with median income. Those patterns are associations; they cannot prove that prices alone cause lower ownership.`,
  },
  {
    lead: `A state's overall rate moves with both its under-35 rate and its 65-and-over rate, slightly more with the under-35 rate.`,
    body: `The correlation between the overall homeownership rate and the under-35 rate is ${corrRateYoung.toFixed(2)}, compared with ${corrRateOld.toFixed(2)} for the 65-and-over rate. Between the under-35 and 65-and-over rates themselves it is ${corrYoungOld.toFixed(2)}, so a place where young households own more is likely, but not certain, to have a high rate among older households too.`,
  },
  {
    lead: `${pct1(us.owners65Share.pct)} of U.S. owner households are headed by someone 65 or older.`,
    body: `The share is highest in ${short(owners65High)} (${pct1(owners65High.owners65Share.pct)}), with ${longList(owners65Top.slice(1).map((r) => `${short(r)} (${pct1(r.owners65Share.pct)})`))} also above 40%. The lowest shares are ${longList(owners65Bottom.map((r) => `${short(r)} (${pct1(r.owners65Share.pct)})`))}.`,
  },
  {
    lead: `${short(dc)} is an outlier on almost every measure of ownership.`,
    body: `Only ${pct1(dc.rate.pct)} of households own, against ${pct1(us.rate.pct)} nationally. Under-35 ownership is ${pct1(dc.ages[0].rate.pct)}. ${count0(dc.rent)} renter households outnumber ${count0(dc.own)} owners, and the median home is worth ${usd0(dc.value)} (${(dc.value / dc.income).toFixed(1)} times the median household income of ${usd0(dc.income)}, against ${(us.value / us.income).toFixed(1)} times nationally). The age curve is not monotonic. The tenure tables cannot say whether prices, housing type, or who moves to the city explains the pattern.`,
  },
  {
    lead: `Every column in the sortable table is also in the CSV, with margins of error.`,
    body: `Rates are owner-occupied households divided by all occupied households in the place, or within an age group. Gaps and down-payment columns are derived from those published counts plus the median home value and household income shared with the mortgage affordability report. Owner and renter totals tie to the housing cost burden report row for row.`,
  },
];

const faqs = [
  {
    question: "Which state has the highest homeownership rate?",
    answer: `${short(rateHigh)} and ${short(rateSecond)} are in a statistical tie at ${pct1(rateHigh.rate.pct)} each (margins ±${rateHigh.rate.moe.toFixed(1)} and ±${rateSecond.rate.moe.toFixed(1)} points). ${short(byRate[2])} is next at ${pct1(byRate[2].rate.pct)}. ${short(rateLow)} is lowest at ${pct1(rateLow.rate.pct)}. Rankings and margins are in the CSV.`,
  },
  {
    question: "What is the average homeownership rate by age?",
    answer: `In the ${REPORT.acsYear} ACS, U.S. rates by householder age are ${pct1(us.ages[0].rate.pct)} (under 35), ${pct1(us.ages[1].rate.pct)} (35 to 44), ${pct1(us.ages[2].rate.pct)} (45 to 54), ${pct1(us.ages[3].rate.pct)} (55 to 64), and ${pct1(us.ages[4].rate.pct)} (65 and over). The under-35 share of all households is ${pct1(us.ages[0].hhShare.pct)}; the 65-and-over share is ${pct1(us.ages[4].hhShare.pct)}.`,
  },
  {
    question: `How much is ${REPORT.downPaymentHighPct}% down on the median U.S. home?`,
    answer: `The national median home value is ${usd0(us.value)}. ${REPORT.downPaymentHighPct}% down is ${usd0(us.downHigh.value)}, equal to about ${us.downHighYears.value.toFixed(2)} years of median household income (${usd0(us.income)}). At ${REPORT.downPaymentLowPct}% (an FHA what-if for borrowers with a 580+ credit score), the figure is ${usd0(us.downLow.value)}. These ignore closing costs, mortgage insurance, and local assistance programs.`,
  },
  {
    question: "Why is DC's homeownership rate so low?",
    answer: `Only ${pct1(dc.rate.pct)} of DC households own, and the under-35 rate is ${pct1(dc.ages[0].rate.pct)}. There are ${count0(dc.rent)} renter households against ${count0(dc.own)} owner households. The median home is worth ${usd0(dc.value)}, ${(dc.value / dc.income).toFixed(1)} times the median household income of ${usd0(dc.income)} (nationally ${(us.value / us.income).toFixed(1)} times), which fits a low rate; the tenure tables cannot separate prices from housing type or from who moves to the city.`,
  },
  {
    question: `Is the ${REPORT.downPaymentLowPct}% down payment column realistic?`,
    answer: `It is a what-if on the median home value, not a count of loans originated. FHA-insured loans can allow ${REPORT.downPaymentLowPct}% down for borrowers with credit scores of 580 or higher (per the FDIC's 203(b) program summary linked in the sources), but lenders add mortgage insurance, underwriting, and loan limits. Many buyers put more down or use other programs; the column is for comparing places, not predicting your closing check.`,
  },
  {
    question: "Which states have the widest gap between young and older owners?",
    answer: `${short(gapHigh)} has the largest gap at ${gapHigh.gap.pct.toFixed(1)} percentage points (${pct1(gapHigh.ages[4].rate.pct)} at 65+ minus ${pct1(gapHigh.ages[0].rate.pct)} under 35). ${longList(gapWideTop.slice(1, 4).map((r) => `${short(r)} (${r.gap.pct.toFixed(1)} points)`))} follow. The smallest gaps include ${longList(gapNarrowBottom.map((r) => `${short(r)} (${r.gap.pct.toFixed(1)} points)`))}.`,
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

const description = `${pct1(us.rate.pct)} of U.S. households own; under-35 rate ${pct1(young.rate.pct)}, 65+ gap ${us.gap.pct.toFixed(0)} points. Rates by age and down-payment what-ifs, 50 states and DC. ACS ${REPORT.acsYear} CSV.`;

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
    description: `Homeownership rate overall and by householder age, gap between 65-and-over and under-35 rates, share of owner households headed by someone 65+, median home value, median household income, and what-if down payments at ${REPORT.downPaymentLowPct}% and ${REPORT.downPaymentHighPct}%, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "homeownership rate by state",
      "homeownership rate by age by state",
      "percentage of homeowners by state",
      "down payment on median home by state",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsTenure.href,
      REPORT_SOURCES.acsTenureAge.href,
      REPORT_SOURCES.acsHome.href,
      REPORT_SOURCES.acsIncome.href,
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

export default function HomeownershipRateByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Homeownership Rate by State", href: REPORT.path },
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
        <span className="text-ink-700">Homeownership Rate by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B25003, B25007, B25077, B19013`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, `}
          <strong>{pct1(us.rate.pct)} of U.S. households</strong>
          {` own the home they live in. That rate runs from a statistical tie at ${pct1(rateHigh.rate.pct)} in ${short(rateHigh)} and ${short(rateSecond)} down to ${pct1(rateLow.rate.pct)} in ${short(rateLow)}. For householders under 35 the national rate is `}
          <strong>{pct1(young.rate.pct)}</strong>
          {`, versus `}
          <strong>{pct1(old.rate.pct)}</strong>
          {` at 65 and over, a gap of ${us.gap.pct.toFixed(1)} percentage points.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "U.S. homeownership rate",
            value: pct1(us.rate.pct),
            note: `Highest: ${short(rateHigh)} and ${short(rateSecond)} ${pct1(rateHigh.rate.pct)} (tie). Lowest: ${short(rateLow)} ${pct1(rateLow.rate.pct)}`,
          },
          {
            label: "Under 35 vs 65 and over",
            value: `${pct1(young.rate.pct)} / ${pct1(old.rate.pct)}`,
            note: `Gap ${us.gap.pct.toFixed(1)} points nationally. Widest: ${short(gapHigh)} ${gapHigh.gap.pct.toFixed(1)} points`,
          },
          {
            label: `20% down on median home`,
            value: usd0(us.downHigh.value),
            note: `${us.downHighYears.value.toFixed(2)} years of median income (${usd0(us.income)}). ${REPORT.downPaymentLowPct}% what-if: ${usd0(us.downLow.value)}`,
          },
          {
            label: "Owner households headed by 65+",
            value: pct1(us.owners65Share.pct),
            note: `${short(owners65High)} ${pct1(owners65High.owners65Share.pct)} to ${short(owners65Low)} ${pct1(owners65Low.owners65Share.pct)}`,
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

        <h2>Homeownership rate by age of householder</h2>
        <p>
          {`The ACS publishes tenure for five age groups. Nationally the rate steps up from ${pct1(us.ages[0].rate.pct)} under 35 to ${pct1(us.ages[1].rate.pct)} at 35 to 44, ${pct1(us.ages[2].rate.pct)} at 45 to 54, ${pct1(us.ages[3].rate.pct)} at 55 to 64, and ${pct1(us.ages[4].rate.pct)} at 65 and over; ${risingEveryAgeStep} of ${total} places rise at every step. If you are under 35 and comparing states, the under-35 column in the table is the right benchmark, not the overall rate, which is weighted toward older householders (${pct1(us.ages[4].hhShare.pct)} of U.S. households are headed by someone 65 or older, and ${pct1(us.ages[0].hhShare.pct)} by someone under 35). The step from under 35 to 35 to 44 is ${firstStep.toFixed(1)} points, the largest of the four steps and ${((firstStep / us.gap.pct) * 100).toFixed(0)}% of the ${us.gap.pct.toFixed(1)}-point gap between the youngest and oldest groups.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Age of householder
              </th>
              <th scope="col" className={thClass}>
                U.S. rate
              </th>
              <th scope="col" className={thClass}>
                Share of U.S. households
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
                  {row.usRate.toFixed(1)}%{" "}
                  <span className="text-xs text-ink-400">±{row.usRateMoe.toFixed(1)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.usShare.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {row.highName} {row.highPct.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {row.lowName} {row.lowPct.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>Down payment what-if on the median home</h2>
        <p>
          {`Median home value is what owner-occupants report for the property, not the price a first-time buyer pays today. Multiplying by ${REPORT.downPaymentLowPct}% and ${REPORT.downPaymentHighPct}% shows how large a cash stake would be on that median; years-of-income divides the ${REPORT.downPaymentHighPct}% figure by median household income. Use the `}
          <Link href="/calculators/down-payment" className={linkClass}>
            down payment calculator
          </Link>
          {" "}
          and{" "}
          <Link href="/calculators/home-affordability" className={linkClass}>
            home affordability calculator
          </Link>
          {" "}
          for your price and income, and the{" "}
          <Link href="/guides/how-much-down-payment-for-house" className={linkClass}>
            how much down payment for a house guide
          </Link>
          {" "}
          for tradeoffs between low-down programs and PMI.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Median home value
              </th>
              <th scope="col" className={thClass}>
                {`${REPORT.downPaymentLowPct}% down`}
              </th>
              <th scope="col" className={thClass}>
                {`${REPORT.downPaymentHighPct}% down`}
              </th>
              <th scope="col" className={thClass}>
                {`${REPORT.downPaymentHighPct}% as years of income`}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {downWhatIfPlaces.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.downLow.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.downHigh.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.downHighYears.value.toFixed(2)} yrs
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`${REPORT.downPaymentLowPct}% down mirrors the FHA minimum for borrowers with a credit score of 580 or higher; it is not a count of actual FHA loans. Closing costs, mortgage insurance, and credit overlays are excluded.`}
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the highest homeownership rate. The bar shows
          that overall rate; other columns break out young and older householders, the age gap, and down-payment
          what-ifs on the median home.
        </p>
        <div className="mt-4">
          <StateHomeownershipTable rows={tableRows} usRate={us.rate.pct} />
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
          {`The same measures for the national benchmark, the highest and lowest overall rates, the highest and lowest under-35 rates, and the place where ${REPORT.downPaymentHighPct}% down consumes the most years of median income.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[880px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Overall rate
              </th>
              <th scope="col" className={thClass}>
                Under 35
              </th>
              <th scope="col" className={thClass}>
                65 and over
              </th>
              <th scope="col" className={thClass}>
                Age gap (pts)
              </th>
              <th scope="col" className={thClass}>
                Median home
              </th>
              <th scope="col" className={thClass}>
                20% down (yrs income)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremeRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.rate.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.ages[0].rate.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.ages[4].rate.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.gap.pct.toFixed(1)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.downHighYears.value.toFixed(2)} yrs
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>Using this report</h2>
        <ul>
          <li>
            <strong>Estimate how long you need to save for a down payment.</strong>
            {" "}
            {`Nationally ${REPORT.downPaymentHighPct}% down is ${usd0(us.downHigh.value)} on the median home, or ${us.downHighYears.value.toFixed(2)} years of median income. In ${short(downYearsMax)} it is ${downYearsMax.downHighYears.value.toFixed(2)} years. The `}
            <Link href="/calculators/savings-goal" className={linkClass}>
              savings goal calculator
            </Link>
            {" "}
            and{" "}
            <Link href="/guides/save-50000-in-3-years" className={linkClass}>
              save $50,000 in three years guide
            </Link>
            {" "}
            turn that stake into a monthly plan.
          </li>
          <li>
            <strong>Compare a move across states.</strong>
            {" "}
            {`Under-35 ownership is ${pct1(youngHigh.ages[0].rate.pct)} in ${short(youngHigh)} but ${pct1(youngLow.ages[0].rate.pct)} in ${short(youngLow)}. Pair this table with the `}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability by state report
            </Link>
            {" "}
            and{" "}
            <Link href="/reports/housing-cost-burden-by-state" className={linkClass}>
              housing cost burden report
            </Link>
            {" "}
            to see payment stress alongside tenure norms.
          </li>
          <li>
            <strong>See whether renting or buying is typical where you live.</strong>
            {" "}
            {`${pct1(us.renterShare.pct)} of U.S. households rent. In ${short(rateLow)} only ${pct1(rateLow.rate.pct)} own. The `}
            <Link href="/reports/rent-vs-buy-by-state" className={linkClass}>
              rent vs buy by state report
            </Link>
            ,{" "}
            <Link href="/calculators/rent-vs-buy" className={linkClass}>
              rent vs buy calculator
            </Link>
            , and{" "}
            <Link href="/guides/rent-vs-buy-decision" className={linkClass}>
              rent vs buy decision guide
            </Link>
            {" "}
            add breakeven math; they do not replace local tenure patterns.
          </li>
          <li>
            <strong>Place your age on the curve.</strong>
            {" "}
            {`If you are 30, the under-35 row (${pct1(us.ages[0].rate.pct)} nationally) is the apples-to-apples rate, not ${pct1(us.rate.pct)} overall. At 65 and over the rate is ${pct1(us.ages[4].rate.pct)}. The `}
            <Link href="/guides/how-much-house-can-i-afford" className={linkClass}>
              how much house can I afford guide
            </Link>
            {" "}
            walks through income and debt limits for a purchase at your stage.
          </li>
          <li>
            <strong>Gauge how old the owner base is.</strong>
            {" "}
            {`${pct1(us.owners65Share.pct)} of U.S. owner households are headed by someone 65 or older, from ${pct1(owners65Low.owners65Share.pct)} in ${short(owners65Low)} to ${pct1(owners65High.owners65Share.pct)} in ${short(owners65High)}. The `}
            <Link href="/reports/mortgage-free-homeowners-by-state" className={linkClass}>
              mortgage-free homeowners report
            </Link>
            {" "}
            shows how many owners in each state have no mortgage at all.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Overall tenure</strong>
            {" "}
            comes from ACS table B25003: owner-occupied units (B25003_002) divided by occupied housing units
            (B25003_001), which count households.
          </li>
          <li>
            <strong>Tenure by age</strong>
            {" "}
            uses B25007 owner and renter cells by age of householder, rolled into the five groups on this page
            (for example under 35 combines 15 to 24 and 25 to 34). Each age rate is owners in the group divided
            by owners plus renters in the group.
          </li>
          <li>
            <strong>Gaps and shares</strong>
            {" "}
            subtract two rates (65+ minus under 35) or divide owner age counts by total owners. Margins use
            the square root of the sum of squared published margins, following the ACS General Handbook,
            chapter 8.
          </li>
          <li>
            <strong>Median home value and income</strong>
            {" "}
            (B25077 and B19013) are imported from the mortgage affordability report so every state report uses
            the same values. Down-payment dollars are
            {" "}
            {`${REPORT.downPaymentLowPct}% and ${REPORT.downPaymentHighPct}% times median home value; years of income divide the ${REPORT.downPaymentHighPct}% amount by median household income.`}
          </li>
          <li>
            <strong>Checks</strong>
            {" "}
            in the data module require owners plus renters to equal households, age cells to sum to tenure
            totals, state rows to add to the U.S. row, and owner/renter counts to match the housing cost
            burden report.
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
            not the age of every adult in the home. A 40-year-old living with parents counts in the parents'
            age group.
          </li>
          <li>
            <strong>65 and over is a wide bucket</strong>
            {" "}
            (65 to 74, 75 to 84, and 85+ combined). It mixes recent retirees with long-term owners.
          </li>
          <li>
            <strong>Tenure is by household,</strong>
            {" "}
            not by person. Vacant homes, second homes, and group quarters are excluded from ACS household
            tables.
          </li>
          <li>
            <strong>Median home value is owner-reported</strong>
            {" "}
            for owner-occupied units. It can lag market prices and does not separate condominiums from
            single-family homes.
          </li>
          <li>
            <strong>Down-payment columns are what-ifs.</strong>
            {" "}
            They ignore closing costs, mortgage insurance, credit scores, and local down-payment assistance.
          </li>
          <li>
            <strong>The ACS cannot show timing.</strong>
            {" "}
            A high 65+ rate does not prove people bought young; a low under-35 rate does not prove they never
            will buy.
          </li>
          <li>
            <strong>One-year estimates move.</strong>
            {" "}
            Small states and thin age cells carry wider margins; see the MOE columns before ranking places
            that are close.
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsTenure,
          REPORT_SOURCES.acsTenureAge,
          REPORT_SOURCES.acsHome,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.fhaDownPayment,
        ]}
        checked="December 2026"
        note={`The estimates and margins for tables B25003 and B25007 were read from the Census Bureau's ACS ${REPORT.acsYear} 1-year Summary File on December 5, 2026. Median home value and income match the mortgage affordability report. Owner and renter counts tie to the housing cost burden report for all ${total + 1} places.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (rates, gaps, down-payment what-ifs, margins, rankings) are
          licensed under{" "}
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
              href: "/calculators/down-payment",
              label: "Down Payment Calculator",
              note: `Cash needed at ${REPORT.downPaymentHighPct}% vs ${REPORT.downPaymentLowPct}% down on your price`,
            },
            {
              href: "/calculators/home-affordability",
              label: "Home Affordability Calculator",
              note: `See what income a ${usd0(us.value)} home (the U.S. median) takes`,
            },
            {
              href: "/calculators/mortgage",
              label: "Mortgage Calculator",
              note: `Monthly payment on the median home after ${usd0(us.downHigh.value)} down`,
            },
            {
              href: "/calculators/rent-vs-buy",
              label: "Rent vs Buy Calculator",
              note: `${pct1(us.renterShare.pct)} of U.S. households rent: test whether buying wins for you`,
            },
            {
              href: "/calculators/savings-goal",
              label: "Savings Goal Calculator",
              note: `Plan a monthly deposit toward ${usd0(us.downLow.value)} (${REPORT.downPaymentLowPct}% down) or ${usd0(us.downHigh.value)} (${REPORT.downPaymentHighPct}%)`,
            },
            {
              href: "/calculators/debt-to-income",
              label: "Debt-to-Income Calculator",
              note: `Enter your monthly debts and income, with ${usd0(us.income)} as the U.S. median to compare`,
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
          <Link href="/reports/rent-by-bedroom-by-state" className={linkClass}>
            rent by bedroom by state
          </Link>
          ,{" "}
          <Link href="/reports/property-tax-by-state" className={linkClass}>
            property tax by state
          </Link>
          ,{" "}
          <Link href="/reports/homeowners-insurance-by-state" className={linkClass}>
            homeowners insurance by state
          </Link>
          , and guides{" "}
          <Link href="/guides/15-year-vs-30-year-mortgage" className={linkClass}>
            15-year vs 30-year mortgage
          </Link>
          ,{" "}
          <Link href="/guides/how-much-down-payment-for-house" className={linkClass}>
            how much down payment for a house
          </Link>
          , and{" "}
          <Link href="/calculators/house-payment" className={linkClass}>
            house payment calculator
          </Link>
          .
        </p>
      </section>
    </div>
  );
}