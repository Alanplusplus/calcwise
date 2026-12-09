import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateMillionDollarTable } from "@/components/StateMillionDollarTable";
import {
  AFFORDABILITY_PINNED,
  BANDS,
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
  type ValueResult,
} from "@/lib/reports/million-dollar-homes-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Million-Dollar Homes by State: Share Worth $1M+";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = ValueResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));
const place = (abbr: string) => {
  const r = STATE_RESULTS.find((s) => s.abbr === abbr);
  if (!r) throw new Error(`million-dollar-homes-by-state page: no row for ${abbr}`);
  return r;
};

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;
// Positions in each place's list of six price bands
const UNDER200 = 0;
const MID_1M = 4;

// Share of homes worth $1 million or more (the ranking column)
const byShare = STATE_RESULTS;
const shareHigh = byShare[0];
const shareSecond = byShare[1];
const shareThird = byShare[2];
const shareLow = byShare[total - 1];
const shareTop = byShare.slice(0, 10);
const shareBottom = byShare.slice(-3).reverse();
const aboveUs = STATE_RESULTS.filter((r) => r.over1mShare.pct > us.over1mShare.pct).length;
const atOrAbove10 = STATE_RESULTS.filter((r) => r.over1mShare.pct >= 10).length;
const atOrAbove5 = STATE_RESULTS.filter((r) => r.over1mShare.pct >= 5).length;
const below3 = STATE_RESULTS.filter((r) => r.over1mShare.pct < 3).length;
const below2 = STATE_RESULTS.filter((r) => r.over1mShare.pct < 2).length;
const gapHiCa = shareHigh.over1mShare.pct - shareSecond.over1mShare.pct;
const gapHiCaMoe = Math.hypot(shareHigh.over1mShare.moe, shareSecond.over1mShare.moe);

// Counts of homes
const byCount = sortedBy((r) => r.over1m);
const countTop5 = byCount.slice(0, 5);
const countTop5Share = (countTop5.reduce((s, r) => s + r.over1m, 0) / us.over1m) * 100;
const countTop2Share = (byCount.slice(0, 2).reduce((s, r) => s + r.over1m, 0) / us.over1m) * 100;
const ca = place("CA");
const caOwnerShare = (ca.owners / us.owners) * 100;
const fl = place("FL");
const tx = place("TX");
const with100k = STATE_RESULTS.filter((r) => r.over1m >= 100_000).length;

// $2 million or more
const by2m = sortedBy((r) => r.over2mShare.pct);
const top2m = by2m.slice(0, 5);
const wy = place("WY");
const ca2mOfUs = (ca.over2m / us.over2m) * 100;

// Median home value against $1 million
const byRatio = sortedBy((r) => r.millionOverMedian.value);
const ratioHigh = byRatio[0];
const ratioSecond = byRatio[1];
const ratioLow = byRatio[total - 1];
const over3x = STATE_RESULTS.filter((r) => r.millionOverMedian.value > 3).length;
const over4x = STATE_RESULTS.filter((r) => r.millionOverMedian.value > 4).length;
const medianAt500k = STATE_RESULTS.filter((r) => r.value >= 500_000).length;
const medianBelow300k = STATE_RESULTS.filter((r) => r.value < 300_000).length;
const maxMedian = Math.max(...STATE_RESULTS.map((r) => r.value));
const under200Majority = STATE_RESULTS.filter((r) => r.bands[UNDER200].share.pct > 50).map((r) => r.abbr).sort();

// Income needed for a $1 million home
const byNeed = sortedBy((r) => r.incomeNeeded.value);
const needHigh = byNeed[0];
const needTop = byNeed.slice(0, 4);
const needLow = byNeed[total - 1];
const needBottom = byNeed.slice(-4).reverse();
const needSpread = needHigh.incomeNeeded.value - needLow.incomeNeeded.value;
const byNeedRel = sortedBy((r) => r.incomeNeededOverMedian.value);
const needRelHigh = byNeedRel[0];
const needRelTop = byNeedRel.slice(0, 3);
const needRelLow = byNeedRel[total - 1];
const needRelBottom = byNeedRel.slice(-3).reverse();
const needOver3x = STATE_RESULTS.filter((r) => r.incomeNeededOverMedian.value > 3).length;
const needUnder25x = STATE_RESULTS.filter((r) => r.incomeNeededOverMedian.value < 2.5).length;

const corrShareValue = correlation(
  STATE_RESULTS.map((r) => r.over1mShare.pct),
  STATE_RESULTS.map((r) => r.value),
);
const corrShareIncome = correlation(
  STATE_RESULTS.map((r) => r.over1mShare.pct),
  STATE_RESULTS.map((r) => r.income),
);
const corrShareNeed = correlation(
  STATE_RESULTS.map((r) => r.over1mShare.pct),
  STATE_RESULTS.map((r) => r.incomeNeededOverMedian.value),
);

const bandRows = ["US", shareHigh.abbr, shareSecond.abbr, ...countTop5.filter((r) => r.abbr !== shareSecond.abbr).map((r) => r.abbr), shareLow.abbr].map((abbr) => {
  const r: Omit<Result, "rank"> = abbr === "US" ? us : place(abbr);
  return { label: abbr === "US" ? "United States" : r.name, r };
});

const extremeRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: `${short(shareHigh)} (highest share, lowest income needed)`, r: shareHigh },
  { label: `${short(shareLow)} (lowest share)`, r: shareLow },
  { label: `${short(needHigh)} (highest income needed)`, r: needHigh },
  { label: `${short(needRelHigh)} (highest income needed against median income)`, r: needRelHigh },
];

if (
  shareHigh.abbr !== "HI" ||
  shareSecond.abbr !== "CA" ||
  shareThird.abbr !== "DC" ||
  gapHiCa < 9 ||
  gapHiCa <= gapHiCaMoe ||
  shareTop.map((r) => r.abbr).join(",") !== "HI,CA,DC,WA,MA,NY,CO,NJ,UT,VA" ||
  shareLow.abbr !== "WV" ||
  shareBottom.map((r) => r.abbr).join(",") !== "WV,MS,ND" ||
  aboveUs !== 12 ||
  atOrAbove10 !== 9 ||
  atOrAbove5 !== 24 ||
  below3 !== 20 ||
  below2 !== 10 ||
  countTop5.map((r) => r.abbr).join(",") !== "CA,NY,FL,WA,TX" ||
  countTop5Share < 57 ||
  countTop5Share > 58.5 ||
  countTop2Share < 41 ||
  countTop2Share > 42 ||
  caOwnerShare < 8.5 ||
  caOwnerShare > 9.2 ||
  fl.rank !== 15 ||
  tx.over1mShare.pct < 4 ||
  tx.over1mShare.pct > 5.5 ||
  with100k !== 17 ||
  top2m.map((r) => r.abbr).join(",") !== "CA,HI,DC,WY,WA" ||
  ca2mOfUs < 36 ||
  ca2mOfUs > 39 ||
  ratioHigh.abbr !== "WV" ||
  ratioSecond.abbr !== "MS" ||
  ratioLow.abbr !== "HI" ||
  over3x !== 22 ||
  over4x !== 8 ||
  medianAt500k !== 9 ||
  medianBelow300k !== 19 ||
  maxMedian >= REPORT.benchmarkValue ||
  under200Majority.join(",") !== "MS,WV" ||
  needHigh.abbr !== "IL" ||
  needTop.map((r) => r.abbr).join(",") !== "IL,NJ,CT,VT" ||
  needLow.abbr !== "HI" ||
  needBottom.map((r) => r.abbr).join(",") !== "HI,AL,ID,AZ" ||
  needRelHigh.abbr !== "MS" ||
  needRelTop.map((r) => r.abbr).join(",") !== "MS,WV,KY" ||
  needRelLow.abbr !== "HI" ||
  needRelBottom.map((r) => r.abbr).join(",") !== "HI,DC,MD" ||
  needOver3x !== 33 ||
  needUnder25x !== 2 ||
  corrShareValue < 0.9 ||
  corrShareValue > 0.96 ||
  corrShareIncome < 0.6 ||
  corrShareIncome > 0.72 ||
  corrShareNeed > -0.65 ||
  corrShareNeed < -0.75 ||
  needLow.abbr !== shareHigh.abbr ||
  AFFORDABILITY_PINNED.guidelinePct !== 28 ||
  BANDS.length !== 6 ||
  us.over1mShare.pct < 8 ||
  us.over1mShare.pct > 9
) {
  throw new Error(
    "The million-dollar-homes findings no longer match the data. Rewrite rankings, the concentration findings, the income-needed findings, and the correlation findings.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  share: r.over1mShare.pct,
  shareMoe: r.over1mShare.moe,
  homes: r.over1m,
  homesMoe: r.over1mMoe,
  usShare: r.usShare1m.pct,
  share2m: r.over2mShare.pct,
  share2mMoe: r.over2mShare.moe,
  value: r.value,
  incomeNeeded: r.incomeNeeded.value,
  incomeNeededMoe: r.incomeNeeded.moe,
  needOverMedian: r.incomeNeededOverMedian.value,
}));

const down = REPORT.benchmarkValue * (AFFORDABILITY_PINNED.downPaymentPct / 100);

const findings: { lead: string; body: string }[] = [
  {
    lead: `${pct1(us.over1mShare.pct)} of U.S. owner-occupied homes, ${millions(us.over1m)} of ${millions(us.owners)}, are worth $1 million or more; ${pct1(us.over2mShare.pct)}, ${millions(us.over2m)}, are worth $2 million or more.`,
    body: `The value is the owner's own estimate of what the home would sell for, and the count covers homes people live in and own, not rentals or vacant homes. The national median home is worth ${usd0(us.value)}, so $1 million is ${us.millionOverMedian.value.toFixed(2)} times the median home, and ${pct1(us.over500kShare.pct)} of owner-occupied homes are worth $500,000 or more.`,
  },
  {
    lead: `${short(shareHigh)} has the highest share of homes worth $1 million or more, ${pct1(shareHigh.over1mShare.pct)}, ahead of ${short(shareSecond)} (${pct1(shareSecond.over1mShare.pct)}) and ${short(shareThird)} (${pct1(shareThird.over1mShare.pct)}).`,
    body: `The gap between ${short(shareHigh)} and ${short(shareSecond)} is ${gapHiCa.toFixed(1)} points, well outside the combined margin of error of ±${gapHiCaMoe.toFixed(1)}. The next places are ${longList(shareTop.slice(3).map((r) => `${short(r)} (${pct1(r.over1mShare.pct)})`))}. ${aboveUs} of ${total} places are above the U.S. share and ${atOrAbove10} are at 10% or more. ${atOrAbove5} places are at 5% or more, while ${below3} are below 3% and ${below2} below 2%; the lowest are ${longList(shareBottom.map((r) => `${short(r)} (${pct1(r.over1mShare.pct)})`))}.`,
  },
  {
    lead: `One state holds a third of the country's million-dollar homes: ${short(ca)} has ${count0(ca.over1m)}, ${pct1(ca.usShare1m.pct)} of the U.S. total, with ${pct1(caOwnerShare)} of owner-occupied homes.`,
    body: `${longList(countTop5.map((r) => `${short(r)} (${count0(r.over1m)}, ${pct1(r.usShare1m.pct)})`))} are the five states with the most, and together they hold ${pct1(countTop5Share)} of all U.S. homes worth $1 million or more; California and New York alone hold ${pct1(countTop2Share)}. Counts and shares tell different stories: ${short(fl)} and ${short(tx)} are in the top five by count, but only ${pct1(fl.over1mShare.pct)} and ${pct1(tx.over1mShare.pct)} of their owner-occupied homes are worth $1 million or more, against ${pct1(shareHigh.over1mShare.pct)} in ${short(shareHigh)}. ${with100k} places have at least 100,000 such homes.`,
  },
  {
    lead: `At $2 million or more the order changes: ${longList(top2m.map((r) => `${short(r)} (${pct1(r.over2mShare.pct)})`))} have the highest shares.`,
    body: `${short(ca)} alone holds ${pct1(ca2mOfUs)} of the ${millions(us.over2m)} U.S. homes in that range. ${short(wy)} is fourth with ${pct1(wy.over2mShare.pct)} (margin ±${wy.over2mShare.moe.toFixed(1)} points) on a base of ${count0(wy.owners)} owner-occupied homes, so a small number of high-value homes moves its share a long way. Table B25075 stops at "$3,000,000 and up," so the very top of the scale is not split further.`,
  },
  {
    lead: `A $1 million home is a different purchase in different places: it is ${ratioLow.millionOverMedian.value.toFixed(2)} times the median home in ${short(ratioLow)} and ${ratioHigh.millionOverMedian.value.toFixed(2)} times in ${short(ratioHigh)}.`,
    body: `The median home is worth ${usd0(ratioLow.value)} in ${short(ratioLow)} and ${usd0(ratioHigh.value)} in ${short(ratioHigh)} (${short(ratioSecond)}: ${usd0(ratioSecond.value)}). No place has a median home worth $1 million; the highest median is ${usd0(maxMedian)}. In ${over3x} of ${total} places $1 million is more than three times the median home, and in ${over4x} it is more than four times. Only ${medianAt500k} places have a median home worth $500,000 or more, while ${medianBelow300k} are below $300,000. In ${longList(under200Majority.map((abbr) => short(place(abbr))))} more than half of owner-occupied homes are worth less than $200,000.`,
  },
  {
    lead: `Carrying a $1 million home takes about ${usd0(us.incomeNeeded.value)} of household income at the ${AFFORDABILITY_PINNED.guidelinePct}% guideline, ${us.incomeNeededOverMedian.value.toFixed(2)} times the U.S. median household income of ${usd0(us.income)}.`,
    body: `That is for ${usd0(down)} down (${AFFORDABILITY_PINNED.downPaymentPct}%) and a ${AFFORDABILITY_PINNED.termYears}-year fixed mortgage at ${AFFORDABILITY_PINNED.rate.toFixed(2)}%: ${usd0(us.pi)} a month in principal and interest, plus ${usd0(us.taxMonthly.value)} of property tax at the national effective rate of ${us.taxRate.value.toFixed(2)}%, for a payment of ${usd0(us.payment.value)} a month. By place the income needed runs from ${usd0(needLow.incomeNeeded.value)} in ${short(needLow)} to ${usd0(needHigh.incomeNeeded.value)} in ${short(needHigh)}, a spread of ${usd0(needSpread)}. Principal and interest are identical everywhere, so the whole spread comes from property tax: ${usd0(needLow.taxMonthly.value)} a month in ${short(needLow)} (${needLow.taxRate.value.toFixed(2)}% effective rate) against ${usd0(needHigh.taxMonthly.value)} in ${short(needHigh)} (${needHigh.taxRate.value.toFixed(2)}%).`,
  },
  {
    lead: `${short(needLow)} has the highest share of million-dollar homes and also the lowest income needed to carry one.`,
    body: `The highest income needed is in ${longList(needTop.map((r) => `${short(r)} (${usd0(r.incomeNeeded.value)})`))}; the lowest is in ${longList(needBottom.map((r) => `${short(r)} (${usd0(r.incomeNeeded.value)})`))}. These are places with very different property tax rates, not different prices: the price is $1 million everywhere.`,
  },
  {
    lead: `Against local incomes, the same $1 million home takes ${needRelHigh.incomeNeededOverMedian.value.toFixed(2)} times the median household income in ${short(needRelHigh)} and ${needRelLow.incomeNeededOverMedian.value.toFixed(2)} times in ${short(needRelLow)}.`,
    body: `After ${short(needRelHigh)}, the highest multiples are ${longList(needRelTop.slice(1).map((r) => `${short(r)} (${r.incomeNeededOverMedian.value.toFixed(2)}x)`))}; the lowest are ${longList(needRelBottom.map((r) => `${short(r)} (${r.incomeNeededOverMedian.value.toFixed(2)}x)`))}. In ${needOver3x} of ${total} places the income needed is more than three times the median household income, and in only ${needUnder25x} it is under 2.5 times. The correlation between the share of million-dollar homes and that multiple is ${corrShareNeed.toFixed(2)}: against local incomes a $1 million home is less of a stretch where such homes are more common.`,
  },
  {
    lead: `The share of million-dollar homes rises with the median home value almost mechanically and with household income more loosely.`,
    body: `Across the ${total} places the correlation of the $1 million share with the median home value is ${corrShareValue.toFixed(2)} and with the median household income ${corrShareIncome.toFixed(2)}. Those are associations; they do not show why a place has expensive homes.`,
  },
  {
    lead: `Every column in the sortable table is also in the CSV, with margins of error.`,
    body: `Counts and shares come from the 34 value brackets of table B25075. Owner-occupied counts match the homeownership rate report row for row, and the median home value, median household income, and property tax rates are the ones in the mortgage affordability and property tax reports.`,
  },
];

const faqs = [
  {
    question: "What percent of homes in the U.S. are worth $1 million or more?",
    answer: `In the ${REPORT.acsYear} ACS, ${pct1(us.over1mShare.pct)} of U.S. owner-occupied homes (${millions(us.over1m)} of ${millions(us.owners)}) are worth $1 million or more by the owner's own estimate, and ${pct1(us.over2mShare.pct)} are worth $2 million or more. The count does not include rentals or vacant homes, and the median home is worth ${usd0(us.value)}.`,
  },
  {
    question: "Which state has the most million-dollar homes?",
    answer: `${short(ca)} has the most, ${count0(ca.over1m)} owner-occupied homes worth $1 million or more, ${pct1(ca.usShare1m.pct)} of the U.S. total. ${longList(countTop5.slice(1).map((r) => `${short(r)} (${count0(r.over1m)})`))} follow. By share of its own homes, ${short(shareHigh)} is first at ${pct1(shareHigh.over1mShare.pct)}, then ${short(shareSecond)} (${pct1(shareSecond.over1mShare.pct)}) and ${short(shareThird)} (${pct1(shareThird.over1mShare.pct)}).`,
  },
  {
    question: "How much income do you need to afford a $1 million house?",
    answer: `At the ${AFFORDABILITY_PINNED.guidelinePct}% guideline, about ${usd0(us.incomeNeeded.value)} a year nationally, assuming ${AFFORDABILITY_PINNED.downPaymentPct}% down (${usd0(down)}), a ${AFFORDABILITY_PINNED.termYears}-year fixed mortgage at ${AFFORDABILITY_PINNED.rate.toFixed(2)}% (Freddie Mac, week of ${AFFORDABILITY_PINNED.rateDate}), and property tax at the national effective rate. The monthly payment is ${usd0(us.payment.value)}. By state it ranges from ${usd0(needLow.incomeNeeded.value)} in ${short(needLow)} to ${usd0(needHigh.incomeNeeded.value)} in ${short(needHigh)}. Homeowners insurance, HOA dues, and maintenance are not included, so the real figure is higher.`,
  },
  {
    question: "Why is the income needed lowest in Hawaii when its homes are the most expensive?",
    answer: `Because the price in this what-if is fixed at $1 million, and the only thing that changes by state is property tax. ${short(needLow)} has the lowest effective property tax rate in the data, ${needLow.taxRate.value.toFixed(2)}%, which adds ${usd0(needLow.taxMonthly.value)} a month to the payment; ${short(needHigh)} adds ${usd0(needHigh.taxMonthly.value)} at ${needHigh.taxRate.value.toFixed(2)}%. A $1 million home in Hawaii is also only ${needLow.millionOverMedian.value.toFixed(2)} times the median home there, so it is a more common purchase than in most states.`,
  },
  {
    question: "Does the count include second homes, condos, and rentals?",
    answer: `It includes condominiums, houses, and mobile homes that are owner-occupied, meaning the owner lives there. It excludes rentals, vacant homes, and second homes held by people who live elsewhere, so it understates the number of high-value homes in resort areas. Value is the owner's own estimate of what the property would sell for, not a sale price or a tax assessment.`,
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

const description = `${pct1(us.over1mShare.pct)} of U.S. owner-occupied homes are worth $1M or more, from ${pct1(shareLow.over1mShare.pct)} to ${pct1(shareHigh.over1mShare.pct)} by state. Counts, income needed, ACS ${REPORT.acsYear} CSV.`;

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
    description: `Owner-occupied homes worth $1 million or more and $2 million or more (counts and shares), the distribution of owner-occupied homes across six price bands, median home value, median household income, and the monthly payment and household income needed to carry a $1 million home at the mortgage affordability report's terms, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "million dollar homes by state",
      "percent of homes worth over 1 million by state",
      "income needed for a 1 million dollar house",
      "home value distribution by state",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsValue.href,
      REPORT_SOURCES.acsMedianValue.href,
      REPORT_SOURCES.acsIncome.href,
      REPORT_SOURCES.acsTax.href,
      REPORT_SOURCES.acsTenure.href,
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

export default function MillionDollarHomesByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Million-Dollar Homes by State", href: REPORT.path },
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
        <span className="text-ink-700">Million-Dollar Homes by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B25075, B25077, B25103, B19013`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, `}
          <strong>{pct1(us.over1mShare.pct)} of U.S. owner-occupied homes</strong>
          {` (${millions(us.over1m)}) are worth $1 million or more. The share runs from ${pct1(shareLow.over1mShare.pct)} in ${short(shareLow)} to `}
          <strong>{pct1(shareHigh.over1mShare.pct)}</strong>
          {` in ${short(shareHigh)}, and ${short(ca)} alone has ${pct1(ca.usShare1m.pct)} of all such homes. Carrying a $1 million home at the ${AFFORDABILITY_PINNED.guidelinePct}% guideline takes about `}
          <strong>{usd0(us.incomeNeeded.value)}</strong>
          {` a year of household income nationally.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Homes worth $1 million or more",
            value: pct1(us.over1mShare.pct),
            note: `${millions(us.over1m)} homes. Highest: ${short(shareHigh)} ${pct1(shareHigh.over1mShare.pct)}. Lowest: ${short(shareLow)} ${pct1(shareLow.over1mShare.pct)}`,
          },
          {
            label: "Homes worth $2 million or more",
            value: pct1(us.over2mShare.pct),
            note: `${millions(us.over2m)} homes. Highest: ${short(top2m[0])} ${pct1(top2m[0].over2mShare.pct)}, then ${short(top2m[1])} ${pct1(top2m[1].over2mShare.pct)}`,
          },
          {
            label: "Million-dollar homes in the top state",
            value: pct1(ca.usShare1m.pct),
            note: `${short(ca)} has ${count0(ca.over1m)} of the ${count0(us.over1m)} U.S. homes worth $1 million or more`,
          },
          {
            label: "Income needed for a $1M home",
            value: usd0(us.incomeNeeded.value),
            note: `${us.incomeNeededOverMedian.value.toFixed(2)}x the median household income. Lowest: ${short(needLow)} ${usd0(needLow.incomeNeeded.value)}. Highest: ${short(needHigh)} ${usd0(needHigh.incomeNeeded.value)}`,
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

        <h2>Owner-occupied homes by price band</h2>
        <p>
          {`The ACS publishes 34 value brackets; this report adds them up into six bands. Nationally ${pct1(us.bands[UNDER200].share.pct)} of owner-occupied homes are worth less than $200,000, ${pct1(us.bands[1].share.pct)} are worth $200,000 to $399,999, and ${pct1(us.bands[MID_1M].share.pct)} are worth $1 million to $1.99 million. The table compares the national mix with the two places that have the highest shares of million-dollar homes (${short(shareHigh)} and ${short(shareSecond)}), the other three states in the top five by count (${longList(countTop5.filter((r) => r.abbr !== shareSecond.abbr).map((r) => short(r)))}), and ${short(shareLow)}, the place with the lowest share. In ${short(place("WV"))} more than half of owner-occupied homes are worth under $200,000 and only ${pct1(place("WV").over1mShare.pct)} reach $1 million; in ${short(place("HI"))} ${pct1(place("HI").bands[UNDER200].share.pct)} are under $200,000.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              {BANDS.map((b) => (
                <th key={b.key} scope="col" className={thClass}>
                  {b.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {bandRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                {r.bands.map((b) => (
                  <td key={b.key} className="px-3 py-2 text-right tabular-nums text-ink-700">
                    {b.share.pct.toFixed(1)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Each row adds up to 100% of the owner-occupied homes in the place. The highest band, $2 million or
        more, includes the Census Bureau's open-ended top bracket of $3,000,000 and up.
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the highest share of owner-occupied homes worth
          $1 million or more. The bar shows that share; the other columns give the number of such homes, the
          state's part of the national total, the share worth $2 million or more, the median home value, and
          the income needed to carry a $1 million home there.
        </p>
        <div className="mt-4">
          <StateMillionDollarTable rows={tableRows} usShare={us.over1mShare.pct} />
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
        <h2>What a $1 million home takes, side by side</h2>
        <p>
          {`The same what-if for the national benchmark and for the places at the ends of the rankings: ${usd0(down)} down, a ${AFFORDABILITY_PINNED.termYears}-year fixed mortgage at ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, and each place's own effective property tax rate. Principal and interest are ${usd0(us.pi)} a month in every row, so the differences in the payment are differences in property tax.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Homes worth $1M+
              </th>
              <th scope="col" className={thClass}>
                Median home value
              </th>
              <th scope="col" className={thClass}>
                $1M vs. median home
              </th>
              <th scope="col" className={thClass}>
                Effective tax rate
              </th>
              <th scope="col" className={thClass}>
                Monthly payment
              </th>
              <th scope="col" className={thClass}>
                Income needed
              </th>
              <th scope="col" className={thClass}>
                vs. median income
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremeRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.over1mShare.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.millionOverMedian.value.toFixed(2)}x
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.taxRate.value.toFixed(2)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.payment.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.incomeNeeded.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.incomeNeededOverMedian.value.toFixed(2)}x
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
            <strong>Size up a $1 million purchase before you shop.</strong>
            {" "}
            {`Nationally the what-if payment is ${usd0(us.payment.value)} a month on ${usd0(down)} down, and the income that keeps it at ${AFFORDABILITY_PINNED.guidelinePct}% of gross income is ${usd0(us.incomeNeeded.value)}. Run your own price and rate in the `}
            <Link href="/calculators/home-affordability" className={linkClass}>
              home affordability calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/calculators/mortgage" className={linkClass}>
              mortgage calculator
            </Link>
            .
          </li>
          <li>
            <strong>Compare states by property tax, not only by price.</strong>
            {" "}
            {`The same $1 million home adds ${usd0(needLow.taxMonthly.value)} a month in property tax in ${short(needLow)} and ${usd0(needHigh.taxMonthly.value)} in ${short(needHigh)}. The `}
            <Link href="/reports/property-tax-by-state" className={linkClass}>
              property tax by state report
            </Link>
            {" "}
            has the effective rate of every state, and the{" "}
            <Link href="/reports/homeowners-insurance-by-state" className={linkClass}>
              homeowners insurance report
            </Link>
            {" "}
            covers the other large cost left out here.
          </li>
          <li>
            <strong>Place a price in its local market.</strong>
            {" "}
            {`In ${short(shareHigh)} ${pct1(shareHigh.over1mShare.pct)} of owner-occupied homes are worth $1 million or more, so it is a common price; in ${short(shareLow)} only ${pct1(shareLow.over1mShare.pct)} are. The `}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability by state report
            </Link>
            {" "}
            shows the payment on each state's median home.
          </li>
          <li>
            <strong>Plan the down payment.</strong>
            {" "}
            {`${AFFORDABILITY_PINNED.downPaymentPct}% down on $1 million is ${usd0(down)}. The `}
            <Link href="/calculators/down-payment" className={linkClass}>
              down payment calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/how-much-down-payment-for-house" className={linkClass}>
              how much down payment for a house guide
            </Link>
            {" "}
            compare smaller down payments against mortgage insurance.
          </li>
          <li>
            <strong>Check the income side by age.</strong>
            {" "}
            {`The income needed, ${usd0(us.incomeNeeded.value)}, is far above the median for any age group. The `}
            <Link href="/reports/income-by-age-by-state" className={linkClass}>
              household income by age report
            </Link>
            {" "}
            shows the median at 25 to 44, 45 to 64, and 65 and over in each state.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Counts by value</strong>
            {" "}
            come from ACS table B25075, owner-occupied housing units by value, which has 34 brackets from
            “less than $10,000” to “$3,000,000 and up” (B25075_002 to B25075_035). Homes worth $1 million or more
            are the last six brackets, and homes worth $2 million or more are the last three.
          </li>
          <li>
            <strong>Shares and margins</strong>
            {" "}
            divide a sum of brackets by owner-occupied homes (B25075_001). A sum's margin is the square root
            of the sum of squared margins, and a share's margin follows the ACS General Handbook, chapter 8.
          </li>
          <li>
            <strong>The $1 million what-if</strong>
            {" "}
            {`uses the terms of the mortgage affordability report: ${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.termYears}-year fixed, ${AFFORDABILITY_PINNED.rate.toFixed(2)}% (Freddie Mac average for the week of ${AFFORDABILITY_PINNED.rateDate}). Property tax is $1 million times the place's effective rate (median property tax paid divided by median home value, as in the property tax report), divided by 12. The income needed is the payment times 12 divided by ${AFFORDABILITY_PINNED.guidelinePct}%.`}
          </li>
          <li>
            <strong>Median home value and income</strong>
            {" "}
            (B25077 and B19013) are the values in the mortgage affordability report, so every state report uses
            the same figures.
          </li>
          <li>
            <strong>Checks</strong>
            {" "}
            in the data module require the 34 brackets to add to the owner-occupied total in every row,
            owner-occupied counts to match the homeownership rate report, the median home value to fall in the
            bracket where the cumulative count passes one half, and state rows to add to the U.S. row.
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
            <strong>Value is the owner's estimate,</strong>
            {" "}
            of what the home and lot would sell for. It is not a sale price or a tax assessment, and it can
            lag the market.
          </li>
          <li>
            <strong>Only owner-occupied homes are counted.</strong>
            {" "}
            Rentals, vacant homes, and second homes held by people who live elsewhere are excluded, so resort
            and rental markets are understated.
          </li>
          <li>
            <strong>States hide metro areas.</strong>
            {" "}
            A share of 10% can mean one expensive metro surrounded by cheaper towns. The state figure says how
            common a price is across the state, not in any one city.
          </li>
          <li>
            <strong>The top of the scale is a bracket.</strong>
            {" "}
            Homes worth $3,000,000 or more are one bracket, so the report cannot say how many are worth $5
            million.
          </li>
          <li>
            <strong>The $1 million home is a what-if.</strong>
            {" "}
            {`It uses a fixed price, ${AFFORDABILITY_PINNED.downPaymentPct}% down, a fixed mortgage rate, and the ${AFFORDABILITY_PINNED.guidelinePct}% guideline. It leaves out homeowners insurance, HOA dues, maintenance, and closing costs, so the true income needed is higher.`}
          </li>
          <li>
            <strong>The property tax rate is the median owner's.</strong>
            {" "}
            In states that limit how fast assessed values rise for long-time owners (California is the
            best-known case), a new buyer can pay a higher rate than the median owner, so the income needed
            there is likely understated.
          </li>
          <li>
            <strong>One-year estimates move.</strong>
            {" "}
            Small places and high brackets carry wide margins; check the margin columns before ranking places
            that are close.
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsValue,
          REPORT_SOURCES.acsMedianValue,
          REPORT_SOURCES.acsTax,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsTenure,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.pmms,
        ]}
        checked="December 2026"
        note={`The estimates and margins for table B25075 were read from the Census Bureau's ACS ${REPORT.acsYear} 1-year Summary File on December 9, 2026. Median home value, median income, and property tax rates match the mortgage affordability and property tax reports, and owner-occupied counts tie to the homeownership rate report, for all ${total + 1} places.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (counts, shares, the $1 million what-if, margins, rankings) are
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
              href: "/calculators/home-affordability",
              label: "Home Affordability Calculator",
              note: `See what income a $1 million home takes; the guideline figure is ${usd0(us.incomeNeeded.value)}`,
            },
            {
              href: "/calculators/mortgage",
              label: "Mortgage Calculator",
              note: `Payment on $1 million after ${usd0(down)} down: ${usd0(us.pi)} a month in principal and interest`,
            },
            {
              href: "/calculators/down-payment",
              label: "Down Payment Calculator",
              note: `Cash needed at ${AFFORDABILITY_PINNED.downPaymentPct}% down on a $1 million price: ${usd0(down)}`,
            },
            {
              href: "/calculators/house-payment",
              label: "House Payment Calculator",
              note: `Add property tax at your state's rate; the national rate adds ${usd0(us.taxMonthly.value)} a month`,
            },
            {
              href: "/calculators/debt-to-income",
              label: "Debt-to-Income Calculator",
              note: "Check your income and debts against the lender limits for a large mortgage",
            },
            {
              href: "/calculators/savings-goal",
              label: "Savings Goal Calculator",
              note: `Plan a monthly deposit toward ${usd0(down)}, ${AFFORDABILITY_PINNED.downPaymentPct}% of a $1 million home`,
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
          <Link href="/reports/income-by-age-by-state" className={linkClass}>
            household income by age by state
          </Link>
          ,{" "}
          <Link href="/reports/six-figure-households-by-state" className={linkClass}>
            six-figure households by state
          </Link>
          ,{" "}
          <Link href="/reports/homeownership-rate-by-state" className={linkClass}>
            homeownership rate by state
          </Link>
          , and guides{" "}
          <Link href="/guides/how-much-house-can-i-afford" className={linkClass}>
            how much house can I afford
          </Link>
          ,{" "}
          <Link href="/guides/15-year-vs-30-year-mortgage" className={linkClass}>
            15-year vs 30-year mortgage
          </Link>
          , and{" "}
          <Link href="/guides/average-income-by-age" className={linkClass}>
            average income by age
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
