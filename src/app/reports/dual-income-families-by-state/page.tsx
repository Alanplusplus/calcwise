import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateDualIncomeTable } from "@/components/StateDualIncomeTable";
import {
  AFFORDABILITY_PINNED,
  CSV_HEADER,
  EARN,
  EARNER_GROUPS,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  correlation,
  millions,
  pct1,
  usd0,
  type EarnerResult,
} from "@/lib/reports/dual-income-families-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Dual-Income Families by State: What Two Earners Make";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = EarnerResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));
const twoMed = (r: Result | Omit<Result, "rank">) => r.groups[EARN.two].median.value;
const oneMed = (r: Result | Omit<Result, "rank">) => r.groups[EARN.one].median.value;
const threeMed = (r: Result | Omit<Result, "rank">) => r.groups[EARN.three].median.value;
const noneMed = (r: Result | Omit<Result, "rank">) => r.groups[EARN.none].median.value;

const fmtTwo = (r: Result | Omit<Result, "rank">) =>
  r.groups[EARN.two].topCoded ? "$250,000 or more" : usd0(twoMed(r));

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;

const byTwo = STATE_RESULTS;
const twoHigh = byTwo[0];
const twoSecond = byTwo[1];
const twoLow = byTwo[total - 1];
const twoSpread = twoMed(twoSecond) / twoMed(twoLow);

const byOne = sortedBy((r) => oneMed(r));
const oneHigh = byOne[0];
const oneLow = byOne[total - 1];

const byTwoPlus = sortedBy((r) => r.twoPlus.share.pct);
const twoPlusHigh = byTwoPlus[0];
const twoPlusLow = byTwoPlus[total - 1];

const byNoneShare = sortedBy((r) => r.groups[EARN.none].share.pct);
const noneShareHigh = byNoneShare[0];

const byGain = sortedBy((r) => r.gain.value);
const gainLarge = byGain[0];
const gainSmall = byGain[total - 1];
const gainNonTop = sortedBy((r) => (r.twoTopCoded ? -1 : r.gain.value));
const gainLargeNonTop = gainNonTop[0];

const oneCovers = STATE_RESULTS.filter((r) => r.oneShare.pct <= AFFORDABILITY_PINNED.guidelinePct);
const twoCovers = STATE_RESULTS.filter((r) => r.twoShare.pct <= AFFORDABILITY_PINNED.guidelinePct);
const twoNotCovers = STATE_RESULTS.filter((r) => r.twoShare.pct > AFFORDABILITY_PINNED.guidelinePct);

const byOneShare = sortedBy((r) => r.oneShare.pct);
const oneShareHigh = byOneShare[0];
const oneShareLow = byOneShare[total - 1];

const byRatio = sortedBy((r) => r.twoOverOne.value);
const ratioLow = byRatio[total - 1];

const corrTwoTwoPlus = correlation(
  STATE_RESULTS.map((r) => twoMed(r)),
  STATE_RESULTS.map((r) => r.twoPlus.share.pct),
);

const usGroupRows = EARNER_GROUPS.map((g, i) => {
  const stat = us.groups[i];
  return {
    label: g.label,
    share: stat.share.pct,
    shareMoe: stat.share.moe,
    median: stat.median.value,
    medianMoe: stat.median.moe,
    topCoded: stat.topCoded,
    ratioToOne: stat.median.value / oneMed(us),
  };
});

if (
  title.length < 50 ||
  title.length > 60 ||
  twoHigh.abbr !== "DC" ||
  !twoHigh.twoTopCoded ||
  twoSecond.abbr !== "MA" ||
  twoLow.abbr !== "MS" ||
  oneHigh.abbr !== "DC" ||
  oneLow.abbr !== "MS" ||
  twoPlusHigh.abbr !== "UT" ||
  twoPlusLow.abbr !== "WV" ||
  noneShareHigh.abbr !== "WV" ||
  gainLarge.abbr !== "DC" ||
  gainSmall.abbr !== "WY" ||
  gainLargeNonTop.abbr !== "MA" ||
  oneCovers.length !== 7 ||
  twoCovers.length !== 47 ||
  twoNotCovers
    .map((r) => r.abbr)
    .sort()
    .join(",") !== "CA,HI,UT,WA" ||
  oneShareHigh.abbr !== "CA" ||
  oneShareLow.abbr !== "WV" ||
  ratioLow.abbr !== "WY" ||
  noneMed(us) < 58_800 ||
  noneMed(us) > 59_200 ||
  threeMed(us) < 163_500 ||
  threeMed(us) > 165_200 ||
  us.twoOverOne.value < 1.8 ||
  us.twoOverOne.value > 1.83 ||
  us.twoPlus.share.pct < 53.5 ||
  us.twoPlus.share.pct > 54.3 ||
  us.oneShare.pct < 37.5 ||
  us.oneShare.pct > 38.5 ||
  us.twoShare.pct < 20.5 ||
  us.twoShare.pct > 21.5 ||
  twoPlusHigh.twoPlus.share.pct < 60 ||
  twoPlusHigh.twoPlus.share.pct > 61.5 ||
  twoPlusLow.twoPlus.share.pct < 41.5 ||
  twoPlusLow.twoPlus.share.pct > 43 ||
  noneShareHigh.groups[EARN.none].share.pct < 22.5 ||
  noneShareHigh.groups[EARN.none].share.pct > 23.5 ||
  corrTwoTwoPlus < 0.46 ||
  corrTwoTwoPlus > 0.52 ||
  twoSpread < 1.7 ||
  twoSpread > 1.8
) {
  throw new Error(
    "The dual-income-families findings no longer match the data. Rewrite rankings, the affordability counts, the share findings, and the correlation finding.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  two: twoMed(r),
  twoMoe: r.groups[EARN.two].median.moe,
  twoTopCoded: r.twoTopCoded,
  one: oneMed(r),
  oneMoe: r.groups[EARN.one].median.moe,
  gain: r.gain.value,
  gainMoe: r.gain.moe,
  twoOverOne: r.twoOverOne.value,
  twoOverOneMoe: r.twoOverOne.moe,
  twoPlusShare: r.twoPlus.share.pct,
  twoPlusShareMoe: r.twoPlus.share.moe,
  oneShare: r.oneShare.pct,
  oneShareMoe: r.oneShare.moe,
  twoShare: r.twoShare.pct,
  twoShareMoe: r.twoShare.moe,
}));

const extremeRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: "DC (highest two-earner median; top-coded)", r: twoHigh },
  { label: `${short(twoSecond)} (highest non-top-coded two-earner median)`, r: twoSecond },
  { label: `${short(twoLow)} (lowest two-earner median)`, r: twoLow },
  { label: `${short(twoPlusHigh)} (most families with 2+ earners)`, r: twoPlusHigh },
  { label: `${short(twoPlusLow)} (fewest families with 2+ earners)`, r: twoPlusLow },
  { label: `${short(gainSmall)} (smallest gap between group medians)`, r: gainSmall },
  { label: `${short(gainLargeNonTop)} (largest gap, excl. top-coded DC)`, r: gainLargeNonTop },
  { label: `${short(oneShareHigh)} (highest payment share vs one-earner income)`, r: oneShareHigh },
  { label: `${short(oneShareLow)} (lowest payment share vs one-earner income)`, r: oneShareLow },
];

const findings: { lead: string; body: string }[] = [
  {
    lead: `Nationally, median family income is ${usd0(noneMed(us))} when no one in the family had earnings in the past year, ${usd0(oneMed(us))} with one earner, ${usd0(twoMed(us))} with two earners, and ${usd0(threeMed(us))} with three or more earners.`,
    body: `Two-earner families sit at ${us.twoOverOne.value.toFixed(2)} times the one-earner median, a gap of ${usd0(us.gain.value)} a year before taxes. Those four groups are different families, not the same family before and after a second job, so the ${usd0(us.gain.value)} is what separates the groups in the data, not what a second paycheck would add to your household. Family income counts wages, self-employment, Social Security, retirement, and other cash income of every related person in the home.`,
  },
  {
    lead: `The two-earner median runs from ${usd0(twoMed(twoLow))} in ${short(twoLow)} to ${fmtTwo(twoHigh)} in ${short(twoHigh)} (next: ${short(twoSecond)} at ${usd0(twoMed(twoSecond))}).`,
    body: `The gap between the one-earner and two-earner medians is smallest in ${longList([`${short(gainSmall)} (${usd0(gainSmall.gain.value)})`, `${short(byGain[total - 2])} (${usd0(byGain[total - 2].gain.value)})`, `${short(byGain[total - 3])} (${usd0(byGain[total - 3].gain.value)})`])} and largest at least ${usd0(gainLarge.gain.value)} in ${short(gainLarge)} (top-coded). Among places with published two-earner medians, the largest gap is ${usd0(gainLargeNonTop.gain.value)} in ${short(gainLargeNonTop)}, then ${usd0(gainNonTop[1].gain.value)} in ${short(gainNonTop[1])} and ${usd0(gainNonTop[2].gain.value)} in ${short(gainNonTop[2])}. The ratio of two-earner to one-earner medians is lowest in ${short(ratioLow)} (${ratioLow.twoOverOne.value.toFixed(2)}) and at least ${gainLarge.twoOverOne.value.toFixed(2)} in ${short(gainLarge)}.`,
  },
  {
    lead: `At pinned mortgage terms, the payment on the median home fits the ${AFFORDABILITY_PINNED.guidelinePct}% income guideline for ${oneCovers.length} of ${total} places on a one-earner family median and for ${twoCovers.length} of ${total} on a two-earner median.`,
    body: `Nationally the ${usd0(us.payment)} monthly payment (principal, interest, and property tax) is ${pct1(us.oneShare.pct)} of a one-earner family's median income and ${pct1(us.twoShare.pct)} of a two-earner family's. Only ${longList(oneCovers.map((r) => short(r)))} keep the one-earner share at or below ${AFFORDABILITY_PINNED.guidelinePct}%. With two earners, ${longList(twoNotCovers.map((r) => `${short(r)} (${pct1(r.twoShare.pct)})`))} still exceed the guideline; the rest are at or below it. The share against one-earner income is highest in ${short(oneShareHigh)} (${pct1(oneShareHigh.oneShare.pct)}) and lowest in ${short(oneShareLow)} (${pct1(oneShareLow.oneShare.pct)}).`,
  },
  {
    lead: `${pct1(us.twoPlus.share.pct)} of U.S. families have two or more earners; ${pct1(twoPlusHigh.twoPlus.share.pct)} do in ${short(twoPlusHigh)} and ${pct1(twoPlusLow.twoPlus.share.pct)} in ${short(twoPlusLow)}.`,
    body: `${pct1(us.groups[EARN.one].share.pct)} of families have exactly one earner and ${pct1(us.groups[EARN.none].share.pct)} have no earners (often retirees living on Social Security or disability). ${short(noneShareHigh)} has the highest share with no earners, ${pct1(noneShareHigh.groups[EARN.none].share.pct)}, and also the lowest share with two or more earners. An earner is a family member with any earnings in the past 12 months, not necessarily full-time work.`,
  },
  {
    lead: `Families with three or more earners are ${pct1(us.groups[EARN.three].share.pct)} of all families and have a median income of ${usd0(threeMed(us))}.`,
    body: `That group often includes adult children or other relatives at home who work, not only married couples with two careers. Their median is ${(threeMed(us) / oneMed(us)).toFixed(2)} times the one-earner median nationally. In ${short(twoHigh)} the two-earner median is top-coded at $250,000 or more while the three-or-more median is ${usd0(threeMed(twoHigh))}, which looks like a drop but is an artifact of top-coding, not a real pattern.`,
  },
  {
    lead: `Places with higher two-earner medians tend to have more dual-earner families, but only modestly.`,
    body: `Across the ${total} states and DC the correlation between the two-earner family median and the share of families with two or more earners is ${corrTwoTwoPlus.toFixed(2)}. High medians reflect both wages and how common second earners are; the scatter is wide enough that a high median does not guarantee a high dual-earner share.`,
  },
  {
    lead: `Every column in the sortable table is also in the CSV, with margins of error.`,
    body: `Earner counts come from table B19122 and medians from B19121. The payment columns reuse the median home value, property tax, and mortgage terms from the mortgage affordability report. Family counts are fewer than household counts in the homeownership rate report, row for row.`,
  },
];

const faqs = [
  {
    question: "What is the median income of a two-income family?",
    answer: `In the ${REPORT.acsYear} ACS the median family income when exactly two family members had earnings in the past 12 months is ${usd0(twoMed(us))} nationally (margin ±${usd0(us.groups[EARN.two].median.moe)}). It is ${fmtTwo(twoHigh)} in ${short(twoHigh)} (Census top-coded) and ${usd0(twoMed(twoSecond))} in ${short(twoSecond)}, the highest place with a published median. ${short(twoLow)} is lowest at ${usd0(twoMed(twoLow))}. These are medians of different two-earner families, before taxes, and family income includes non-wage sources.`,
  },
  {
    question: "How much more do two-earner families make than one-earner families?",
    answer: `Nationally the two-earner median (${usd0(twoMed(us))}) is ${usd0(us.gain.value)} above the one-earner median (${usd0(oneMed(us))}), or ${us.twoOverOne.value.toFixed(2)} times as much. That compares two groups of families, not the same family with one versus two jobs. The gap is at least ${usd0(gainLarge.gain.value)} in ${short(gainLarge)} and ${usd0(gainSmall.gain.value)} in ${short(gainSmall)} at the small end.`,
  },
  {
    question: "What share of families have two earners?",
    answer: `${pct1(us.groups[EARN.two].share.pct)} of U.S. families have exactly two earners and ${pct1(us.twoPlus.share.pct)} have two or more (${pct1(us.groups[EARN.three].share.pct)} have three or more). Utah is highest for two or more earners at ${pct1(twoPlusHigh.twoPlus.share.pct)}; West Virginia is lowest at ${pct1(twoPlusLow.twoPlus.share.pct)}.`,
  },
  {
    question: "Which state has the highest dual-income family median?",
    answer: `DC ranks first at ${fmtTwo(twoHigh)} because the Census Bureau top-codes that median at $250,000 or more with no published margin of error. Massachusetts is next at ${usd0(twoMed(twoSecond))}, then Maryland, New Jersey, and Connecticut. Rankings use the median income of families with exactly two earners, not household income.`,
  },
  {
    question: "Can a one-earner family afford the median home in my state?",
    answer: `This report measures affordability as whether the monthly payment on the state's median home (at ${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}% on a ${AFFORDABILITY_PINNED.termYears}-year fixed mortgage, plus median property tax) is at most ${AFFORDABILITY_PINNED.guidelinePct}% of the one-earner family median income. That test passes in only ${oneCovers.length} of ${total} places: ${longList(oneCovers.map((r) => short(r)))}. With the two-earner median it passes in ${twoCovers.length} places; ${longList(twoNotCovers.map((r) => short(r)))} still fail. Use the home affordability calculator with your own income and payment.`,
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

const description = `Median family income by number of earners in 50 states and DC: two earners ${usd0(twoMed(us))}, one earner ${usd0(oneMed(us))}. ${pct1(us.twoPlus.share.pct)} of families have 2+ earners. ACS ${REPORT.acsYear} CSV.`;

if (description.length < 120 || description.length > 155) {
  throw new Error(`dual-income-families-by-state description length ${description.length} is out of range`);
}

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
    description: `Families by number of earners, median family income for families with no earners, one earner, two earners, and three or more earners, the gap and ratio between one-earner and two-earner medians, and the payment on the median home as a share of one-earner and two-earner family income, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "dual income families by state",
      "two earner family median income",
      "second income household",
      "median family income by earners",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsEarners.href,
      REPORT_SOURCES.acsMedian.href,
      REPORT_SOURCES.acsHome.href,
      REPORT_SOURCES.acsTax.href,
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

export default function DualIncomeFamiliesByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Dual-Income Families by State", href: REPORT.path },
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
        <span className="text-ink-700">Dual-Income Families by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B19122, B19121, B25077, B25103, B19013`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} ACS, the median U.S. family with one earner has `}
          <strong>{usd0(oneMed(us))}</strong>
          {` of income a year and with two earners `}
          <strong>{usd0(twoMed(us))}</strong>
          {`. `}
          <strong>{pct1(us.twoPlus.share.pct)}</strong>
          {` of families have two or more earners. At ${AFFORDABILITY_PINNED.rate.toFixed(2)}% on a ${AFFORDABILITY_PINNED.termYears}-year fixed mortgage (${AFFORDABILITY_PINNED.downPaymentPct}% down), the ${usd0(us.payment)} payment on the median home is `}
          <strong>{pct1(us.oneShare.pct)}</strong>
          {` of a one-earner family's median monthly income and `}
          <strong>{pct1(us.twoShare.pct)}</strong>
          {` of a two-earner family's. Two-earner medians run from ${usd0(twoMed(twoLow))} in ${short(twoLow)} to ${fmtTwo(twoHigh)} in ${short(twoHigh)}.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Two-earner family median",
            value: usd0(twoMed(us)),
            note: `Highest: ${short(twoHigh)} ${fmtTwo(twoHigh)}; then ${short(twoSecond)} ${usd0(twoMed(twoSecond))}. Lowest: ${short(twoLow)} ${usd0(twoMed(twoLow))}`,
          },
          {
            label: "One-earner family median",
            value: usd0(oneMed(us)),
            note: `Highest: ${short(oneHigh)} ${usd0(oneMed(oneHigh))}. Lowest: ${short(oneLow)} ${usd0(oneMed(oneLow))}`,
          },
          {
            label: "Families with two or more earners",
            value: pct1(us.twoPlus.share.pct),
            note: `Highest: ${short(twoPlusHigh)} ${pct1(twoPlusHigh.twoPlus.share.pct)}. Lowest: ${short(twoPlusLow)} ${pct1(twoPlusLow.twoPlus.share.pct)}`,
          },
          {
            label: "Median-home payment vs earner income",
            value: `${pct1(us.oneShare.pct)} / ${pct1(us.twoShare.pct)}`,
            note: `One-earner vs two-earner share nationally. Highest vs one-earner income: ${short(oneShareHigh)} ${pct1(oneShareHigh.oneShare.pct)}. Lowest: ${short(oneShareLow)} ${pct1(oneShareLow.oneShare.pct)}`,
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

        <h2>Family income by number of earners</h2>
        <p>
          {`The Census counts `}
          <strong>{millions(us.fam)}</strong>
          {` families in the ${REPORT.acsYear} ACS: a householder plus everyone related by birth, marriage, or adoption. That is smaller than the household total because people living alone or only with unrelated roommates are households, not families. The table below is the United States only; state rows are in the sortable table. Medians are before taxes and include Social Security and other non-wage income, not only wages.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Earners in family
              </th>
              <th scope="col" className={thClass}>
                Share of U.S. families
              </th>
              <th scope="col" className={thClass}>
                Median family income
              </th>
              <th scope="col" className={thClass}>
                Ratio to one-earner median
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {usGroupRows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 text-ink-800">{row.label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {row.share.toFixed(1)}%
                  <span className="text-xs text-ink-400"> ±{row.shareMoe.toFixed(1)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(row.median)}
                  <span className="text-xs text-ink-400"> ±{usd0(row.medianMoe)}</span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{row.ratioToOne.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Three or more earners usually means an adult child or other relative at home with a job, not only a
        third adult in a couple. Shares and margins come from table B19122; medians from B19121.
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the highest median family income among families
          with exactly two earners. The bar shows that median; other columns compare one-earner families,
          the gap between group medians, dual-earner prevalence, and the what-if home payment as a share of
          each group's income.
        </p>
        <div className="mt-4">
          <StateDualIncomeTable rows={tableRows} usTwo={twoMed(us)} />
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
          National benchmarks beside the places that lead or trail on two-earner income, dual-earner
          prevalence, the gap between group medians, and the payment share against one-earner income.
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
                Two-earner median
              </th>
              <th scope="col" className={thClass}>
                One-earner median
              </th>
              <th scope="col" className={thClass}>
                Gap
              </th>
              <th scope="col" className={thClass}>
                2+ earners
              </th>
              <th scope="col" className={thClass}>
                Payment vs one-earner
              </th>
              <th scope="col" className={thClass}>
                Payment vs two-earner
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremeRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{fmtTwo(r)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(oneMed(r))}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.twoTopCoded ? `≥${usd0(r.gain.value)}` : usd0(r.gain.value)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {pct1(r.twoPlus.share.pct)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.oneShare.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.twoTopCoded ? `≤${pct1(r.twoShare.pct)}` : pct1(r.twoShare.pct)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>What a second paycheck does to the home payment</h2>
        <p>
          {`Picture the Chen family at the national one-earner median, ${usd0(oneMed(us))} a year before taxes. The ${usd0(us.payment)} monthly payment on the U.S. median home at this report's pinned terms would consume ${pct1(us.oneShare.pct)} of that income. If their income matched the two-earner family median instead, ${usd0(twoMed(us))}, the same payment would be ${pct1(us.twoShare.pct)} of income, a difference of ${(us.oneShare.pct - us.twoShare.pct).toFixed(1)} percentage points. That is not a forecast for adding a job: taxes, childcare, and commuting eat part of a second gross paycheck, and the medians describe different families.`}
        </p>
        <p>
          Model after-tax pay with the{" "}
          <Link href="/calculators/income-tax" className={linkClass}>
            income tax calculator
          </Link>
          {" "}
          and the{" "}
          <Link href="/calculators/paycheck" className={linkClass}>
            paycheck calculator
          </Link>
          , and weigh a longer drive with the{" "}
          <Link href="/guides/is-a-long-commute-worth-it" className={linkClass}>
            long commute guide
          </Link>
          .
        </p>

        <h2>Using this report</h2>
        <ul>
          <li>
            <strong>Stress-test a home payment against one versus two incomes.</strong>
            {" "}
            {`Nationally the median-home payment is ${pct1(us.oneShare.pct)} of a one-earner family median and ${pct1(us.twoShare.pct)} of a two-earner median. Use the `}
            <Link href="/calculators/home-affordability" className={linkClass}>
              home affordability calculator
            </Link>
            {" "}
            and{" "}
            <Link href="/calculators/house-payment" className={linkClass}>
              house payment calculator
            </Link>
            {" "}
            with your own numbers, and compare terms in the{" "}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability by state report
            </Link>
            .
          </li>
          <li>
            <strong>See how your state compares on family income structure.</strong>
            {" "}
            {`${short(twoPlusHigh)} has ${pct1(twoPlusHigh.twoPlus.share.pct)} of families with two or more earners versus ${pct1(twoPlusLow.twoPlus.share.pct)} in ${short(twoPlusLow)}. The `}
            <Link href="/reports/income-by-age-by-state" className={linkClass}>
              income by age report
            </Link>
            {" "}
            and{" "}
            <Link href="/reports/six-figure-households-by-state" className={linkClass}>
              six-figure households report
            </Link>
            {" "}
            use household rather than family units.
          </li>
          <li>
            <strong>Check debt guidelines.</strong>
            {" "}
            {`Lenders often cap housing near ${AFFORDABILITY_PINNED.guidelinePct}% of income. The `}
            <Link href="/calculators/debt-to-income" className={linkClass}>
              debt-to-income calculator
            </Link>
            {" "}
            and{" "}
            <Link href="/guides/debt-to-income-ratio-guide" className={linkClass}>
              debt-to-income ratio guide
            </Link>
            {" "}
            apply the same idea to your full budget.
          </li>
          <li>
            <strong>Pair income with housing burden and commute.</strong>
            {" "}
            {`The `}
            <Link href="/reports/housing-cost-burden-by-state" className={linkClass}>
              housing cost burden report
            </Link>
            {" "}
            counts renters and owners who pay 30% or more, and the{" "}
            <Link href="/reports/commute-time-by-state" className={linkClass}>
              commute time report
            </Link>
            {" "}
            matters when a second job adds travel time.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Families by number of earners</strong>
            {" "}
            come from ACS table B19122 (B19122_001 family count; B19122_002 to _005 for no earners, one, two,
            and three or more). Median family income by the same groups is table B19121 (B19121_002 to _005).
            An earner is any family member with wage, salary, or self-employment income in the
            past 12 months.
          </li>
          <li>
            <strong>Family versus household.</strong>
            {" "}
            Families exclude people living alone and unrelated roommates; household medians in B19013 cover a
            wider population. Family counts are checked to be below household counts in the homeownership rate report.
          </li>
          <li>
            <strong>Margins of error</strong>
            {" "}
            are 90% margins from the published ACS tables. Shares and sums of counts use the square root of
            the sum of squared margins; ratios of medians follow the ACS Handbook ratio method.
          </li>
          <li>
            <strong>Top coding.</strong>
            {" "}
            {`When a median is stored as $250,001 in the file it means $250,000 or more; the margin is suppressed. Only DC's two-earner median is top-coded here, so its gain, ratio, and two-earner payment share are bounds.`}
          </li>
          <li>
            <strong>Home-payment columns</strong>
            {" "}
            {`take the monthly payment on each state's B25077 median home from the mortgage affordability report (${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, week of ${AFFORDABILITY_PINNED.rateDate}, ${AFFORDABILITY_PINNED.termYears}-year fixed) including B25103 median property tax, and divide by the monthly one-earner or two-earner family median. Margins on the share reflect income only.`}
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>Earner groups are different families,</strong>
            {" "}
            so the gap between medians is not what a second job adds to any one home.
          </li>
          <li>
            <strong>Medians are before taxes</strong>
            {" "}
            and include non-earnings income such as Social Security inside family income.
          </li>
          <li>
            <strong>Earners are not hours worked.</strong>
            {" "}
            A part-time teenager counts the same as a full-time worker if they had any earnings.
          </li>
          <li>
            <strong>The median home is not the home families buy,</strong>
            {" "}
            and the payment what-if ignores insurance, HOA fees, and existing mortgages.
          </li>
          <li>
            <strong>DC's top-coded two-earner median</strong>
            {" "}
            makes its rank and gap figures lower bounds, not point estimates.
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsEarners,
          REPORT_SOURCES.acsMedian,
          REPORT_SOURCES.acsHome,
          REPORT_SOURCES.acsTax,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsTenure,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.pmms,
        ]}
        checked="December 2026"
        note={`The estimates and margins for tables B19122 and B19121 were read from the Census Bureau's ACS ${REPORT.acsYear} 1-year Summary File on December 12, 2026. Median home value, property tax, and the monthly payment match the mortgage affordability report for all ${total + 1} places.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (shares, gaps, ratios, payment shares, margins, rankings) are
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
              note: `Test whether ${usd0(us.payment)} a month fits your income at the ${AFFORDABILITY_PINNED.guidelinePct}% guideline`,
            },
            {
              href: "/calculators/mortgage",
              label: "Mortgage Calculator",
              note: `Same ${AFFORDABILITY_PINNED.rate.toFixed(2)}% rate and ${AFFORDABILITY_PINNED.termYears}-year term as the what-if columns`,
            },
            {
              href: "/calculators/budget-50-30-20",
              label: "50/30/20 Budget Calculator",
              note: `The one-earner family median is ${usd0(oneMed(us) / 12)} a month before taxes`,
            },
            {
              href: "/calculators/income-tax",
              label: "Income Tax Calculator",
              note: `See take-home pay on ${usd0(twoMed(us))} versus ${usd0(oneMed(us))} gross`,
            },
            {
              href: "/calculators/paycheck",
              label: "Paycheck Calculator",
              note: "Per-paycheck withholding for a second job",
            },
            {
              href: "/calculators/salary-to-hourly",
              label: "Salary to Hourly Calculator",
              note: `Convert ${usd0(us.gain.value)} a year into an hourly second job`,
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
          <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
            mortgage affordability by state
          </Link>
          ,{" "}
          <Link href="/reports/income-by-age-by-state" className={linkClass}>
            income by age by state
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
          <Link href="/guides/50-30-20-budget-rule" className={linkClass}>
            50/30/20 budget rule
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