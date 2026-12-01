import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateInvestmentTable } from "@/components/StateInvestmentTable";
import {
  CSV_HEADER,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  balanceAtYield,
  correlation,
  count0,
  millions,
  pct1,
  usd0,
  type InvestmentResult,
} from "@/lib/reports/investment-income-by-state";
import { STATE_RESULTS as RETIREMENT_RESULTS, US_RESULT as RETIREMENT_US } from "@/lib/reports/retirement-income-by-state";
import { STATE_RESULTS as MORTGAGE_FREE_RESULTS } from "@/lib/reports/mortgage-free-homeowners-by-state";
import { STATE_RESULTS as SIX_FIGURE_RESULTS } from "@/lib/reports/six-figure-households-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Investment Income by State: Interest, Dividends";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = InvestmentResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));

// ---- Derived facts used in the copy (all computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;

const byPerHh = STATE_RESULTS;
const perHhHigh = byPerHh[0];
const perHhLow = byPerHh[total - 1];
const perHhTop = byPerHh.slice(0, 5);
const perHhBottom = byPerHh.slice(-4).reverse();
const aboveUsPerHh = STATE_RESULTS.filter((r) => r.invPerHh.value > us.invPerHh.value).length;
const perHhRatio = perHhHigh.invPerHh.value / perHhLow.invPerHh.value;

const byShare = sortedBy((r) => r.invShare.pct);
const shareHigh = byShare[0];
const shareLow = byShare[total - 1];
const shareTop = byShare.slice(0, 5);
const shareBottom = byShare.slice(-4).reverse();

const byMean = sortedBy((r) => r.invMean.value);
const meanHigh = byMean[0];
const meanLow = byMean[total - 1];
const meanTop = byMean.slice(0, 5);
const meanBottom = byMean.slice(-4).reverse();

const byIncomeShare = sortedBy((r) => r.incomeShare.pct);
const incomeShareHigh = byIncomeShare[0];
const incomeShareLow = byIncomeShare[total - 1];
const incomeShareTop = byIncomeShare.slice(0, 5);
const incomeShareBottom = byIncomeShare.slice(-4).reverse();

const moeMax = sortedBy((r) => r.invPerHh.moe / r.invPerHh.value)[0];
const moeMaxRelPct = (moeMax.invPerHh.moe / moeMax.invPerHh.value) * 100;

const ak = STATE_RESULTS.find((r) => r.abbr === "AK")!;

// National Social Security and retirement income as a share of aggregate household income (B19065, B19069 over B19025), for comparison
const usSsOfIncome = (RETIREMENT_US.ssAgg / us.incAgg) * 100;
const usRetOfIncome = (RETIREMENT_US.retAgg / us.incAgg) * 100;

const corrPerHhIncome = correlation(
  STATE_RESULTS.map((r) => r.invPerHh.value),
  STATE_RESULTS.map((r) => r.income),
);
const corrShareIncome = correlation(
  STATE_RESULTS.map((r) => r.invShare.pct),
  STATE_RESULTS.map((r) => r.income),
);
const withoutAk = STATE_RESULTS.filter((r) => r.abbr !== "AK");
const corrShareIncomeNoAk = correlation(
  withoutAk.map((r) => r.invShare.pct),
  withoutAk.map((r) => r.income),
);

const corrInvShareSs = correlation(
  STATE_RESULTS.map((r) => r.invShare.pct),
  STATE_RESULTS.map((r) => RETIREMENT_RESULTS.find((s) => s.abbr === r.abbr)!.ssShare.pct),
);
const corrInvShareNoMort = correlation(
  STATE_RESULTS.map((r) => r.invShare.pct),
  STATE_RESULTS.map((r) => MORTGAGE_FREE_RESULTS.find((s) => s.abbr === r.abbr)!.noMortShare.pct),
);
const corrInvShareH100 = correlation(
  STATE_RESULTS.map((r) => r.invShare.pct),
  STATE_RESULTS.map((r) => SIX_FIGURE_RESULTS.find((s) => s.abbr === r.abbr)!.h100Share.pct),
);

// The copy below describes Alaska, ranking extremes, and several correlations; fail the build if a data refresh changes any of that.
if (
  shareHigh.abbr !== "AK" ||
  meanLow.abbr !== "AK" ||
  perHhHigh.abbr !== "DC" ||
  perHhLow.abbr !== "WV" ||
  corrPerHhIncome < 0.72 ||
  corrPerHhIncome >= 0.82 ||
  corrShareIncome < 0.58 ||
  corrShareIncome >= 0.65 ||
  corrShareIncomeNoAk < 0.74 ||
  corrInvShareSs >= -0.1 ||
  corrInvShareNoMort >= -0.1 ||
  corrInvShareH100 < 0.58
) {
  throw new Error(
    "The investment-income findings no longer match the data. Rewrite the Alaska, ranking, and correlation findings.",
  );
}

const yieldRows = [
  { yieldPct: 3, label: "3% yield" },
  { yieldPct: 4, label: "4% yield" },
  { yieldPct: 5, label: "5% yield" },
].map((row) => ({
  ...row,
  perHhBalance: balanceAtYield(us.invPerHh.value, row.yieldPct),
  meanBalance: balanceAtYield(us.invMean.value, row.yieldPct),
}));

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  invPerHh: r.invPerHh.value,
  invPerHhMoe: r.invPerHh.moe,
  invShare: r.invShare.pct,
  invShareMoe: r.invShare.moe,
  invMean: r.invMean.value,
  incomeShare: r.incomeShare.pct,
  income: r.income,
}));

const exampleClauses: { r: Result; text: string }[] = [
  { r: perHhHigh, text: "the most investment income per household" },
  { r: perHhLow, text: "the least" },
  { r: shareHigh, text: "the largest share of households with this income" },
  { r: meanHigh, text: "the highest mean among recipient households" },
  { r: meanLow, text: "the lowest mean among recipient households" },
  { r: incomeShareHigh, text: "the largest share of aggregate household income from this source" },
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

const findings: { lead: string; body: string }[] = [
  {
    lead: `${pct1(us.invShare.pct)} of U.S. households (${millions(us.inv)} of ${millions(us.hh)}) report interest, dividends, or net rental income, and the mean among them is ${usd0(us.invMean.value)} a year.`,
    body: `Spread across every household, that income averages ${usd0(us.invPerHh.value)} a year and is ${pct1(us.incomeShare.pct)} of aggregate household income. At a what-if ${REPORT.yieldPct}% yield, the national per-household figure implies about ${usd0(us.balancePerHh.value)} behind it. The ranking uses per-household dollars, which combine how many households report the income with how much they report.`,
  },
  {
    lead: `Investment income per household runs from ${usd0(perHhLow.invPerHh.value)} in ${short(perHhLow)} to ${usd0(perHhHigh.invPerHh.value)} in ${short(perHhHigh)}, ${perHhRatio.toFixed(2)} times apart.`,
    body: `${longList(perHhTop.map((r) => `${short(r)} (${usd0(r.invPerHh.value)})`))} are the five highest, and the lowest four are ${longList(perHhBottom.map((r) => `${short(r)} (${usd0(r.invPerHh.value)})`))}. The U.S. figure is ${usd0(us.invPerHh.value)}, and ${aboveUsPerHh} of ${total} places are above it.`,
  },
  {
    lead: `${short(ak)} is an outlier: the highest share of households with this income and the lowest mean among the households that report it.`,
    body: `${pct1(ak.invShare.pct)} of its households report this income, against ${pct1(shareLow.invShare.pct)} in ${short(shareLow)} at the bottom of the range. Recipient households there average only ${usd0(ak.invMean.value)}, the lowest of all ${total} places. Alaska pays residents a Permanent Fund Dividend that the IRS treats as taxable income (Schedule 1, line 8g), not as a stock dividend; the ACS asks one combined line and does not name the PFD, so the tables cannot prove the cause, but the pattern fits many small payments rather than large portfolios.`,
  },
  {
    lead: `The mean for recipient households is not the typical check: a few very large amounts pull the average up.`,
    body: `Nationally the mean is ${usd0(us.invMean.value)} among the ${millions(us.inv)} reporting households, but the tables publish no median. The highest means are in ${longList(meanTop.map((r) => `${short(r)} (${usd0(r.invMean.value)})`))}; ${short(meanLow)} is lowest at ${usd0(meanLow.invMean.value)}, followed by ${longList(meanBottom.slice(1).map((r) => `${short(r)} (${usd0(r.invMean.value)})`))}.`,
  },
  {
    lead: `The share of households with this income runs from ${pct1(shareLow.invShare.pct)} in ${short(shareLow)} to ${pct1(shareHigh.invShare.pct)} in ${short(shareHigh)} (again an Alaska outlier).`,
    body: `After ${short(ak)}, the highest shares are ${longList(shareTop.slice(1).map((r) => `${short(r)} (${pct1(r.invShare.pct)})`))}. The lowest cluster is ${longList(shareBottom.map((r) => `${short(r)} (${pct1(r.invShare.pct)})`))}. Across the ${total} places the correlation of this share with median household income is ${corrShareIncome.toFixed(2)}; without Alaska it is ${corrShareIncomeNoAk.toFixed(2)}.`,
  },
  {
    lead: `As a slice of all household income, this line is largest in ${short(incomeShareHigh)} (${pct1(incomeShareHigh.incomeShare.pct)}) and smallest in ${short(incomeShareLow)} (${pct1(incomeShareLow.incomeShare.pct)}).`,
    body: `Nationally it is ${pct1(us.incomeShare.pct)}. The top five are ${longList(incomeShareTop.map((r) => `${short(r)} (${pct1(r.incomeShare.pct)})`))}, and the bottom four are ${longList(incomeShareBottom.map((r) => `${short(r)} (${pct1(r.incomeShare.pct)})`))}. ${short(ak)} shows how the measures differ: it is first on the share of households with the income but ranks ${ak.rank} of ${total} on dollars per household.`,
  },
  {
    lead: `Higher median household income tends to go with more investment income per household and with a larger share of households that report it.`,
    body: `The correlation of per-household investment income with median household income is ${corrPerHhIncome.toFixed(2)} across the ${total} places. It is an association, not proof of cause. Across the same places, the share with this income has a correlation of ${corrInvShareH100.toFixed(2)} with the share of households earning $100,000 or more (from the six-figure households report), ${corrInvShareNoMort.toFixed(2)} with the share of owners with no mortgage (mortgage-free homeowners report), and ${corrInvShareSs.toFixed(2)} with the share of households on Social Security (retirement income report).`,
  },
  {
    lead: `The tables measure income in the past 12 months, not balances, capital gains, or growth inside retirement accounts.`,
    body: `They cannot say how much is interest and how much is rent, or how much of a rental income was offset by expenses. State rankings describe who reports dollars on this line and how large those dollars are in the aggregate, not how many brokerage accounts a state holds.`,
  },
];

const faqs = [
  {
    question: "What share of U.S. households have investment income?",
    answer: `${pct1(us.invShare.pct)} of households (${millions(us.inv)} of ${millions(us.hh)}) reported interest, dividends, or net rental income in the ${REPORT.acsYear} American Community Survey. The share runs from ${pct1(shareLow.invShare.pct)} in ${short(shareLow)} to ${pct1(shareHigh.invShare.pct)} in ${short(shareHigh)}; Alaska's ${pct1(ak.invShare.pct)} is an outlier. Margins of error are in the CSV.`,
  },
  {
    question: "Which state has the most investment income per household?",
    answer: `${short(perHhHigh)} ranks first at ${usd0(perHhHigh.invPerHh.value)} per household, counting households with none. ${longList(perHhTop.slice(1, 4).map((r) => `${short(r)} (${usd0(r.invPerHh.value)})`))} follow. ${short(perHhLow)} is lowest at ${usd0(perHhLow.invPerHh.value)}. The U.S. average is ${usd0(us.invPerHh.value)}.`,
  },
  {
    question: "Why is Alaska so high?",
    answer: `${pct1(ak.invShare.pct)} of Alaska households report this income, ${(ak.invShare.pct / us.invShare.pct).toFixed(1)} times the U.S. share of ${pct1(us.invShare.pct)}, but recipient households average only ${usd0(ak.invMean.value)}, the lowest mean of any state. The likely explanation is Alaska's Permanent Fund Dividend, which the IRS taxes as other income, not as a stock dividend. The ACS does not ask about the PFD separately, so the tables cannot prove that link.`,
  },
  {
    question: "How much investment income does the average household with it have?",
    answer: `Among the ${millions(us.inv)} U.S. households that report this income, the mean is ${usd0(us.invMean.value)} a year in the ${REPORT.acsYear} ACS. That mean is pulled up by very large amounts; the survey publishes no median. ${short(meanHigh)} is highest at ${usd0(meanHigh.invMean.value)}; ${short(meanLow)} is lowest at ${usd0(meanLow.invMean.value)}.`,
  },
  {
    question: `How big a portfolio does that imply at ${REPORT.yieldPct}%?`,
    answer: `That is a what-if, not a measurement. At ${REPORT.yieldPct}% a year, the national mean income of ${usd0(us.invMean.value)} would match about ${usd0(balanceAtYield(us.invMean.value, REPORT.yieldPct))}, and the national ${usd0(us.invPerHh.value)} per household (counting households with none) would match about ${usd0(us.balancePerHh.value)}. Actual yields and account sizes vary; the ACS asks about income only.`,
  },
  {
    question: "Is rental income included?",
    answer: `Yes. The survey line covers interest, dividends, net rental income (after expenses, which can be a loss), royalty income, and income from estates and trusts. Capital gains from selling stock or a home are not included, and money that stays inside a 401(k), IRA, or pension is not counted until it is paid out.`,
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

const description = `Interest, dividends, and net rental income in 50 states and DC: ${pct1(us.invShare.pct)} of U.S. households earn it, averaging ${usd0(us.invPerHh.value)} per household. ACS ${REPORT.acsYear}, free CSV.`;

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
    description: `Share of households with interest, dividends, or net rental income, mean income among recipient households, investment income per household, share of aggregate household income, implied balance at an assumed yield, and median household income, with margins of error, for the 50 states, the District of Columbia, and the United States.`,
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
      "investment income by state",
      "percentage of households with dividend income by state",
      "interest dividends and rental income by state",
      "rental income by state",
      "dividend income by state",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsInvestment.href,
      REPORT_SOURCES.acsInvestmentAggregate.href,
      REPORT_SOURCES.acsAggregateIncome.href,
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
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

const thClass = "px-3 py-2.5 text-right font-semibold";
const linkClass = "text-brand-600 underline";

export default function InvestmentIncomeByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Investment Income by State", href: REPORT.path },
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
        <span className="text-ink-700">Investment Income by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B19054, B19064, B19025, B19013`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, `}
          <strong>{`${pct1(us.invShare.pct)} of U.S. households`}</strong>
          {` (${millions(us.inv)} of ${millions(us.hh)}) report interest, dividends, or net rental income. The mean among them is `}
          <strong>{usd0(us.invMean.value)}</strong>
          {` a year, which is `}
          <strong>{usd0(us.invPerHh.value)}</strong>
          {` per household when households with none are included. Investment income per household runs from ${usd0(perHhLow.invPerHh.value)} in ${short(perHhLow)} to ${usd0(perHhHigh.invPerHh.value)} in ${short(perHhHigh)}. Alaska reports `}
          <strong>{pct1(ak.invShare.pct)}</strong>
          {` of households with this income, far above the next state.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Households with the income",
            value: pct1(us.invShare.pct),
            note: `${millions(us.inv)} of ${millions(us.hh)} households. ${short(shareHigh)} ${pct1(shareHigh.invShare.pct)} to ${short(shareLow)} ${pct1(shareLow.invShare.pct)}`,
          },
          {
            label: "Mean per recipient household",
            value: usd0(us.invMean.value),
            note: `${short(meanHigh)} ${usd0(meanHigh.invMean.value)} to ${short(meanLow)} ${usd0(meanLow.invMean.value)}`,
          },
          {
            label: "Per household (all households)",
            value: usd0(us.invPerHh.value),
            note: `${short(perHhHigh)} ${usd0(perHhHigh.invPerHh.value)} to ${short(perHhLow)} ${usd0(perHhLow.invPerHh.value)}`,
          },
          {
            label: "Share of household income",
            value: pct1(us.incomeShare.pct),
            note: `${short(incomeShareHigh)} ${pct1(incomeShareHigh.incomeShare.pct)} to ${short(incomeShareLow)} ${pct1(incomeShareLow.incomeShare.pct)}`,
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
              <strong>{f.lead}</strong>
              {" "}
              {f.body}
            </li>
          ))}
        </ul>

        <h2>What the income implies</h2>
        <p>
          {`The ACS asks about dollars received, not account balances. Dividing the national figures by an assumed yield shows the money that would produce the same income if it were invested at a steady rate. At ${REPORT.yieldPct}%, the per-household income of ${usd0(us.invPerHh.value)} matches about ${usd0(us.balancePerHh.value)}; use the `}
          <Link href="/calculators/dividend" className={linkClass}>
            dividend calculator
          </Link>
          {" "}
          for a stock's yield or the{" "}
          <Link href="/calculators/compound-interest" className={linkClass}>
            compound interest calculator
          </Link>
          {" "}
          to see how contributions grow into that size over time.
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Assumed yield (what-if)
              </th>
              <th scope="col" className={thClass}>
                Balance behind U.S. per-household income
              </th>
              <th scope="col" className={thClass}>
                Balance behind U.S. mean per recipient household
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {yieldRows.map((row) => (
              <tr key={row.yieldPct} className={row.yieldPct === REPORT.yieldPct ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{row.label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(row.perHhBalance)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(row.meanBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`Income ÷ yield = implied balance. The shaded row uses the report's default ${REPORT.yieldPct}% assumption. Yields on cash, bonds, and stocks differ; rental property is not a simple yield on a balance.`}
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the most investment income per household. The
          bar is that dollar figure; other columns show how common the income is, the mean among households
          that report it, how large it is relative to all household income, and median household income.
        </p>
        <div className="mt-4">
          <StateInvestmentTable rows={tableRows} usPerHh={us.invPerHh.value} />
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
          {`Each row shows the same measures for the places at the ends of the rankings: ${exampleGroups.map((g) => `${short(g.r)} has ${longList(g.texts)}`).join("; ")}.`}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Place
              </th>
              <th scope="col" className={thClass}>
                Per household
              </th>
              <th scope="col" className={thClass}>
                Households with the income
              </th>
              <th scope="col" className={thClass}>
                Mean per recipient household
              </th>
              <th scope="col" className={thClass}>
                Share of household income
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
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.invPerHh.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.invShare.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.invMean.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{pct1(r.incomeShare.pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.income)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`The shaded row is the national figure. Per household divides aggregate investment income by all households. Means are for households that report the income.`}
      </p>

      <div className="prose mt-10 max-w-none">
        <h2>Using this report</h2>
        <ul>
          <li>
            <strong>Turn income into a yield or a target balance.</strong>
            {" "}
            {`The national mean of ${usd0(us.invMean.value)} among recipient households matches about ${usd0(balanceAtYield(us.invMean.value, REPORT.yieldPct))} at a ${REPORT.yieldPct}% what-if yield. The `}
            <Link href="/calculators/dividend" className={linkClass}>
              dividend calculator
            </Link>
            {" "}
            prices a stock's yield, and the{" "}
            <Link href="/guides/dividend-investing-beginners" className={linkClass}>
              dividend investing for beginners guide
            </Link>
            {" "}
            walks through building income.
          </li>
          <li>
            <strong>Project how savings could reach that income.</strong>
            {" "}
            {`If ${usd0(us.invPerHh.value)} a year is the benchmark, ${usd0(balanceAtYield(us.invPerHh.value, REPORT.yieldPct))} at ${REPORT.yieldPct}% is the matching what-if balance. The `}
            <Link href="/calculators/compound-interest" className={linkClass}>
              compound interest calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/compound-interest-real-examples" className={linkClass}>
              compound interest examples guide
            </Link>
            {" "}
            show growth with regular contributions.
          </li>
          <li>
            <strong>Compare asset income with retirement checks.</strong>
            {" "}
            {`The `}
            <Link href="/reports/retirement-income-by-state" className={linkClass}>
              retirement income by state report
            </Link>
            {" "}
            {`covers Social Security and pension income separately. Nationally Social Security is ${pct1(usSsOfIncome)} and retirement income ${pct1(usRetOfIncome)} of aggregate household income, against ${pct1(us.incomeShare.pct)} for the investment income here. The `}
            <Link href="/calculators/retirement" className={linkClass}>
              retirement calculator
            </Link>
            {" "}
            projects portfolio income alongside spending.
          </li>
          <li>
            <strong>Read wealth signals next to this line.</strong>
            {" "}
            {`States with more six-figure households tend to report more investment income: the correlation of shares is ${corrInvShareH100.toFixed(2)}. The `}
            <Link href="/reports/six-figure-households-by-state" className={linkClass}>
              six-figure households report
            </Link>
            ,{" "}
            <Link href="/reports/mortgage-free-homeowners-by-state" className={linkClass}>
              mortgage-free homeowners report
            </Link>
            , and{" "}
            <Link href="/guides/net-worth-by-age" className={linkClass}>
              net worth by age guide
            </Link>
            {" "}
            add context on housing and savings.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Households with the income</strong>
            {" "}
            (table B19054) are households that reported any interest, dividends, or net rental income in the
            past 12 months. The share is those households divided by all households in the place.
          </li>
          <li>
            <strong>Aggregate investment income</strong>
            {" "}
            (B19064) is the sum of those dollars across reporting households. The mean divides that aggregate
            by the count of reporting households only.
          </li>
          <li>
            <strong>Per household</strong>
            {" "}
            divides the same aggregate by all households, including those with none. That is the ranking
            metric (rank 1 = the highest per-household amount).
          </li>
          <li>
            <strong>Share of household income</strong>
            {" "}
            divides aggregate investment income by aggregate household income from every source (B19025).
          </li>
          <li>
            <strong>Implied balance</strong>
            {" "}
            {`divides per-household income by an assumed yield of ${REPORT.yieldPct}% (income ÷ yield). It is a what-if, not a Census field.`}
          </li>
          <li>
            <strong>Median household income</strong>
            {" "}
            (B19013) is imported from the mortgage affordability report so all state reports use the same
            income figures.
          </li>
          <li>
            <strong>Margins of error</strong>
            {" "}
            are 90% margins from the ACS General Handbook (chapter 8) and are in the CSV.
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>Capital gains are excluded.</strong>
            {" "}
            Selling stock, a mutual fund, or a home at a profit does not appear on this survey line unless it
            is paid as interest, dividends, or rent.
          </li>
          <li>
            <strong>Growth inside retirement accounts is not income here.</strong>
            {" "}
            Dividends and interest that stay inside a 401(k), IRA, or pension are not counted until they are
            distributed to the household.
          </li>
          <li>
            <strong>The line mixes several sources.</strong>
            {" "}
            Interest, dividends, net rental income (after expenses, which can be a loss), royalties, and income
            from estates and trusts are one response. The tables cannot separate landlords from bond holders or
            count "investors."
          </li>
          <li>
            <strong>Survey answers on asset income can be incomplete.</strong>
            {" "}
            Respondents may forget small 1099 amounts or round them; the report applies no correction
            factor.
          </li>
          <li>
            <strong>Figures are per household, not per person.</strong>
            {" "}
            A married couple with one brokerage account is one household with one answer.
          </li>
          <li>
            <strong>One-year estimates have margins of error.</strong>
            {" "}
            {`The largest relative margin on per-household investment income is about ±${moeMaxRelPct.toFixed(1)}% of the estimate in ${short(moeMax)} (±${usd0(moeMax.invPerHh.moe)} on ${usd0(moeMax.invPerHh.value)}). Smaller states tend to have wider margins.`}
          </li>
          <li>
            <strong>No balances are measured.</strong>
            {" "}
            Implied balances use a single yield assumption; the ACS does not ask for portfolio size.
          </li>
          <li>
            <strong>Alaska's Permanent Fund Dividend.</strong>
            {" "}
            {`The IRS treats the PFD as taxable income, not as a stock dividend, and the ACS does not name it. ${pct1(ak.invShare.pct)} with a mean of ${usd0(ak.invMean.value)} is consistent with many small payments but cannot be attributed to the PFD from these tables alone.`}
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsInvestment,
          REPORT_SOURCES.acsInvestmentAggregate,
          REPORT_SOURCES.acsAggregateIncome,
          REPORT_SOURCES.acsIncome,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.irsPermanentFundDividend,
        ]}
        checked="December 2026"
        note={`The estimates and margins of error for tables B19054, B19064, and B19025 were read from the Census Bureau's ACS 1-year Summary File on December 1, 2026. The Census API requires a key, so the Summary File was used instead. In all ${total + 1} places households with plus without the income equal the household total. The 51 state and DC rows add up exactly to the U.S. row for household counts and for households with the income; the two dollar aggregates add up to within $100 of the U.S. row because the Census Bureau rounds each published aggregate to a multiple of $100.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (shares, ratios, margins of error, rankings) are licensed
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
          <Link href="/embed#compound-interest" className="text-brand-600 underline">
            Embed the compound interest calculator for free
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
              href: "/calculators/dividend",
              label: "Dividend Calculator",
              note: `What ${usd0(us.invMean.value / 12)} a month implies at different yields`,
            },
            {
              href: "/calculators/compound-interest",
              label: "Compound Interest Calculator",
              note: `Grow savings toward ${usd0(balanceAtYield(us.invPerHh.value, REPORT.yieldPct))}`,
            },
            {
              href: "/calculators/investment-return",
              label: "Investment Return Calculator",
              note: `Test whether ${REPORT.yieldPct}% income on a portfolio is realistic`,
            },
            {
              href: "/calculators/savings-goal",
              label: "Savings Goal Calculator",
              note: `Monthly savings to reach ${usd0(balanceAtYield(us.invMean.value, REPORT.yieldPct))}`,
            },
            {
              href: "/calculators/roi",
              label: "ROI Calculator",
              note: "Annualized return on a lump sum or contribution plan",
            },
            {
              href: "/calculators/retirement",
              label: "Retirement Calculator",
              note: `Pair ${usd0(us.invPerHh.value)} of asset income with Social Security`,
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
          <Link href="/reports/retirement-income-by-state" className={linkClass}>
            retirement income by state
          </Link>
          ,{" "}
          <Link href="/reports/property-tax-by-state" className={linkClass}>
            property tax by state
          </Link>
          ,{" "}
          <Link href="/reports/self-employment-by-state" className={linkClass}>
            self-employment by state
          </Link>
          , and guides{" "}
          <Link href="/guides/how-to-start-investing-1000" className={linkClass}>
            how to start investing with $1,000
          </Link>
          ,{" "}
          <Link href="/guides/high-yield-savings-vs-cd" className={linkClass}>
            high-yield savings vs. CD
          </Link>
          , and{" "}
          <Link href="/guides/net-worth-by-age" className={linkClass}>
            net worth by age
          </Link>
          .
        </p>
      </section>
    </div>
  );
}