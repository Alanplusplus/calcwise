import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateEducationTable } from "@/components/StateEducationTable";
import {
  CSV_HEADER,
  LEVEL_LABELS,
  LOAN_INTEREST,
  LOAN_MONTHLY_PAYMENT,
  LOAN_TOTAL_PAID,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  WORK_GROUP_LABELS,
  correlation,
  count0,
  millions,
  pct1,
  usd0,
  type EducationResult,
} from "@/lib/reports/education-earnings-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Education and Earnings by State: Degree Premium";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

const ratioX = (n: number) => `${n.toFixed(2)}x`;

const usd2 = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

type Result = EducationResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));

const HS = 1;
const BA = 3;
const GR = 4;

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;

const byPremium = STATE_RESULTS;
const premiumHigh = byPremium[0];
const premiumLow = byPremium[total - 1];
const premiumTop = byPremium.slice(0, 5);
const premiumBottom = byPremium.slice(-4).reverse();

const byRatio = sortedBy((r) => r.premiumRatio.value);
const ratioHigh = byRatio[0];
const ratioLow = byRatio[byRatio.length - 1];
const ratioAtLeast18 = STATE_RESULTS.filter((r) => r.premiumRatio.value >= 1.8).length;
const ratioBelow15 = STATE_RESULTS.filter((r) => r.premiumRatio.value < 1.5).length;

const byBaPlus = sortedBy((r) => r.baPlus.pct);
const baPlusHigh = byBaPlus[0];
const baPlusLow = byBaPlus[total - 1];
const baPlusTop = byBaPlus.slice(0, 5);
const baPlusBottom = byBaPlus.slice(-4).reverse();

const byGrad = sortedBy((r) => r.gradPremium.value);
const gradHigh = byGrad[0];
const gradLow = byGrad[byGrad.length - 1];
const gradBottom3 = [...STATE_RESULTS].sort((a, b) => a.gradPremium.value - b.gradPremium.value).slice(0, 3);
const gradTop3 = byGrad.slice(0, 3);

const moeMaxPremium = sortedBy((r) => r.premium.moe)[0];
const premiumBeyondMoe = STATE_RESULTS.every((r) => r.premium.value > r.premium.moe);

const baUnempLower = STATE_RESULTS.every((r) => r.unempRate[3].pct < r.unempRate[HS].pct);
const baEmpHigher = STATE_RESULTS.every((r) => r.empRate[3].pct > r.empRate[HS].pct);
const empRisesEveryStep = STATE_RESULTS.every(
  (r) => r.empRate[0].pct < r.empRate[1].pct && r.empRate[1].pct < r.empRate[2].pct && r.empRate[2].pct < r.empRate[3].pct,
);
const unempStepBreaks = STATE_RESULTS.filter(
  (r) => !(r.unempRate[0].pct > r.unempRate[1].pct && r.unempRate[1].pct > r.unempRate[2].pct && r.unempRate[2].pct > r.unempRate[3].pct),
).length;

const empGapMin = [...STATE_RESULTS].sort(
  (a, b) => a.empRate[3].pct - a.empRate[HS].pct - (b.empRate[3].pct - b.empRate[HS].pct),
)[0];
const empGapMax = sortedBy((r) => r.empRate[3].pct - r.empRate[HS].pct)[0];

const dcRow = STATE_RESULTS.find((r) => r.abbr === "DC")!;

const byLoanShare = sortedBy((r) => r.loanShare.pct);
const loanShareLow = byLoanShare[byLoanShare.length - 1];
const loanShareHigh = byLoanShare[0];

const byLoanYears = sortedBy((r) => r.loanYears.value);
const loanYearsLow = byLoanYears[byLoanYears.length - 1];
const loanYearsHigh = byLoanYears[0];

const corrBaPlusIncome = correlation(
  STATE_RESULTS.map((r) => r.baPlus.pct),
  STATE_RESULTS.map((r) => r.income),
);
const corrPremiumIncome = correlation(
  STATE_RESULTS.map((r) => r.premium.value),
  STATE_RESULTS.map((r) => r.income),
);
const corrBaEarnIncome = correlation(
  STATE_RESULTS.map((r) => r.earn[BA]),
  STATE_RESULTS.map((r) => r.income),
);
const corrHsEarnIncome = correlation(
  STATE_RESULTS.map((r) => r.earn[HS]),
  STATE_RESULTS.map((r) => r.income),
);
const corrPremiumBaPlus = correlation(
  STATE_RESULTS.map((r) => r.premium.value),
  STATE_RESULTS.map((r) => r.baPlus.pct),
);
const corrRatioBaPlus = correlation(
  STATE_RESULTS.map((r) => r.premiumRatio.value),
  STATE_RESULTS.map((r) => r.baPlus.pct),
);

if (
  !premiumBeyondMoe ||
  !baUnempLower ||
  !baEmpHigher ||
  !empRisesEveryStep ||
  empGapMax.abbr !== "DC" ||
  !(premiumLow.earn[BA] < us.earn[BA] && premiumLow.earn[HS] > us.earn[HS]) ||
  !(dcRow.earn[2] < dcRow.earn[HS]) ||
  corrBaPlusIncome < 0.75 ||
  corrBaPlusIncome >= 0.9 ||
  corrPremiumIncome < 0.55 ||
  corrPremiumIncome >= 0.68 ||
  corrBaEarnIncome < 0.78 ||
  corrBaEarnIncome >= 0.88 ||
  corrHsEarnIncome < 0.75 ||
  corrHsEarnIncome >= 0.85 ||
  corrPremiumBaPlus < 0.55 ||
  corrPremiumBaPlus >= 0.68 ||
  corrRatioBaPlus < 0.32 ||
  corrRatioBaPlus >= 0.48 ||
  ratioAtLeast18 !== 7 ||
  ratioBelow15 !== 9
) {
  throw new Error(
    "The education and earnings findings no longer match the data. Rewrite the correlation and ranking findings.",
  );
}

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  premium: r.premium.value,
  premiumMoe: r.premium.moe,
  earnBa: r.earn[BA],
  earnHs: r.earn[HS],
  premiumRatio: r.premiumRatio.value,
  baPlus: r.baPlus.pct,
  unempHs: r.unempRate[HS].pct,
  unempBaPlus: r.unempRate[3].pct,
  income: r.income,
}));

const exampleClauses: { r: Result; text: string }[] = [
  { r: premiumHigh, text: "the largest dollar bachelor's premium" },
  { r: premiumLow, text: "the smallest dollar premium" },
  { r: ratioHigh, text: "the highest bachelor's-to-high-school earnings ratio" },
  { r: baPlusHigh, text: "the highest share of adults with a bachelor's degree or higher" },
  { r: gradLow, text: "the thinnest graduate premium over a bachelor's degree" },
  { r: gradHigh, text: "the largest graduate premium" },
];
const exampleGroups: { r: Result; texts: string[] }[] = [];
for (const c of exampleClauses) {
  const hit = exampleGroups.find((g) => g.r.abbr === c.r.abbr);
  if (hit) hit.texts.push(c.text);
  else exampleGroups.push({ r: c.r, texts: [c.text] });
}
const exampleRows = [
  { label: "United States", r: us as Omit<Result, "rank"> },
  ...exampleGroups.map((g) => ({ label: g.r.name, r: g.r as Omit<Result, "rank"> })),
];

const ladderPlaces = [
  { label: "United States", r: us as Omit<Result, "rank"> },
  { label: short(premiumHigh), r: premiumHigh },
  { label: short(premiumLow), r: premiumLow },
];

const findings: { lead: string; body: string }[] = [
  {
    lead: `Nationally, median earnings with a bachelor's degree are ${usd0(us.earn[BA])} against ${usd0(us.earn[HS])} for a high school diploma, a premium of ${usd0(us.premium.value)} a year (${ratioX(us.premiumRatio.value)}).`,
    body: `The dollar gap runs from ${usd0(premiumHigh.premium.value)} in ${short(premiumHigh)} to ${usd0(premiumLow.premium.value)} in ${short(premiumLow)}. ${longList(premiumTop.map((r) => `${short(r)} (${usd0(r.premium.value)})`))} have the largest premiums; the smallest are ${longList(premiumBottom.map((r) => `${short(r)} (${usd0(r.premium.value)})`))}. By ratio, ${short(ratioHigh)} is highest at ${ratioX(ratioHigh.premiumRatio.value)} and ${short(ratioLow)} is lowest at ${ratioX(ratioLow.premiumRatio.value)}; ${ratioAtLeast18} places are at 1.8 or more and ${ratioBelow15} are below 1.5. The premium is positive beyond its margin of error in all ${total} places; the widest premium margin is ±${usd0(moeMaxPremium.premium.moe)} (${short(moeMaxPremium)}), against ±${usd0(us.premium.moe)} nationally.`,
  },
  {
    lead: `Nationally the earnings ladder steps up at every level: less than high school ${usd0(us.earn[0])}, high school ${usd0(us.earn[HS])}, some college or associate's ${usd0(us.earn[2])}, bachelor's ${usd0(us.earn[BA])}, graduate or professional ${usd0(us.earn[GR])}, against ${usd0(us.earnAll)} for all workers 25 and over with earnings.`,
    body: `Each step is a Census median for everyone with earnings, including part-time and part-year work. The jump from high school to bachelor's (${usd0(us.premium.value)}) is larger than the jump from bachelor's to graduate (${usd0(us.gradPremium.value)}). In ${short(premiumHigh)} the bachelor's median is ${usd0(premiumHigh.earn[BA])}; in ${short(premiumLow)} it is ${usd0(premiumLow.earn[BA])}, below the U.S. figure, while its high school median is ${usd0(premiumLow.earn[HS])}, above the U.S. figure of ${usd0(us.earn[HS])}; that combination gives it the smallest dollar premium. The ladder is not strict everywhere: in ${short(dcRow)} the some-college median (${usd0(dcRow.earn[2])}) is slightly below the high school median (${usd0(dcRow.earn[HS])}), a gap well inside the margins of error (±${usd0(dcRow.earnMoe[2])} and ±${usd0(dcRow.earnMoe[HS])}).`,
  },
  {
    lead: `${pct1(us.baPlus.pct)} of adults 25 and over (${millions(us.att[BA] + us.att[GR])} of ${millions(us.pop25)}) have a bachelor's degree or higher.`,
    body: `Among the ${total} places the share runs from ${pct1(baPlusLow.baPlus.pct)} in ${short(baPlusLow)} to ${pct1(baPlusHigh.baPlus.pct)} in ${short(baPlusHigh)}. ${longList(baPlusTop.map((r) => `${short(r)} (${pct1(r.baPlus.pct)})`))} are highest; ${longList(baPlusBottom.map((r) => `${short(r)} (${pct1(r.baPlus.pct)})`))} are lowest. Nationally ${pct1(us.attShares[0].pct)} finished less than high school, ${pct1(us.attShares[HS].pct)} are high school graduates, ${pct1(us.attShares[2].pct)} have some college or an associate's degree, ${pct1(us.attShares[BA].pct)} hold a bachelor's degree, and ${pct1(us.attShares[GR].pct)} have a graduate or professional degree.`,
  },
  {
    lead: `States where more adults hold degrees tend to have higher household incomes, but the dollar premium also tracks expensive labor markets.`,
    body: `Across the ${total} places the bachelor's-or-higher share has a correlation of ${corrBaPlusIncome.toFixed(2)} with median household income, and median bachelor's earnings correlate at ${corrBaEarnIncome.toFixed(2)}. The dollar premium correlates at ${corrPremiumIncome.toFixed(2)} with income and at ${corrPremiumBaPlus.toFixed(2)} with the degree share; the earnings ratio correlates at only ${corrRatioBaPlus.toFixed(2)} with the degree share, so a bigger dollar gap does not always mean a bigger multiple. These are associations, not proof that degrees cause higher income: cost of living, industry mix, and who chooses college all differ by state.`,
  },
  {
    lead: `Nationally, unemployment falls and employment rises at every education step, and bachelor's-plus adults beat high school graduates on both measures in all ${total} places.`,
    body: `Among people 25 to 64, national unemployment runs from ${pct1(us.unempRate[0].pct)} (less than high school) to ${pct1(us.unempRate[HS].pct)} (high school), ${pct1(us.unempRate[2].pct)} (some college or associate's), and ${pct1(us.unempRate[3].pct)} (bachelor's or higher). Employment rates (employed civilians divided by everyone in the group) run ${pct1(us.empRate[0].pct)}, ${pct1(us.empRate[HS].pct)}, ${pct1(us.empRate[2].pct)}, and ${pct1(us.empRate[3].pct)}. The gap in employment rate between bachelor's-plus and high school runs from ${(empGapMin.empRate[3].pct - empGapMin.empRate[HS].pct).toFixed(1)} points in ${short(empGapMin)} to ${(empGapMax.empRate[3].pct - empGapMax.empRate[HS].pct).toFixed(1)} in ${short(empGapMax)}, where the high school unemployment rate is ${pct1(dcRow.unempRate[HS].pct)} with a margin of ±${dcRow.unempRate[HS].moe.toFixed(1)} points. The employment rate rises at every step in all ${total} places, but the four-step unemployment ordering is not strict in ${unempStepBreaks} of them, so read group rates alongside the margins of error in the CSV.`,
  },
  {
    lead: `A graduate or professional degree adds ${usd0(us.gradPremium.value)} over a bachelor's nationally, but that extra step is thin in some states.`,
    body: `The graduate premium runs from ${usd0(gradLow.gradPremium.value)} in ${short(gradLow)} (${longList(gradBottom3.slice(1).map((r) => short(r)))} are next at ${usd0(gradBottom3[1].gradPremium.value)} and ${usd0(gradBottom3[2].gradPremium.value)}) to ${usd0(gradHigh.gradPremium.value)} in ${short(gradHigh)} (${longList(gradTop3.slice(1).map((r) => `${short(r)} (${usd0(r.gradPremium.value)})`))} follow). The tables do not separate field of study, age, or occupation, so a state's graduate premium is not a forecast for any one person.`,
  },
  {
    lead: `On a what-if ${usd0(REPORT.loanBalance)} federal undergraduate loan at ${REPORT.loanRatePct}% for ${REPORT.loanTermYears} years, the standard payment is ${usd2(LOAN_MONTHLY_PAYMENT)} a month (${usd0(LOAN_TOTAL_PAID)} total, ${usd0(LOAN_INTEREST)} in interest).`,
    body: `That payment is ${pct1(us.loanShare.pct)} of the U.S. median bachelor's earnings and equals ${us.loanYears.value.toFixed(1)} years of the bachelor's premium before tax (from ${loanYearsLow.loanYears.value.toFixed(1)} years in ${short(loanYearsLow)} to ${loanYearsHigh.loanYears.value.toFixed(1)} in ${short(loanYearsHigh)}). The payment share runs from ${pct1(loanShareLow.loanShare.pct)} in ${short(loanShareLow)} to ${pct1(loanShareHigh.loanShare.pct)} in ${short(loanShareHigh)}. The ACS has no student debt column; this section is an illustration tied to the ${REPORT.loanRatePct}% rate published for loans first disbursed July 1, 2026 through June 30, 2027.`,
  },
  {
    lead: `Holding the ${usd0(us.premium.value)} bachelor's premium constant for ${REPORT.careerYears} years with no raises, tax, or discounting is ${usd0(us.careerPremium.value)} before tax, an upper-bound illustration of why small annual gaps compound.`,
    body: `Nobody receives that lump sum, and the premium is a difference between groups, not take-home pay. It shows why repayment math that counts only loan payments against one year's premium can understate the scale of typical earnings gaps across a working life. Use the numbers as context, not as a personal net-worth forecast.`,
  },
];

const faqs = [
  {
    question: "How much more does a bachelor's degree pay than a high school diploma?",
    answer: `In the ${REPORT.acsYear} ACS, the U.S. median for people 25 and over with earnings is ${usd0(us.earn[BA])} with a bachelor's degree and ${usd0(us.earn[HS])} for high school graduates, a gap of ${usd0(us.premium.value)} a year (${ratioX(us.premiumRatio.value)}). The dollar premium is largest in ${short(premiumHigh)} (${usd0(premiumHigh.premium.value)}) and smallest in ${short(premiumLow)} (${usd0(premiumLow.premium.value)}). Figures are medians, include part-time workers, and are before tax.`,
  },
  {
    question: "Which state has the biggest degree premium?",
    answer: `${short(premiumHigh)} ranks first on the dollar premium at ${usd0(premiumHigh.premium.value)} a year between median bachelor's and high school earnings. ${longList(premiumTop.slice(1, 4).map((r) => `${short(r)} (${usd0(r.premium.value)})`))} follow. On the earnings ratio alone, ${short(ratioHigh)} is highest at ${ratioX(ratioHigh.premiumRatio.value)} (bachelor's ${usd0(ratioHigh.earn[BA])} versus high school ${usd0(ratioHigh.earn[HS])}). Rankings and margins are in the CSV.`,
  },
  {
    question: "What share of adults have a bachelor's degree, and which state is highest?",
    answer: `${pct1(us.baPlus.pct)} of adults 25 and over nationally have a bachelor's degree or higher. ${short(baPlusHigh)} is highest at ${pct1(baPlusHigh.baPlus.pct)}, followed by ${longList(baPlusTop.slice(1, 3).map((r) => `${short(r)} (${pct1(r.baPlus.pct)})`))}. ${short(baPlusLow)} is lowest at ${pct1(baPlusLow.baPlus.pct)}. The table uses Census counts for bachelor's and graduate or professional degrees combined.`,
  },
  {
    question: "What is the unemployment rate by education level?",
    answer: `For people 25 to 64 in the labor force, U.S. unemployment is ${pct1(us.unempRate[0].pct)} without a high school diploma, ${pct1(us.unempRate[HS].pct)} for high school graduates, ${pct1(us.unempRate[2].pct)} for some college or an associate's degree, and ${pct1(us.unempRate[3].pct)} for a bachelor's degree or higher. In every state and DC the bachelor's-or-higher rate is below the high-school rate. People not in the labor force are excluded from the unemployment rate but included in the employment rate (${pct1(us.empRate[3].pct)} employed among bachelor's-plus adults nationally).`,
  },
  {
    question: "How much does a graduate degree add over a bachelor's?",
    answer: `The U.S. median adds ${usd0(us.gradPremium.value)}: ${usd0(us.earn[GR])} with a graduate or professional degree versus ${usd0(us.earn[BA])} with a bachelor's. The extra amount is largest in ${short(gradHigh)} (${usd0(gradHigh.gradPremium.value)}) and smallest in ${short(gradLow)} (${usd0(gradLow.gradPremium.value)}). It is not a causal raise; graduate holders differ in age, field, and occupation from bachelor's holders.`,
  },
  {
    question: "Is college worth it given student loans?",
    answer: `This report cannot answer that for any one person because it has no debt balances by state. As a what-if, a ${usd0(REPORT.loanBalance)} balance at ${REPORT.loanRatePct}% on the standard 10-year plan costs ${usd2(LOAN_MONTHLY_PAYMENT)} a month (${pct1(us.loanShare.pct)} of the national bachelor's median) and equals about ${us.loanYears.value.toFixed(1)} years of the bachelor's premium before tax. The same balance equals ${loanYearsLow.loanYears.value.toFixed(1)} years of premium in ${short(loanYearsLow)} and ${loanYearsHigh.loanYears.value.toFixed(1)} years in ${short(loanYearsHigh)}. Model your own balance and income in the student loan calculator and the guide on student loan repayment strategies.`,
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

const description = `Bachelor's degree premium in 50 states and DC: ${usd0(us.premium.value)} nationally, ${pct1(us.baPlus.pct)} of adults with a bachelor's or higher. ACS ${REPORT.acsYear}, free CSV.`;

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
    description: `Median earnings by educational attainment, the dollar and ratio premium of a bachelor's degree over a high school diploma, shares of adults 25 and over with each attainment level, unemployment and employment rates by education among people 25 to 64, graduate premium over a bachelor's degree, what-if student loan payment burden, and median household income, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "earnings by education level by state",
      "bachelor's degree premium by state",
      "percentage of adults with a bachelor's degree by state",
      "unemployment rate by education level",
      "graduate degree earnings by state",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsAttainment.href,
      REPORT_SOURCES.acsEarnings.href,
      REPORT_SOURCES.acsEmployment.href,
      REPORT_SOURCES.acsIncome.href,
      REPORT_SOURCES.fsaRates.href,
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
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

const thClass = "px-3 py-2.5 text-right font-semibold";
const linkClass = "text-brand-600 underline";

export default function EducationEarningsByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Education and Earnings by State", href: REPORT.path },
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
        <span className="text-ink-700">Education and Earnings by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B15003, B20004, B23006, B19013`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} ACS, median earnings with a bachelor's degree are `}
          <strong>{usd0(us.earn[BA])}</strong>
          {` versus `}
          <strong>{usd0(us.earn[HS])}</strong>
          {` for a high school diploma nationally, a premium of `}
          <strong>{usd0(us.premium.value)}</strong>
          {` a year (${ratioX(us.premiumRatio.value)}). The gap runs from ${usd0(premiumLow.premium.value)} in ${short(premiumLow)} to ${usd0(premiumHigh.premium.value)} in ${short(premiumHigh)}. `}
          <strong>{pct1(us.baPlus.pct)} of adults 25+</strong>
          {` have a bachelor's degree or higher, from ${pct1(baPlusLow.baPlus.pct)} in ${short(baPlusLow)} to ${pct1(baPlusHigh.baPlus.pct)} in ${short(baPlusHigh)}.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Bachelor's premium",
            value: usd0(us.premium.value),
            note: `${ratioX(us.premiumRatio.value)} ratio. ${short(premiumHigh)} ${usd0(premiumHigh.premium.value)} to ${short(premiumLow)} ${usd0(premiumLow.premium.value)}`,
          },
          {
            label: "Median earnings, bachelor's",
            value: usd0(us.earn[BA]),
            note: `High school ${usd0(us.earn[HS])}. Graduate ${usd0(us.earn[GR])}`,
          },
          {
            label: "Adults with bachelor's or higher",
            value: pct1(us.baPlus.pct),
            note: `${millions(us.att[BA] + us.att[GR])} of ${millions(us.pop25)} adults 25+. ${short(baPlusHigh)} ${pct1(baPlusHigh.baPlus.pct)}`,
          },
          {
            label: "Unemployment, bachelor's+",
            value: pct1(us.unempRate[3].pct),
            note: `High school ${pct1(us.unempRate[HS].pct)} nationally. Employment rate ${pct1(us.empRate[3].pct)} vs ${pct1(us.empRate[HS].pct)}`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-ink-200 border-t-[3px] border-t-gold-500 bg-white p-4 shadow-card"
          >
            <p className="text-[0.6875rem] font-semibold uppercase leading-snug tracking-[0.09em] text-ink-500">
              {card.label}
            </p>
            <p className="numeral mt-2 text-[1.75rem] font-semibold leading-none text-ink-900">
              {card.value}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>What the numbers show</h2>
        <ul>
          {findings.map((f) => (
            <li key={f.lead}>
              <strong>{f.lead}</strong> {f.body}
            </li>
          ))}
        </ul>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>The earnings ladder</h2>
        <p>
          {`The table lists median earnings and the share of adults 25 and over at each attainment step for the United States, ${short(premiumHigh)} (largest dollar premium), and ${short(premiumLow)} (smallest). Earnings are for anyone with income in the past 12 months; shares use the full population 25 and over, including people not in the labor force.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Education level
              </th>
              {ladderPlaces.map((p) => (
                <th key={p.label} scope="colgroup" colSpan={2} className="px-3 py-2.5 text-center font-semibold">
                  {p.label}
                </th>
              ))}
            </tr>
            <tr className="border-t border-ink-200">
              <th scope="col" className="px-3 py-1.5" />
              {ladderPlaces.flatMap((p) => [
                <th key={`${p.label}-earn`} scope="col" className={`${thClass} text-xs`}>
                  Median earnings
                </th>,
                <th key={`${p.label}-share`} scope="col" className={`${thClass} text-xs`}>
                  Share of adults
                </th>,
              ])}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {LEVEL_LABELS.map((label, i) => (
              <tr key={label}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                {ladderPlaces.flatMap((p) => [
                  <td key={`${p.label}-${i}-e`} className="px-3 py-2 text-right tabular-nums text-ink-700">
                    {usd0(p.r.earn[i])}
                  </td>,
                  <td key={`${p.label}-${i}-s`} className="px-3 py-2 text-right tabular-nums text-ink-900">
                    {pct1(p.r.attShares[i].pct)}
                  </td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Median earnings from table B20004; attainment shares from B15003. Graduate or professional degree combines
        master's, professional school, and doctorate.
      </p>

      <div className="prose mt-8 max-w-none">
        <h3>Employment and unemployment by education (ages 25 to 64)</h3>
        <p>
          {`Unemployment is unemployed civilians divided by the civilian labor force; employment rate is employed civilians divided by everyone in the group, in or out of the labor force. National figures below come from table B23006.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Group
              </th>
              <th scope="col" className={thClass}>
                Unemployment rate
              </th>
              <th scope="col" className={thClass}>
                Employment rate
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {WORK_GROUP_LABELS.map((label, i) => (
              <tr key={label} className={i === 3 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(us.unempRate[i].pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-900">{pct1(us.empRate[i].pct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. The bar is the dollar premium of median bachelor's earnings over
          median high school earnings. Other columns show earnings at each level, degree attainment, unemployment
          among working-age adults, and median household income from the same ACS year.
        </p>
        <div className="mt-4">
          <StateEducationTable rows={tableRows} usPremium={us.premium.value} acsYear={REPORT.acsYear} />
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
          {`Each row shows the same measures for places at the ends of the rankings: ${exampleGroups.map((g) => `${short(g.r)} has ${longList(g.texts)}`).join("; ")}.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Bachelor's premium
              </th>
              <th scope="col" className={thClass}>
                Earnings ratio
              </th>
              <th scope="col" className={thClass}>
                Bachelor's or higher
              </th>
              <th scope="col" className={thClass}>
                Graduate premium
              </th>
              <th scope="col" className={thClass}>
                Unemp., high school
              </th>
              <th scope="col" className={thClass}>
                Unemp., bachelor's+
              </th>
              <th scope="col" className={thClass}>
                Loan payment share
              </th>
              <th scope="col" className={thClass}>
                Median household income
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {exampleRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.premium.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{ratioX(r.premiumRatio.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.baPlus.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.gradPremium.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.unempRate[HS].pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.unempRate[3].pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.loanShare.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.income)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`The shaded row is national. Loan payment share is the what-if ${usd0(REPORT.loanBalance)} balance at ${REPORT.loanRatePct}% as a percent of median bachelor's earnings.`}
      </p>

      <div className="prose mt-10 max-w-none">
        <h2>Using this report</h2>
        <ul>
          <li>
            <strong>Model student loan payments against your expected earnings.</strong>
            {" "}
            {`The what-if payment here is ${usd2(LOAN_MONTHLY_PAYMENT)} a month on ${usd0(REPORT.loanBalance)} at ${REPORT.loanRatePct}%. Use the `}
            <Link href="/calculators/student-loan" className={linkClass}>
              student loan calculator
            </Link>
            {" "}
            with your balance and rate, and read{" "}
            <Link href="/guides/student-loan-repayment-strategies" className={linkClass}>
              student loan repayment strategies
            </Link>
            {" "}
            for income-driven and extra-payment plans.
          </li>
          <li>
            <strong>Turn a salary into hourly pay and after-tax paycheck.</strong>
            {" "}
            {`Medians are not your offer letter. The `}
            <Link href="/calculators/salary-to-hourly" className={linkClass}>
              salary to hourly calculator
            </Link>
            {" "}
            and{" "}
            <Link href="/calculators/paycheck" className={linkClass}>
              paycheck calculator
            </Link>
            {" "}
            help compare offers; the guide{" "}
            <Link href="/guides/salary-vs-hourly-pay" className={linkClass}>
              salary vs hourly pay
            </Link>
            {" "}
            explains when each pay structure matters.
          </li>
          <li>
            <strong>See whether a degree pays off as an investment.</strong>
            {" "}
            {`Tuition minus aid is not in the ACS. The `}
            <Link href="/calculators/roi" className={linkClass}>
              ROI calculator
            </Link>
            {" "}
            and{" "}
            <Link href="/guides/how-to-calculate-roi" className={linkClass}>
              how to calculate ROI
            </Link>
            {" "}
            frame upfront cost against years of higher earnings.
          </li>
          <li>
            <strong>Place earnings next to household income and debt limits.</strong>
            {" "}
            {`Median household income in this table matches the `}
            <Link href="/reports/six-figure-households-by-state" className={linkClass}>
              six-figure households report
            </Link>
            . The{" "}
            <Link href="/calculators/debt-to-income" className={linkClass}>
              debt-to-income calculator
            </Link>
            {" "}
            tests loan payments against income, and the guides on{" "}
            <Link href="/guides/is-100k-a-good-salary" className={linkClass}>
              whether $100k is a good salary
            </Link>
            {" "}
            and{" "}
            <Link href="/guides/debt-avalanche-vs-snowball" className={linkClass}>
              debt avalanche vs snowball
            </Link>
            {" "}
            help with pay and payoff decisions after school.
          </li>
          <li>
            <strong>Compare with other state reports on work and housing.</strong>
            {" "}
            {`For other state reports on work, commuting, and retirement, see `}
            <Link href="/reports/self-employment-by-state" className={linkClass}>
              self-employment by state
            </Link>
            ,{" "}
            <Link href="/reports/commute-time-by-state" className={linkClass}>
              commute time by state
            </Link>
            ,{" "}
            <Link href="/reports/retirement-income-by-state" className={linkClass}>
              retirement income by state
            </Link>
            , and{" "}
            <Link href="/reports/rent-vs-buy-by-state" className={linkClass}>
              rent vs buy by state
            </Link>
            .
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Educational attainment</strong>
            {" "}
            (B15003) counts people 25 and over in five groups: less than high school, high school graduate
            (including GED), some college or associate's degree, bachelor's degree, and graduate or professional
            degree (master's, professional school, doctorate combined).
          </li>
          <li>
            <strong>Median earnings</strong>
            {" "}
            (B20004) are for people 25 and over with earnings in the past 12 months, in {REPORT.acsYear} inflation-adjusted
            dollars, for both sexes combined.
          </li>
          <li>
            <strong>The bachelor's premium</strong>
            {" "}
            is the median for bachelor's degree holders minus the median for high school graduates, not an individual
            causal effect. The ratio divides the same two medians.
          </li>
          <li>
            <strong>Employment status</strong>
            {" "}
            (B23006) uses four groups for people 25 to 64. Unemployment is unemployed civilians divided by the civilian
            labor force; employment rate is employed civilians divided by the whole group population.
          </li>
          <li>
            <strong>Median household income</strong>
            {" "}
            is table B19013 from the mortgage affordability report inputs, so it matches other CalcWise state reports.
          </li>
          <li>
            <strong>Student loan what-if</strong>
            {" "}
            {`uses a ${usd0(REPORT.loanBalance)} balance, ${REPORT.loanRatePct}% fixed rate, and ${REPORT.loanTermYears}-year standard amortization (${usd2(LOAN_MONTHLY_PAYMENT)} a month). Loan years of premium equal total payments divided by the dollar premium. Career premium multiplies the annual premium by ${REPORT.careerYears} with no discounting, tax, or raises.`}
          </li>
          <li>
            <strong>Margins of error</strong>
            {" "}
            are 90% ACS margins; sums use root-sum-square, shares and ratios follow the ACS General Handbook chapter 8.
            They are in the CSV for every derived value.
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>The premium is a group difference, not a causal return to a degree.</strong>
            {" "}
            Field of study, age, hours worked, family background, and who chooses college all differ between groups.
          </li>
          <li>
            <strong>Medians mix part-time, part-year, and full-time workers</strong>
            {" "}
            ages 25 and over, so they sit below typical full-time salaries and blend multiple ages.
          </li>
          <li>
            <strong>Earnings are before tax and not cost-of-living adjusted.</strong>
            {" "}
            {`A ${usd0(premiumHigh.premium.value)} premium in ${short(premiumHigh)} buys less than the same dollars in a lower-cost state; this report does not apply a COL index.`}
          </li>
          <li>
            <strong>No tuition, aid, or student debt in the ACS.</strong>
            {" "}
            The loan section is a labeled what-if tied to the published federal undergraduate rate, not measured debt.
          </li>
          <li>
            <strong>Certificates, licenses, and some trade training</strong>
            {" "}
            sit inside "some college or associate's" or "high school" without a separate line.
          </li>
          <li>
            <strong>Margins of error can be wide, especially in small places.</strong>
            {" "}
            {`${short(moeMaxPremium)} has the largest premium margin (±${usd0(moeMaxPremium.premium.moe)}). DC's high school unemployment margin is ±${dcRow.unempRate[HS].moe.toFixed(1)} points; use single-state extremes with caution.`}
          </li>
          <li>
            <strong>Unemployment counts only people 25 to 64 in the labor force.</strong>
            {" "}
            Stay-at-home parents, full-time students, and discouraged workers are not in the unemployment rate but are
            in the employment rate denominator.
          </li>
          <li>
            <strong>State-level data for one year.</strong>
            {" "}
            The {REPORT.acsYear} ACS was released on October 29, 2026, and the {REPORT.acsYear + 1} estimates are
            expected in fall {REPORT.acsYear + 2}. We will update the report after that release.
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsAttainment,
          REPORT_SOURCES.acsEarnings,
          REPORT_SOURCES.acsEmployment,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.fsaRates,
        ]}
        checked="December 2026"
        note={`The estimates and margins of error for tables B15003, B20004, and B23006 were read from the Census Bureau's ACS 1-year Summary File on December 1, 2026. The Census API requires a key, so the Summary File was used instead. Tie-out checks in the data module verify that attainment counts sum to the population 25 and over, B23006 labor-force parts reconcile, and state rows sum to the U.S. row for every line used here.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (premiums, shares, margins of error, rankings) are licensed
          under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-600 underline"
          >
            CC BY 4.0
          </a>
          : you may copy, chart, and republish them, including commercially, with a link back to this
          page. The Census Bureau inputs are public domain.
        </p>
        <p className="mt-3 rounded-lg bg-ink-50 p-3 text-xs leading-relaxed text-ink-700">{citation}</p>
        <p className="mt-3 text-sm text-ink-600">
          Writing about this data? The{" "}
          <Link href="/reports/press" className="text-brand-600 underline">
            press page
          </Link>{" "}
          has a citation for every report, the data dictionary of each CSV, and the limits of the data.
        </p>
        <p className="mt-3 text-sm text-ink-600">
          Want a calculator on your site?{" "}
          <Link href="/embed#student-loan" className="text-brand-600 underline">
            Embed the student loan calculator for free
          </Link>
          .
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/calculators/student-loan",
              label: "Student Loan Calculator",
              note: `Try ${usd0(REPORT.loanBalance)} at ${REPORT.loanRatePct}% or your own balance`,
            },
            {
              href: "/calculators/roi",
              label: "ROI Calculator",
              note: "Tuition and aid against years of higher pay",
            },
            {
              href: "/calculators/salary-to-hourly",
              label: "Salary to Hourly Calculator",
              note: "Compare degree-level salary offers",
            },
            {
              href: "/calculators/emergency-fund",
              label: "Emergency Fund Calculator",
              note: "Cash buffer while repaying loans",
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
          <Link href="/guides/student-loan-repayment-strategies" className={linkClass}>
            student loan repayment strategies
          </Link>
          ,{" "}
          <Link href="/guides/emergency-fund-where-to-keep" className={linkClass}>
            emergency fund where to keep
          </Link>
          ,{" "}
          <Link href="/calculators/budget-50-30-20" className={linkClass}>
            50/30/20 budget calculator
          </Link>
          , and{" "}
          <Link href="/reports/commute-time-by-state" className={linkClass}>
            commute time by state
          </Link>
          .
        </p>
      </section>
    </div>
  );
}