import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateStayTable } from "@/components/StateStayTable";
import {
  AFFORDABILITY_PINNED,
  CSV_HEADER,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  correlation,
  millions,
  pct1,
  stayOutcome,
  usd0,
  type StayResult,
} from "@/lib/reports/length-of-homeownership-by-state";
import { US_RESULT as MORTGAGE_FREE_US } from "@/lib/reports/mortgage-free-homeowners-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Length of Homeownership by State: How Long Owners Stay";
const h1 = reportH1(REPORT.slug);

if (title.length < 50 || title.length > 60) {
  throw new Error(`length-of-homeownership-by-state page title must be 50–60 chars, got ${title.length}`);
}

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = StayResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));

const us = US_RESULT;
const total = STATE_RESULTS.length;

const byStay = STATE_RESULTS;
const stayHigh = byStay[0];
const staySecond = byStay[1];
const stayThird = byStay[2];
const stayLow = byStay[total - 1];
const staySpread = stayHigh.ownYears.value / stayLow.ownYears.value;

const byOwn16 = sortedBy((r) => r.own16plus.share.pct);
const own16High = byOwn16[0];
const own16Low = byOwn16[total - 1];

const byRentRecent = sortedBy((r) => r.rentSince2023.share.pct);
const rentRecentHigh = byRentRecent[0];
const rentRecentLow = byRentRecent[total - 1];

const byOwnerOverRenter = sortedBy((r) => r.ownerOverRenter6plus.value);
const oorHigh = byOwnerOverRenter[0];
const oorLow = byOwnerOverRenter[total - 1];

const fastAbbrs = ["FL", "NV", "AZ", "CO", "UT", "ID"] as const;
const longAbbrs = ["HI", "NY", "PA", "WV"] as const;
const fastStates = fastAbbrs.map((abbr) => STATE_RESULTS.find((s) => s.abbr === abbr)!);
const longStates = longAbbrs.map((abbr) => STATE_RESULTS.find((s) => s.abbr === abbr)!);

const shortStayStates = STATE_RESULTS.filter((r) => r.ownYears.value <= 10);
const longStayStates = STATE_RESULTS.filter((r) => r.ownYears.value >= 14);

const corrYearsRent2023 = correlation(
  STATE_RESULTS.map((r) => r.ownYears.value),
  STATE_RESULTS.map((r) => r.rentSince2023.share.pct),
);
const corrYearsValue = correlation(
  STATE_RESULTS.map((r) => r.ownYears.value),
  STATE_RESULTS.map((r) => r.value),
);
const corrYearsOwnRate = correlation(
  STATE_RESULTS.map((r) => r.ownYears.value),
  STATE_RESULTS.map((r) => r.ownRate.pct),
);

const STAY_LENGTHS = [3, 5, 9, 12, 16, 20] as const;
const amortRows = STAY_LENGTHS.map((years) => {
  const o = stayOutcome(us.loan, us.pi, years);
  return {
    years,
    principal: o.principal,
    pctOfLoan: (o.principal / us.loan) * 100,
    interest: o.interest,
  };
});

const fiveYear = amortRows.find((r) => r.years === 5)!;
const twelveYear = amortRows.find((r) => r.years === 12)!;

const description = `The median owner has lived in their home ${us.ownYears.value} years (${stayLow.ownYears.value} to ${stayHigh.ownYears.value} by state); ${pct1(us.own16plus.share.pct)} moved in before 2010. ACS ${REPORT.acsYear} data, 50 states and DC, CSV.`;

if (description.length < 120 || description.length > 155) {
  throw new Error(
    `length-of-homeownership-by-state page description must be 120–155 chars, got ${description.length}`,
  );
}

if (
  stayHigh.abbr !== "HI" ||
  staySecond.abbr !== "NY" ||
  stayThird.abbr !== "PA" ||
  stayLow.abbr !== "NV" ||
  us.ownYears.value !== 12 ||
  us.ownYears.moe !== 1 ||
  stayLow.ownYears.value !== 9 ||
  stayHigh.ownYears.value !== 16 ||
  staySpread < 1.7 ||
  staySpread > 1.85 ||
  us.own16plus.share.pct < 41 ||
  us.own16plus.share.pct > 42 ||
  us.own26plus.share.pct < 23 ||
  us.own26plus.share.pct > 24 ||
  us.rentSince2023.share.pct < 46 ||
  us.rentSince2023.share.pct > 47 ||
  us.rent6plus.share.pct < 31 ||
  us.rent6plus.share.pct > 32 ||
  us.ownerOverRenter6plus.value < 2.2 ||
  us.ownerOverRenter6plus.value > 2.35 ||
  own16High.abbr !== "HI" ||
  own16Low.abbr !== "NV" ||
  rentRecentHigh.abbr !== "UT" ||
  rentRecentLow.abbr !== "NY" ||
  oorHigh.abbr !== "UT" ||
  oorLow.abbr !== "NY" ||
  shortStayStates.length !== 7 ||
  longStayStates.length !== 10 ||
  !fastStates.every((r) => r.ownYears.value <= 10) ||
  !longStates.every((r) => r.ownYears.value >= 15) ||
  corrYearsRent2023 > -0.72 ||
  corrYearsRent2023 < -0.78 ||
  Math.abs(corrYearsValue) > 0.15 ||
  Math.abs(corrYearsOwnRate) > 0.15 ||
  us.principalPaidPct.value < 17 ||
  us.principalPaidPct.value > 18 ||
  stayHigh.principalPaidPct.value <= stayLow.principalPaidPct.value
) {
  throw new Error(
    "The length-of-homeownership findings no longer match the data. Rewrite rankings, the turnover groups, the correlation findings, and the principal what-if text.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  ownYears: r.ownYears.value,
  ownYearsMoe: r.ownYears.moe,
  ownMedYear: r.ownMedYear,
  ownMedYearMoe: r.ownMedYearMoe,
  own16plus: r.own16plus.share.pct,
  own16plusMoe: r.own16plus.share.moe,
  ownSince2020: r.ownSince2020.share.pct,
  ownSince2020Moe: r.ownSince2020.share.moe,
  rentSince2023: r.rentSince2023.share.pct,
  rentSince2023Moe: r.rentSince2023.share.moe,
  rent6plus: r.rent6plus.share.pct,
  rent6plusMoe: r.rent6plus.share.moe,
  principalPaid: r.principalPaid.value,
  principalPaidMoe: r.principalPaid.moe,
  principalPaidPct: r.principalPaidPct.value,
  principalPaidPctMoe: r.principalPaidPct.moe,
}));

const extremeRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: `${short(stayHigh)} (longest median owner stay)`, r: stayHigh },
  { label: `${short(stayLow)} (shortest median owner stay)`, r: stayLow },
  { label: `${short(rentRecentHigh)} (most renters moved in 2023 or later)`, r: rentRecentHigh },
  { label: `${short(rentRecentLow)} (fewest renters moved in 2023 or later)`, r: rentRecentLow },
];

const findings: { lead: string; body: string }[] = [
  {
    lead: `The median U.S. owner householder has lived in the home about ${us.ownYears.value} years (margin ±${us.ownYears.moe} year), and by state the median runs from ${stayLow.ownYears.value} years in ${short(stayLow)} to ${stayHigh.ownYears.value} in ${short(stayHigh)}.`,
    body: `${short(stayHigh)}, ${short(staySecond)}, and ${short(stayThird)} sit at the top (${stayHigh.ownYears.value}, ${staySecond.ownYears.value}, and ${stayThird.ownYears.value} years). ${short(stayLow)} is alone at ${stayLow.ownYears.value} years; ${longList(shortStayStates.filter((r) => r.abbr !== "NV").map((r) => `${short(r)} (${r.ownYears.value})`))} share the next tier at 10 years. The median year moved in is published as a whole year, so places within one or two years often tie: ${STATE_RESULTS.filter((r) => r.ownYears.value === 12).length} places share the U.S. median of 12 years.`,
  },
  {
    lead: `Owner turnover is slower than renter turnover: ${pct1(us.own6plus.share.pct)} of owners moved in during 2019 or earlier, against ${pct1(us.rent6plus.share.pct)} of renters.`,
    body: `Nationally ${pct1(us.periods[0].ownShare.pct)} of owners moved in during 2023 or later, ${pct1(us.periods[1].ownShare.pct)} during 2020 to 2022, and ${pct1(us.periods[2].ownShare.pct)} during 2010 to 2019. ${pct1(us.own16plus.share.pct)} of owners (${millions(us.own16plus.n)} households) moved in during 2009 or earlier, about sixteen years or more so far; ${pct1(us.own26plus.share.pct)} moved in during 1999 or earlier. Those shares run from ${pct1(own16Low.own16plus.share.pct)} in ${short(own16Low)} to ${pct1(own16High.own16plus.share.pct)} in ${short(own16High)} for the sixteen-year threshold.`,
  },
  {
    lead: `Fast-turnover states cluster in the Mountain West and Sun Belt; long-stay states include the Northeast and Appalachia.`,
    body: `${longList(fastStates.map((r) => `${short(r)} (${r.ownYears.value} years, ${pct1(r.rentSince2023.share.pct)} of renters moved in 2023 or later)`))} all have a median owner stay of 10 years or less. ${longList(longStates.map((r) => `${short(r)} (${r.ownYears.value} years)`))} are all at 15 years or more. Across the ${total} places, longer owner stays correlate with a smaller share of renters who moved in recently (${corrYearsRent2023.toFixed(2)} with the share who moved in 2023 or later), not with median home value (${corrYearsValue.toFixed(2)}) or homeownership rate (${corrYearsOwnRate.toFixed(2)}).`,
  },
  {
    lead: `${pct1(us.rentSince2023.share.pct)} of renters moved in during 2023 or later, while only ${pct1(us.rent6plus.share.pct)} have been in the unit about six years or more (moved in 2019 or earlier).`,
    body: `The share of recent renter movers runs from ${pct1(rentRecentLow.rentSince2023.share.pct)} in ${short(rentRecentLow)} to ${pct1(rentRecentHigh.rentSince2023.share.pct)} in ${short(rentRecentHigh)}. Owners are ${us.ownerOverRenter6plus.value.toFixed(2)} times as likely as renters to have been in their home six years or more nationally; that ratio spans ${oorLow.ownerOverRenter6plus.value.toFixed(2)} in ${short(oorLow)} to ${oorHigh.ownerOverRenter6plus.value.toFixed(2)} in ${short(oorHigh)}.`,
  },
  {
    lead: `A stay as long as the typical owner's repays only part of the loan at today's rate: ${usd0(us.principalPaid.value)} (${pct1(us.principalPaidPct.value)} of the ${usd0(us.loan)} loan on the median home) over ${us.ownYears.value} years, with about ${usd0(us.interestPaid.value)} of interest in the same period.`,
    body: `At ${AFFORDABILITY_PINNED.downPaymentPct}% down and ${AFFORDABILITY_PINNED.rate.toFixed(2)}% on a ${AFFORDABILITY_PINNED.termYears}-year fixed loan, ${short(stayHigh)}'s ${stayHigh.ownYears.value}-year median stay repays ${usd0(stayHigh.principalPaid.value)} (${pct1(stayHigh.principalPaidPct.value)} of its loan) while ${short(stayLow)}'s ${stayLow.ownYears.value}-year stay repays ${usd0(stayLow.principalPaid.value)} (${pct1(stayLow.principalPaidPct.value)}). In the first five years on the U.S. median loan, only ${usd0(fiveYear.principal)} (${fiveYear.pctOfLoan.toFixed(1)}% of the loan) goes to principal because amortization is front-loaded.`,
  },
  {
    lead: `This report does not show mortgage rates, only when the householder moved in.`,
    body: `${pct1(us.ownSince2020.share.pct)} of owners moved in during 2020 or later and could still be on loans from the mid-2020s, but ${pct1(us.own16plus.share.pct)} moved in before 2010 and many of those households have no mortgage at all: ${pct1(MORTGAGE_FREE_US.noMortShare.pct)} of owner households nationally are mortgage-free in the mortgage-free homeowners report. You cannot infer who is "locked in" at a low rate from tenure alone.`,
  },
];

const faqs = [
  {
    question: "How long do people stay in their homes?",
    answer: `In the ${REPORT.acsYear} ACS the median owner householder has been in the home ${us.ownYears.value} years nationally (median year moved in ${us.ownMedYear}, margin ±${us.ownYears.moe} year on the year). That is the current stay, not a completed one: someone who moved in in ${us.ownMedYear} and is still there counts as ${us.ownYears.value} years so far. By state the median runs from ${stayLow.ownYears.value} years in ${short(stayLow)} to ${stayHigh.ownYears.value} in ${short(stayHigh)}.`,
  },
  {
    question: "Which state has the longest median stay for owners?",
    answer: `${short(stayHigh)} ranks first at ${stayHigh.ownYears.value} years (median year moved in ${stayHigh.ownMedYear}). ${short(staySecond)} and ${short(stayThird)} follow at ${staySecond.ownYears.value} years. ${pct1(stayHigh.own16plus.share.pct)} of owners there moved in during 2009 or earlier. Rankings and margins are in the CSV.`,
  },
  {
    question: "Which state has the shortest median stay for owners?",
    answer: `${short(stayLow)} has the shortest median owner stay at ${stayLow.ownYears.value} years (median year ${stayLow.ownMedYear}); ${longList(shortStayStates.filter((r) => r.abbr !== "NV").map((r) => short(r)))} are next at 10 years. A shorter median usually pairs with more recent movers among renters (${pct1(stayLow.rentSince2023.share.pct)} in ${short(stayLow)} moved in 2023 or later).`,
  },
  {
    question: "How often do renters move?",
    answer: `${pct1(us.rentSince2023.share.pct)} of renter householders moved in during 2023 or later nationally, ${pct1(us.periods[1].rentShare.pct)} during 2020 to 2022, and only ${pct1(us.rent6plus.share.pct)} moved in during 2019 or earlier. The ACS does not publish a reliable median year for renters in many places, so this report uses period shares. ${short(rentRecentHigh)} has the highest recent-renter share at ${pct1(rentRecentHigh.rentSince2023.share.pct)}; ${short(rentRecentLow)} the lowest at ${pct1(rentRecentLow.rentSince2023.share.pct)}.`,
  },
  {
    question: "How much of a mortgage is repaid in a typical stay?",
    answer: `On the U.S. median home (${usd0(us.value)}), a ${usd0(us.loan)} loan at ${AFFORDABILITY_PINNED.downPaymentPct}% down and ${AFFORDABILITY_PINNED.rate.toFixed(2)}% fixed for ${AFFORDABILITY_PINNED.termYears} years (${usd0(us.pi)} a month principal and interest), a ${us.ownYears.value}-year stay repays ${usd0(us.principalPaid.value)}, or ${pct1(us.principalPaidPct.value)} of the loan, with about ${usd0(us.interestPaid.value)} of interest in the same window. After 5 years only ${usd0(fiveYear.principal)} (${fiveYear.pctOfLoan.toFixed(1)}%) is principal; after 20 years, ${usd0(amortRows.find((r) => r.years === 20)!.principal)} (${amortRows.find((r) => r.years === 20)!.pctOfLoan.toFixed(1)}%).`,
  },
  {
    question: "Does a long stay mean owners are locked in at low mortgage rates?",
    answer: `Not from this data alone. The survey records when the householder moved in, not the loan rate or whether there is a mortgage. ${pct1(us.ownSince2020.share.pct)} of owners moved in during 2020 or later; ${pct1(us.own16plus.share.pct)} moved in before 2010. The mortgage-free homeowners report puts ${pct1(MORTGAGE_FREE_US.noMortShare.pct)} of owner households nationwide with no mortgage. Long tenure mixes paid-off homes, old loans, refinances, and cash purchases.`,
  },
  {
    question: "Can I reuse the data from this report?",
    answer: `Yes. The figures calculated by ${site.name} are licensed under CC BY 4.0: use them anywhere, including commercially, with a link to this page. Download the CSV at ${REPORT.csvPath} (${CSV_HEADER.length} columns, ${total + 1} rows). The underlying Census Bureau data are public domain.`,
  },
];

const longDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${site.url}${REPORT.path}` },
  openGraph: {
    title: `${title} | ${site.name}`,
    description,
    type: "article",
    publishedTime: REPORT.datePublished,
    modifiedTime: REPORT.dateModified,
    url: `${site.url}${REPORT.path}`,
  },
};

const citation = reportCitation(REPORT.slug);

function DatasetJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${h1} (${REPORT.acsYear} ACS data)`,
    description: `Median years owner householders have lived in the home, median year moved in, owner and renter occupied units by year moved in (six periods), shares of owners in the home sixteen years or more and renters who moved in recently, owner-to-renter ratio of staying six years or more, and principal repaid in a median-length stay on the median home at pinned mortgage terms, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "length of homeownership by state",
      "how long do homeowners stay",
      "median years in home",
      "year householder moved into unit",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsMoved.href,
      REPORT_SOURCES.acsMedianYear.href,
      REPORT_SOURCES.acsTenure.href,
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

export default function LengthOfHomeownershipByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Length of Homeownership by State", href: REPORT.path },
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
        <span className="text-ink-700">Length of Homeownership by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B25038, B25039, B25003, B25077`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, the median U.S. owner householder has lived in the home about `}
          <strong>{`${us.ownYears.value} years`}</strong>
          {` (±${us.ownYears.moe} year on the median year moved in). `}
          <strong>{pct1(us.own16plus.share.pct)}</strong>
          {` of owners moved in during 2009 or earlier; `}
          <strong>{pct1(us.rentSince2023.share.pct)}</strong>
          {` of renters moved in during 2023 or later, against `}
          <strong>{pct1(us.rent6plus.share.pct)}</strong>
          {` of renters in the home about six years or more. Median owner stay runs from `}
          <strong>{`${stayLow.ownYears.value} years`}</strong>
          {` in ${short(stayLow)} to `}
          <strong>{`${stayHigh.ownYears.value} years`}</strong>
          {` in ${short(stayHigh)}.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Median owner stay",
            value: `${us.ownYears.value} years`,
            note: `Longest: ${short(stayHigh)} ${stayHigh.ownYears.value} yr. Shortest: ${short(stayLow)} ${stayLow.ownYears.value} yr`,
          },
          {
            label: "Owners in home 16+ years",
            value: pct1(us.own16plus.share.pct),
            note: `Highest: ${short(own16High)} ${pct1(own16High.own16plus.share.pct)}. Lowest: ${short(own16Low)} ${pct1(own16Low.own16plus.share.pct)}`,
          },
          {
            label: "Renters moved in 2023 or later",
            value: pct1(us.rentSince2023.share.pct),
            note: `Highest: ${short(rentRecentHigh)} ${pct1(rentRecentHigh.rentSince2023.share.pct)}. Lowest: ${short(rentRecentLow)} ${pct1(rentRecentLow.rentSince2023.share.pct)}`,
          },
          {
            label: "Principal repaid in median stay (what-if)",
            value: usd0(us.principalPaid.value),
            note: `${pct1(us.principalPaidPct.value)} of the ${usd0(us.loan)} loan at ${AFFORDABILITY_PINNED.rate}% · Interest ~${usd0(us.interestPaid.value)}`,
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

        <h2>Owners and renters by when they moved in</h2>
        <p>
          {`Table B25038 splits ${millions(us.hh)} occupied housing units into six periods by the year the householder moved in. The figures below are shares of owner-occupied and renter-occupied units nationally; renters turn over far faster in the most recent periods.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Period moved in
              </th>
              <th scope="col" className={thClass}>
                Owners
              </th>
              <th scope="col" className={thClass}>
                Renters
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {us.periods.map((p) => (
              <tr key={p.key}>
                <td className="px-3 py-2 text-ink-800">{p.label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {p.ownShare.pct.toFixed(1)}%
                  <span className="text-xs text-ink-400"> ±{p.ownShare.moe.toFixed(1)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {p.rentShare.pct.toFixed(1)}%
                  <span className="text-xs text-ink-400"> ±{p.rentShare.moe.toFixed(1)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>What a stay of N years repays at today's rate</h2>
        <p>
          {`On the U.S. median home (${usd0(us.value)}), a ${usd0(us.loan)} loan at ${AFFORDABILITY_PINNED.downPaymentPct}% down and a ${AFFORDABILITY_PINNED.termYears}-year fixed rate of ${AFFORDABILITY_PINNED.rate.toFixed(2)}% (Freddie Mac average for the week of ${AFFORDABILITY_PINNED.rateDate}) means ${usd0(us.pi)} a month in principal and interest. Early years mostly pay interest: through year 5 only ${fiveYear.pctOfLoan.toFixed(1)}% of the loan balance is retired. The `}
          <Link href="/calculators/amortization" className={linkClass}>
            amortization calculator
          </Link>
          {" "}
          shows the schedule for your loan size, and the{" "}
          <Link href="/calculators/mortgage" className={linkClass}>
            mortgage calculator
          </Link>
          {" "}
          sets the payment.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Years in home
              </th>
              <th scope="col" className={thClass}>
                Principal repaid
              </th>
              <th scope="col" className={thClass}>
                Share of loan
              </th>
              <th scope="col" className={thClass}>
                Interest paid (same window)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {amortRows.map((row) => (
              <tr key={row.years} className={row.years === us.ownYears.value ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{row.years}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(row.principal)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.pctOfLoan.toFixed(1)}%</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(row.interest)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`Arithmetic on the pinned ${AFFORDABILITY_PINNED.rate.toFixed(2)}% loan for ${usd0(us.value)} with ${AFFORDABILITY_PINNED.downPaymentPct}% down; the bold row is the national median owner stay (${twelveYear.years} years).`}
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked by owner stay</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the longest median stay of owner householders.
          The bar shows years in the home; other columns add move-in shares for owners and renters and the
          principal repaid in a median-length stay at pinned mortgage terms.
        </p>
        <div className="mt-4">
          <StateStayTable rows={tableRows} usYears={us.ownYears.value} />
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
          National benchmarks next to the longest and shortest median owner stays and the places where
          renters moved in most and least recently.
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
                Median owner stay
              </th>
              <th scope="col" className={thClass}>
                Year moved in
              </th>
              <th scope="col" className={thClass}>
                Owners 16+ years
              </th>
              <th scope="col" className={thClass}>
                Owners moved in 2020+
              </th>
              <th scope="col" className={thClass}>
                Renters moved in 2023+
              </th>
              <th scope="col" className={thClass}>
                Principal repaid (median stay)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremeRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.ownYears.value} yr ±{r.ownYears.moe}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{r.ownMedYear}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.own16plus.share.pct.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.ownSince2020.share.pct.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.rentSince2023.share.pct.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(r.principalPaid.value)} ({r.principalPaidPct.value.toFixed(1)}%)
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
            <strong>Planning to move within five years.</strong>
            {" "}
            {`On the U.S. median home, five years at ${AFFORDABILITY_PINNED.rate.toFixed(2)}% repays only ${usd0(fiveYear.principal)} (${fiveYear.pctOfLoan.toFixed(1)}% of the loan) against ${usd0(fiveYear.interest)} of interest. The `}
            <Link href="/calculators/rent-vs-buy" className={linkClass}>
              rent vs. buy calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/rent-vs-buy-decision" className={linkClass}>
              rent vs. buy decision guide
            </Link>
            {" "}
            compare upfront costs with how long you expect to stay; the{" "}
            <Link href="/calculators/break-even" className={linkClass}>
              break-even calculator
            </Link>
            {" "}
            puts a year count on when buying beats renting.
          </li>
          <li>
            <strong>Expecting a stay near the national median (~12 years).</strong>
            {" "}
            {`${pct1(twelveYear.pctOfLoan)} of the loan is principal over ${twelveYear.years} years (${usd0(twelveYear.principal)} on the U.S. median), with ${usd0(twelveYear.interest)} of interest in the same window. The `}
            <Link href="/calculators/home-affordability" className={linkClass}>
              home affordability calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/how-much-house-can-i-afford" className={linkClass}>
              how much house can I afford guide
            </Link>
            {" "}
            check payments against income; the{" "}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability by state report
            </Link>
            {" "}
            uses the same {AFFORDABILITY_PINNED.rate.toFixed(2)}% pinned rate on each median home.
          </li>
          <li>
            <strong>Deciding whether to refinance.</strong>
            {" "}
            {`A refinance pays off only if you stay past its break-even month. ${pct1(us.ownSince2020.share.pct)} of owners moved in during 2020 or later, so many are still in the early years of a loan, when most of each payment is interest (only ${fiveYear.pctOfLoan.toFixed(1)}% of principal is repaid by year five at ${AFFORDABILITY_PINNED.rate.toFixed(2)}%). The `}
            <Link href="/calculators/refinance-calculator" className={linkClass}>
              refinance calculator
            </Link>
            {" "}
            compares payment savings with closing costs and a break-even horizon.
          </li>
          <li>
            <strong>Reading turnover next to ownership rates.</strong>
            {" "}
            {`Fast-growing renter markets like ${short(rentRecentHigh)} (${pct1(rentRecentHigh.rentSince2023.share.pct)} moved in 2023 or later) can coexist with middling owner tenure (${rentRecentHigh.ownYears.value} years). The `}
            <Link href="/reports/homeownership-rate-by-state" className={linkClass}>
              homeownership rate by state report
            </Link>
            {" "}
            and the{" "}
            <Link href="/reports/rent-vs-buy-by-state" className={linkClass}>
              rent vs. buy by state report
            </Link>
            {" "}
            add tenure and cost context. The{" "}
            <Link href="/reports/rent-by-bedroom-by-state" className={linkClass}>
              rent by bedroom report
            </Link>
            {" "}
            prices typical renter units.
          </li>
          <li>
            <strong>Paying down faster if you will stay.</strong>
            {" "}
            {`${short(stayHigh)} owners who match the ${stayHigh.ownYears.value}-year median would repay ${pct1(stayHigh.principalPaidPct.value)} of the loan at pinned terms versus ${pct1(stayLow.principalPaidPct.value)} in ${short(stayLow)}. The `}
            <Link href="/guides/pay-off-mortgage-early-vs-invest" className={linkClass}>
              pay off mortgage early vs. invest guide
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/amortization-schedule-explained" className={linkClass}>
              amortization schedule guide
            </Link>
            {" "}
            spell out how extra principal shifts the curve; the{" "}
            <Link href="/calculators/down-payment" className={linkClass}>
              down payment calculator
            </Link>
            {" "}
            shows how a larger down payment changes the loan you amortize.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Move-in periods</strong>
            {" "}
            come from ACS table B25038: occupied units, owner-occupied units, and renter-occupied units, each
            split into six periods (2023 or later through 1989 or earlier) by the year the householder moved
            in (B25038_003 to _015).
          </li>
          <li>
            <strong>Median year moved in for owners</strong>
            {" "}
            is B25039_002. Years in the home are {REPORT.acsYear} minus that year; the published margin on
            the year is treated as a margin of about that many years on the stay length.
          </li>
          <li>
            <strong>Owner medians only.</strong>
            {" "}
            B25039_003 for renters is not used: in 22 places more than half of renters moved in 2023 or
            later, so the median falls in the top period and carries no margin of error, and in the U.S. and
            12 more places the published year (2023) is later than the 2020-to-2022 period that holds the
            middle of the renter distribution. Renters are described with the B25038 period shares.
          </li>
          <li>
            <strong>Threshold shares</strong>
            {" "}
            sum published period counts (for example owners who moved in 2009 or earlier sum 2000 to 2009,
            1990 to 1999, and 1989 or earlier). Margins on sums use the square root of the sum of squared 90%
            margins; share and ratio margins follow the ACS General Handbook.
          </li>
          <li>
            <strong>Median home and loan</strong>
            {" "}
            {`come from B25077 and the mortgage affordability report (${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, ${AFFORDABILITY_PINNED.termYears}-year fixed). Principal repaid in a stay applies standard amortization to that loan for the state's median years in the home.`}
          </li>
          <li>
            <strong>Rankings</strong>
            {" "}
            sort states by median owner stay, breaking ties by the share of owners who moved in 2009 or
            earlier. Whole-year medians mean many states share a rank tier.
          </li>
          <li>
            <strong>Checks</strong>
            {" "}
            in the data module require owner and renter periods to add up, state rows to sum to the U.S. row,
            and occupied counts to match the homeownership rate report (B25003).
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>Current stay, not completed stay.</strong>
            {" "}
            A household still in the home adds years every survey year; someone who will move next month looks
            the same as someone who will stay thirty years until they leave.
          </li>
          <li>
            <strong>Householder move-in date, not deed date.</strong>
            {" "}
            The question is when this person moved into this unit, not when the property last sold or when a
            prior owner lived there.
          </li>
          <li>
            <strong>No renter median years.</strong>
            {" "}
            Recent mover-heavy renter markets do not support a single median year; use renter period shares
            instead.
          </li>
          <li>
            <strong>Principal what-if limits.</strong>
            {" "}
            The repaid-principal column ignores refinancing, extra payments, piggyback loans, and the actual
            rates owners paid; it uses one pinned rate for every state.
          </li>
          <li>
            <strong>Occupied units only.</strong>
            {" "}
            B25038 covers occupied housing units; vacant homes and non-householder situations are out of
            scope.
          </li>
          <li>
            <strong>No mortgage-rate cohorts.</strong>
            {" "}
            Move-in year does not identify loan terms. For mortgage status see the{" "}
            <Link href="/reports/mortgage-free-homeowners-by-state" className={linkClass}>
              mortgage-free homeowners report
            </Link>
            .
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsMoved,
          REPORT_SOURCES.acsMedianYear,
          REPORT_SOURCES.acsTenure,
          REPORT_SOURCES.acsHome,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.pmms,
        ]}
        checked="December 2026"
        note={`The estimates and margins for tables B25038 and B25039 were read from the Census Bureau's ACS ${REPORT.acsYear} 1-year Summary File on December 12, 2026. Median home value and the monthly payment match the mortgage affordability report; occupied-unit counts tie to the homeownership rate report for all ${total + 1} places.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (shares, ratios, rankings, principal what-if, margins) are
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
              href: "/calculators/rent-vs-buy",
              label: "Rent vs. Buy Calculator",
              note: `Compare costs when you might stay ${fiveYear.years} years vs the ${us.ownYears.value}-year owner median`,
            },
            {
              href: "/calculators/amortization",
              label: "Amortization Calculator",
              note: `See why only ${fiveYear.pctOfLoan.toFixed(1)}% of principal is paid in the first ${fiveYear.years} years at ${AFFORDABILITY_PINNED.rate}%`,
            },
            {
              href: "/calculators/mortgage",
              label: "Mortgage Calculator",
              note: `Payment on ${usd0(us.value)} with ${AFFORDABILITY_PINNED.downPaymentPct}% down: about ${usd0(us.pi)}/mo P&I`,
            },
            {
              href: "/calculators/home-affordability",
              label: "Home Affordability Calculator",
              note: `Income needed for the median home at the ${AFFORDABILITY_PINNED.guidelinePct}% guideline`,
            },
            {
              href: "/calculators/refinance-calculator",
              label: "Refinance Calculator",
              note: "Break-even months when you replace your current loan",
            },
            {
              href: "/calculators/break-even",
              label: "Break-Even Calculator",
              note: "Years until buying beats renting for your rent and purchase price",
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
          <Link href="/reports/homeownership-rate-by-state" className={linkClass}>
            homeownership rate by state
          </Link>
          ,{" "}
          <Link href="/reports/rent-vs-buy-by-state" className={linkClass}>
            rent vs. buy by state
          </Link>
          ,{" "}
          <Link href="/reports/mortgage-free-homeowners-by-state" className={linkClass}>
            mortgage-free homeowners by state
          </Link>
          ,{" "}
          <Link href="/reports/million-dollar-homes-by-state" className={linkClass}>
            million-dollar homes by state
          </Link>
          , and guides{" "}
          <Link href="/guides/15-year-vs-30-year-mortgage" className={linkClass}>
            15-year vs. 30-year mortgage
          </Link>
          ,{" "}
          <Link href="/guides/rent-vs-buy-decision" className={linkClass}>
            rent vs. buy decision
          </Link>
          , and{" "}
          <Link href="/guides/amortization-schedule-explained" className={linkClass}>
            amortization schedule explained
          </Link>
          .
        </p>
      </section>
    </div>
  );
}