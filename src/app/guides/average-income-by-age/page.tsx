import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Image from "next/image";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { RelatedGuides } from "@/components/RelatedGuides";
import { Sources } from "@/components/Sources";
import {
  AFFORDABILITY_PINNED,
  AGE,
  AGE_GROUPS,
  BRACKETS,
  REPORT as IA_REPORT,
  REPORT_SOURCES as IA_SOURCES,
  STATE_RESULTS,
  US_AGE_ROW,
  US_RESULT,
  millions,
  pct1,
  usShareBelow,
  usd0,
} from "@/lib/reports/income-by-age-by-state";
import { site } from "@/lib/site";

const slug = "average-income-by-age";
const h1 = "Average Income by Age: What Households Earn and Where Yours Stands";
const metadataTitle = "Average Income by Age: Where You Stand (2026)";
const datePublished = "2026-12-09";
const dateModified = "2026-12-09";

/** The case study: two earners in their mid-thirties. */
const PRIYA = 64_000;
const MARCUS = 36_000;
const HOUSEHOLD = PRIYA + MARCUS;
const HOME_STATE = "CO";
const MOVE_STATE = "OH";
const COMPARE_STATES = ["TX", "MS"] as const;
const PERCENTILE_INCOMES = [50_000, 75_000, 100_000, 150_000, 200_000];

const ORDINALS = new Intl.PluralRules("en-US", { type: "ordinal" });
const SUFFIX: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
const ordinal = (n: number) => `${n}${SUFFIX[ORDINALS.select(n)]}`;

const us = US_RESULT;
const MID = AGE.from25to44;
const LATE = AGE.from45to64;
const OLD = AGE.over65;
const YOUNG = AGE.under25;

const stateRow = (abbr: string) => {
  const r = STATE_RESULTS.find((s) => s.abbr === abbr);
  if (!r) throw new Error(`average-income-by-age: no row for ${abbr}`);
  return r;
};

/** Share of households in an age group with income below an amount that is an edge between two published brackets. */
const shareBelow = (row: { br: number[][]; ageHh: number[] }, age: number, income: number) => {
  let below = 0;
  BRACKETS.forEach((b, i) => {
    if (income >= b.upper) below += row.br[age][i];
  });
  return (below / row.ageHh[age]) * 100;
};
const countBelow = (row: { br: number[][] }, age: number, income: number) => {
  let below = 0;
  BRACKETS.forEach((b, i) => {
    if (income >= b.upper) below += row.br[age][i];
  });
  return below;
};

const median = (r: { ages: typeof us.ages }, age: number) => r.ages[age].median.value;
const shortName = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

const home = stateRow(HOME_STATE);
const move = stateRow(MOVE_STATE);
const homeBelow = shareBelow(home, MID, HOUSEHOLD);
const moveBelow = shareBelow(move, MID, HOUSEHOLD);
const usBelow = shareBelow(US_AGE_ROW, MID, HOUSEHOLD);
const usBelowLate = shareBelow(US_AGE_ROW, LATE, HOUSEHOLD);
const homeBelowLate = shareBelow(home, LATE, HOUSEHOLD);
const homePayShare = ((home.payment * 12) / HOUSEHOLD) * 100;
const movePayShare = ((move.payment * 12) / HOUSEHOLD) * 100;
const usPayShare = ((us.payment * 12) / HOUSEHOLD) * 100;
const belowCount = countBelow(US_AGE_ROW, MID, HOUSEHOLD);
const midHouseholds = US_AGE_ROW.ageHh[MID];

const vsMid = (HOUSEHOLD / median(us, MID) - 1) * 100;
const vsLate = (HOUSEHOLD / median(us, LATE) - 1) * 100;
const riseNeeded = (median(us, LATE) / HOUSEHOLD - 1) * 100;
const savingsAtHousehold = (HOUSEHOLD * IA_REPORT.savingsPct) / 100 / 12;
const homeSavings = home.savings.value;
const percentileRows = PERCENTILE_INCOMES.map((income) => ({
  income,
  shares: AGE_GROUPS.map((_, a) => usShareBelow(a, income)),
}));
const at150k = percentileRows[3].shares;
const at200k = percentileRows[4].shares;

const compareRows = [
  { label: "United States", row: us },
  { label: home.name, row: home },
  ...COMPARE_STATES.map((abbr) => ({ label: stateRow(abbr).name, row: stateRow(abbr) })),
  { label: move.name, row: move },
].map(({ label, row }) => ({
  label,
  median: median(row, MID),
  below: shareBelow(row, MID, HOUSEHOLD),
  payment: row.payment,
  payShare: ((row.payment * 12) / HOUSEHOLD) * 100,
}));

if (
  Math.abs(usBelow - usShareBelow(MID, HOUSEHOLD)) > 1e-9 ||
  HOUSEHOLD !== 100_000 ||
  usBelow < 51 ||
  usBelow > 53 ||
  usBelowLate < 47 ||
  usBelowLate > 49 ||
  homeBelow >= usBelow ||
  moveBelow <= usBelow ||
  homeBelow < 43 ||
  homeBelow > 45 ||
  moveBelow < 56 ||
  moveBelow > 58 ||
  homePayShare < 39 ||
  homePayShare > 42 ||
  movePayShare < 19 ||
  movePayShare > 21 ||
  home.rank !== 8 ||
  move.rank !== 40 ||
  median(us, LATE) <= median(us, MID) ||
  median(us, MID) <= median(us, OLD) ||
  median(us, OLD) <= median(us, YOUNG) ||
  vsMid <= 0 ||
  vsLate >= 0 ||
  at150k[MID] < 72 ||
  at150k[MID] > 73.5 ||
  at200k[MID] < 84 ||
  at200k[MID] > 85 ||
  AFFORDABILITY_PINNED.downPaymentPct !== 20 ||
  IA_REPORT.savingsPct !== 20
) {
  throw new Error("average-income-by-age: the data no longer supports the claims made in the guide text");
}

const description = `Average income by age: the median U.S. household earns ${usd0(median(us, MID))} at 25 to 44 and ${usd0(median(us, LATE))} at 45 to 64. See where $100,000 ranks by age and state.`;

export const metadata: Metadata = {
  title: metadataTitle,
  description,
  keywords: [
    "average income by age",
    "median household income by age",
    "average household income by age group",
    "what is a good income for my age",
    "income percentile by age",
    "household income by age by state",
  ],
  openGraph: {
    title: `${metadataTitle} | ${site.name}`,
    description,
    type: "article",
    publishedTime: datePublished,
    modifiedTime: dateModified,
  },
};

const faqs = [
  {
    question: "What is the average income by age in the United States?",
    answer: `The Census Bureau publishes the median, not the average. In the ${IA_REPORT.acsYear} American Community Survey the median household income is ${usd0(median(us, YOUNG))} when the householder is under 25, ${usd0(median(us, MID))} at 25 to 44, ${usd0(median(us, LATE))} at 45 to 64, and ${usd0(median(us, OLD))} at 65 and over, against ${usd0(us.income)} for all households. The median is the middle household: half earn less and half earn more. The mean would be higher, because a small number of very large incomes pull it up.`,
  },
  {
    question: "What is a good household income at 30?",
    answer: `A household where the householder is 25 to 44 is at the national median with ${usd0(median(us, MID))}. Income of $100,000 is higher than ${pct1(usBelow)} of those households, $150,000 is higher than ${pct1(at150k[MID])}, and $200,000 is higher than ${pct1(at200k[MID])}. Household income adds up everyone in the home, so a couple with two earners is compared with single earners. What counts as good also depends on the state: the 25-to-44 median runs from ${usd0(median(STATE_RESULTS[STATE_RESULTS.length - 1], MID))} in ${STATE_RESULTS[STATE_RESULTS.length - 1].name} to ${usd0(median(STATE_RESULTS[0], MID))} in ${shortName(STATE_RESULTS[0])}.`,
  },
  {
    question: "Is $100,000 a good household income in your 40s?",
    answer: `It is near the middle. At 45 to 64 the median household income is ${usd0(median(us, LATE))}, so $100,000 is ${Math.abs(vsLate).toFixed(1)}% below it, and the household is higher than ${pct1(usBelowLate)} of households in that age group. The same $100,000 puts a household at ${pct1(usBelow)} among those 25 to 44, because incomes rise as people move into their late 40s and 50s. Housing costs matter as much as rank: in ${home.name} the payment on the median home is ${pct1(homePayShare)} of $100,000, against ${pct1(movePayShare)} in ${move.name}.`,
  },
  {
    question: "Why is household income lower after 65?",
    answer: `The 65-and-over median of ${usd0(median(us, OLD))} is ${pct1(us.seniorOverLate.value * 100)} of the 45-to-64 median. Many of these households have stopped working and live on Social Security, pensions, and savings, and some have only one adult. The group also mixes people who still work with households in their eighties. Income is not wealth: an older household can have a modest income and a large home or retirement account. The retirement income by state report looks at Social Security and retirement income in detail.`,
  },
  {
    question: "Is the median the same as the average?",
    answer: `No. The median is the middle value; the average (mean) adds every income and divides by the number of households. Because a few households earn millions, the mean is higher than the median, and it moves more when a handful of high earners change. The Census Bureau reports both, but the median describes a typical household better, which is why this guide and our income by age report use it.`,
  },
];

const tdClass = "px-4 py-3 text-ink-800";
const tdRight = "px-4 py-3 text-right text-ink-800";
const thClass = "px-4 py-3 text-left font-semibold text-ink-700";
const thRight = "px-4 py-3 text-right font-semibold text-ink-700";
const linkClass = "text-brand-600 hover:text-brand-800 font-medium";
const ctaPrimary =
  "inline-block rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700";
const ctaSecondary =
  "inline-block rounded-lg border border-brand-300 bg-white px-5 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50";

export default function AverageIncomeByAgeGuide() {
  return (
    <>
      <FaqJsonLd faqs={faqs} />
      <ArticleJsonLd
        title={h1}
        description={description}
        slug={slug}
        datePublished={datePublished}
        dateModified={dateModified}
        image="/images/guides/average-income-by-age.webp"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Guides", href: "/guides" },
          { name: "Average Income by Age", href: `/guides/${slug}` },
        ]}
      />
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header>
          <p className="text-sm font-medium text-brand-600">
            <Link href="/guides" className="hover:underline">
              Guides
            </Link>{" "}
            / Pay & Career
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight text-ink-900 sm:text-4xl">{h1}</h1>
          <p className="mt-4 text-lg text-ink-600">
            {`Priya is 34 and earns ${usd0(PRIYA)}. Her husband Marcus is 36 and earns ${usd0(MARCUS)}. Together that is ${usd0(HOUSEHOLD)} before taxes, and they live in ${home.name}. Marcus's brother in ${move.name} says that is a great income. Priya's coworker in ${home.name} says it barely covers a mortgage. They are both right, and the Census data show why: whether ${usd0(HOUSEHOLD)} is high depends on the age of the household and on the state, and the two answers can point in opposite directions. This guide uses the ${IA_REPORT.acsYear} American Community Survey to show what households earn at each age, how to find the percentile of your own household within your age group, and how to test the answer against the cost of housing where you live.`}
          </p>
          <p className="mt-2 text-sm text-ink-500">Last updated: December 2026</p>
          <AuthorByline />
        </header>

        <div className="rounded-lg border-l-4 border-brand-500 bg-brand-50 p-4 my-6">
          <p className="font-semibold text-ink-800">TL;DR</p>
          <p className="mt-1 text-ink-700">
            {`The Census Bureau publishes median household income by the age of the householder: ${usd0(median(us, YOUNG))} under 25, ${usd0(median(us, MID))} at 25 to 44, ${usd0(median(us, LATE))} at 45 to 64, and ${usd0(median(us, OLD))} at 65 and over. Income peaks in the 45-to-64 group, so the same paycheck ranks lower as you age: ${usd0(HOUSEHOLD)} is higher than ${pct1(usBelow)} of households 25 to 44 but ${pct1(usBelowLate)} of households 45 to 64. State changes the answer too. Priya and Marcus are at the ${ordinal(Math.round(homeBelow))} percentile for their age in ${home.name} and the ${ordinal(Math.round(moveBelow))} in ${move.name}, and the payment on the median home takes ${pct1(homePayShare)} of their income in ${home.name} against ${pct1(movePayShare)} in ${move.name}.`}
          </p>
        </div>

        <figure className="mt-10">
          <Image
            src="/images/guides/average-income-by-age.webp"
            alt={`Bar chart of median household income by age of householder: ${usd0(median(us, YOUNG))} under 25, ${usd0(median(us, MID))} at 25 to 44, ${usd0(median(us, LATE))} at 45 to 64 and ${usd0(median(us, OLD))} at 65 and over, with the all-ages median of ${usd0(us.income)}`}
            width={1200}
            height={797}
            className="rounded-lg border border-ink-200"
          />
          <figcaption className="mt-2 text-center text-sm text-ink-500">
            {`Median household income by age of householder, United States (Census Bureau, ${IA_REPORT.acsYear} American Community Survey 1-year estimates)`}
          </figcaption>
        </figure>

        <section className="prose mt-10 max-w-none">
          <h2>Average or Median? What the Census Counts</h2>
          <p>
            {`Searches for average income by age usually want the middle of the pack, and the Census Bureau's measure of that is the median: line up every household from lowest to highest income and take the one in the middle. The median is the right benchmark because a few very high incomes inflate the mean (the average) without changing what a typical household earns. Three details matter for reading the numbers.`}
          </p>
          <ul>
            <li>
              <strong>The unit is the household, not the person.</strong>
              {` Household income adds up the income of everyone 15 or older in the home, so a couple with two earners is compared with single earners. Individual earnings are lower; the `}
              <Link href="/guides/is-100k-a-good-salary" className={linkClass}>
                is $100K a good salary guide
              </Link>
              {` covers those.`}
            </li>
            <li>
              <strong>The age is the householder's.</strong>
              {` The householder is the person who owns or rents the home. A household is placed in the age group of that person, whatever the ages of the others in the home.`}
            </li>
            <li>
              <strong>Income is before taxes</strong>
              {` and counts wages, self-employment income, Social Security, retirement income, interest, and other cash income. It excludes capital gains and noncash benefits, so it is a measure of income, not wealth.`}
            </li>
          </ul>
          <p className="mt-4">
            {`The survey counted ${millions(us.hh)} U.S. households in ${IA_REPORT.acsYear}. Their median income was ${usd0(us.income)}, and the table below splits them by the age of the householder.`}
          </p>

          <h2>Median Household Income by Age of Householder</h2>
          <div className="overflow-x-auto my-6">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-ink-200 bg-ink-50">
                  <th className={thClass}>Age of householder</th>
                  <th className={thRight}>Median income</th>
                  <th className={thRight}>Share of households</th>
                  <th className={thRight}>Under $50,000</th>
                  <th className={thRight}>$100,000 or more</th>
                  <th className={thRight}>$200,000 or more</th>
                </tr>
              </thead>
              <tbody>
                {us.ages.map((a) => (
                  <tr key={a.key} className="border-b border-ink-100">
                    <td className={tdClass}>{a.label}</td>
                    <td className={tdRight}>{usd0(a.median.value)}</td>
                    <td className={tdRight}>{pct1(a.hhShare.pct)}</td>
                    <td className={tdRight}>{pct1(a.under50k.pct)}</td>
                    <td className={tdRight}>{pct1(a.over100k.pct)}</td>
                    <td className={tdRight}>{pct1(a.over200k.pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {`Three patterns stand out. Income rises from ${usd0(median(us, YOUNG))} under 25 to ${usd0(median(us, MID))} at 25 to 44, a jump to ${(median(us, MID) / median(us, YOUNG)).toFixed(2)} times. It peaks at ${usd0(median(us, LATE))} at 45 to 64, only ${((median(us, LATE) / median(us, MID) - 1) * 100).toFixed(1)}% above the 25-to-44 median. And it falls to ${usd0(median(us, OLD))} at 65 and over, ${pct1(us.seniorOverLate.value * 100)} of the peak. The tails move the same way: ${pct1(us.ages[YOUNG].under50k.pct)} of households under 25 and ${pct1(us.ages[OLD].under50k.pct)} of those 65 and over have income under $50,000, against ${pct1(us.ages[MID].under50k.pct)} and ${pct1(us.ages[LATE].under50k.pct)} in the two middle groups.`}
          </p>

          <h2>The Formula: Your Percentile Within Your Age Group</h2>
          <p>
            {`A median says where the middle is. To say where your household stands, count the households in your age group that earn less than you do. The Census Bureau publishes those counts in 16 income brackets for each age group (table B19037), so the share below any bracket edge is a sum of published counts.`}
          </p>
          <p className="rounded-lg bg-ink-50 p-4 text-center font-mono text-base font-semibold text-ink-900">
            Percentile = Households in your age group with income below yours ÷ All households in your age group × 100
          </p>
          <ul>
            <li>
              <strong>Households in your age group with income below yours</strong>
              {` is the sum of the brackets under your income. This works exactly when your income is a bracket edge, such as $50,000, $75,000, $100,000, $150,000, or $200,000; between edges it is an approximation.`}
            </li>
            <li>
              <strong>All households in your age group</strong>
              {` is the count of households whose householder is in the same age group as you, in the whole country or in your state.`}
            </li>
          </ul>
          <p className="mt-4">
            {`Worked example for a household of ${usd0(HOUSEHOLD)} with a householder 25 to 44. The country has ${midHouseholds.toLocaleString("en-US")} such households. ${belowCount.toLocaleString("en-US")} of them earn less than ${usd0(HOUSEHOLD)}, which is the sum of the twelve brackets from "less than $10,000" through "$75,000 to $99,999". That is ${belowCount.toLocaleString("en-US")} ÷ ${midHouseholds.toLocaleString("en-US")} = ${pct1(usBelow)}. The household is at about the ${ordinal(Math.round(usBelow))} percentile of its age group, just above the median of ${usd0(median(us, MID))}.`}
          </p>

          <h2>What the Same Income Means at Each Age</h2>
          <p>
            {`The table applies the formula to five round incomes. Read down the column for your age group and across the row for your income. The shares are exact sums of published counts for the whole United States.`}
          </p>
          <div className="overflow-x-auto my-6">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-ink-200 bg-ink-50">
                  <th className={thClass}>Household income</th>
                  {AGE_GROUPS.map((g) => (
                    <th key={g.key} className={thRight}>{g.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {percentileRows.map((row) => (
                  <tr
                    key={row.income}
                    className={`border-b border-ink-100 ${row.income === HOUSEHOLD ? "bg-ink-50/50 font-semibold" : ""}`}
                  >
                    <td className={tdClass}>{usd0(row.income)}</td>
                    {row.shares.map((s, a) => (
                      <td key={AGE_GROUPS[a].key} className={tdRight}>{pct1(s)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {`Each cell is the share of households in that age group earning less than the amount at the left. A household with ${usd0(HOUSEHOLD)} is higher than ${pct1(percentileRows[2].shares[YOUNG])} of households under 25, ${pct1(percentileRows[2].shares[MID])} of those 25 to 44, ${pct1(percentileRows[2].shares[LATE])} of those 45 to 64, and ${pct1(percentileRows[2].shares[OLD])} of those 65 and over. The household income of ${usd0(150_000)} is higher than ${pct1(at150k[MID])} of households 25 to 44, and ${usd0(200_000)} is higher than ${pct1(at200k[MID])}. Even at ${usd0(200_000)}, ${pct1(100 - at200k[MID])} of households in the 25-to-44 group earn more.`}
          </p>

          <h2>{`Case Study: Priya and Marcus, ${usd0(HOUSEHOLD)} in ${home.name} or ${move.name}`}</h2>
          <p>
            {`Priya (34) and Marcus (36) earn ${usd0(PRIYA)} and ${usd0(MARCUS)}, so their household income is ${usd0(HOUSEHOLD)}. Priya is the householder, so the household sits in the 25-to-44 group. They both work remotely, so they could keep their jobs in ${move.name}. Here is how they run the numbers.`}
          </p>
          <ol>
            <li>
              <strong>National rank.</strong>
              {` ${usd0(HOUSEHOLD)} is ${vsMid.toFixed(1)}% above the national 25-to-44 median of ${usd0(median(us, MID))}, which puts them at about the ${ordinal(Math.round(usBelow))} percentile. An average household, in other words.`}
            </li>
            <li>
              <strong>State rank.</strong>
              {` The 25-to-44 median in ${home.name} is ${usd0(median(home, MID))}, the ${ordinal(home.rank)} highest of the 50 states and DC. Their ${usd0(HOUSEHOLD)} is higher than ${pct1(homeBelow)} of ${home.name} households 25 to 44, which is below the middle. In ${move.name} the median is ${usd0(median(move, MID))} (rank ${move.rank}) and they would be higher than ${pct1(moveBelow)} of households. The same paychecks move them from below the middle to above it.`}
            </li>
            <li>
              <strong>Housing test.</strong>
              {` The payment on the median home (principal, interest, and property tax, ${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}%, 30-year fixed) is ${usd0(home.payment)} a month in ${home.name} and ${usd0(move.payment)} in ${move.name}. Against ${usd0(HOUSEHOLD)} a year, those are ${pct1(homePayShare)} and ${pct1(movePayShare)} of gross income. The usual guideline is ${AFFORDABILITY_PINNED.guidelinePct}%, so the median home in ${home.name} is ${(homePayShare - AFFORDABILITY_PINNED.guidelinePct).toFixed(1)} points over it and in ${move.name} it is ${(AFFORDABILITY_PINNED.guidelinePct - movePayShare).toFixed(1)} points under.`}
            </li>
            <li>
              <strong>Time test.</strong>
              {` When Priya turns 45, in eleven years, the household moves into the 45-to-64 group, where the national median is ${usd0(median(us, LATE))}. Unchanged at ${usd0(HOUSEHOLD)}, they would be ${Math.abs(vsLate).toFixed(1)}% below it, at the ${ordinal(Math.round(usBelowLate))} percentile in the country and the ${ordinal(Math.round(homeBelowLate))} in ${home.name}. To hold a median position they need ${riseNeeded.toFixed(1)}% more income by then.`}
            </li>
          </ol>
          <p className="mt-4">
            {`The table puts the case in context with two other states. Percentile is the share of households 25 to 44 in that place earning less than ${usd0(HOUSEHOLD)}.`}
          </p>
          <div className="overflow-x-auto my-6">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-ink-200 bg-ink-50">
                  <th className={thClass}>Place</th>
                  <th className={thRight}>Median, 25 to 44</th>
                  <th className={thRight}>{`Share below ${usd0(HOUSEHOLD)}`}</th>
                  <th className={thRight}>Payment on median home</th>
                  <th className={thRight}>{`Payment as % of ${usd0(HOUSEHOLD)}`}</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr
                    key={row.label}
                    className={`border-b border-ink-100 ${row.label === home.name ? "bg-ink-50/50 font-semibold" : ""}`}
                  >
                    <td className={tdClass}>{row.label}</td>
                    <td className={tdRight}>{usd0(row.median)}</td>
                    <td className={tdRight}>{pct1(row.below)}</td>
                    <td className={tdRight}>{usd0(row.payment)}</td>
                    <td className={tdRight}>{pct1(row.payShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {`Priya and Marcus now know what each coworker was measuring. Relative to peers their age, ${usd0(HOUSEHOLD)} is a little below the middle in ${home.name} and a little above it in ${move.name}. Against housing, it is ${(homePayShare - movePayShare).toFixed(1)} points of income tighter in ${home.name}. Neither number says which place is better to live in, but together they replace "is ${usd0(HOUSEHOLD)} good?" with a question they can answer. The state medians carry margins of error (for example ±${usd0(home.ages[MID].median.moe)} in ${home.name}), so the ranks are close calls only when states are near each other. The full table with margins is in our `}
            <Link href="/reports/income-by-age-by-state" className={linkClass}>
              household income by age by state report
            </Link>
            {`.`}
          </p>

          <h2>How to Find Your Own Place in 5 Steps</h2>
          <ol>
            <li>
              {`Add up the pre-tax income of everyone 15 or older in your home for the past 12 months: wages, self-employment, Social Security, retirement income, interest, and other cash income.`}
            </li>
            <li>
              {`Pick the age group of the householder, the person whose name is on the lease or mortgage: under 25, 25 to 44, 45 to 64, or 65 and over.`}
            </li>
            <li>
              {`Find the nearest income in the percentile table above. If you are between two rows, you are between the two percentages.`}
            </li>
            <li>
              {`Look up your state's 25-to-44 or 45-to-64 median in the report, and note whether you are above or below it. A state with a high median is a harder comparison, not a worse one.`}
            </li>
            <li>
              {`Test housing: multiply the monthly payment you expect by 12 and divide by your income. The ${AFFORDABILITY_PINNED.guidelinePct}% guideline is a starting point, and our `}
              <Link href="/calculators/home-affordability" className={linkClass}>
                Home Affordability Calculator
              </Link>
              {` runs it with your own debts and down payment.`}
            </li>
          </ol>

          <h2>What Each Age Group's Income Is Telling You</h2>
          <ul>
            <li>
              <strong>Under 25.</strong>
              {` Only ${pct1(us.ages[YOUNG].hhShare.pct)} of households have a householder this young, and ${pct1(us.ages[YOUNG].under50k.pct)} of them earn under $50,000. The group includes students and workers early in their careers, and the ${usd0(median(us, YOUNG))} median carries a wide margin of error in small states.`}
            </li>
            <li>
              <strong>25 to 44.</strong>
              {` ${pct1(us.ages[MID].hhShare.pct)} of households. The median is ${usd0(median(us, MID))} and ${pct1(us.ages[MID].over100k.pct)} of these households earn $100,000 or more. The spread within the group is large: ${pct1(us.ages[MID].under50k.pct)} earn under $50,000 and ${pct1(us.ages[MID].over200k.pct)} earn $200,000 or more.`}
            </li>
            <li>
              <strong>45 to 64.</strong>
              {` ${pct1(us.ages[LATE].hhShare.pct)} of households and the highest median, ${usd0(median(us, LATE))}. ${pct1(us.ages[LATE].over100k.pct)} earn $100,000 or more and ${pct1(us.ages[LATE].over200k.pct)} earn $200,000 or more. These are the highest-income years, so they have the most room to save; see the `}
              <Link href="/guides/net-worth-by-age" className={linkClass}>
                net worth by age guide
              </Link>
              {` for what households have accumulated.`}
            </li>
            <li>
              <strong>65 and over.</strong>
              {` ${pct1(us.ages[OLD].hhShare.pct)} of households. The median falls to ${usd0(median(us, OLD))} and ${pct1(us.ages[OLD].under50k.pct)} earn under $50,000, but income here counts Social Security and retirement income, not the value of a home or savings, so it understates how much some households own. The `}
              <Link href="/reports/retirement-income-by-state" className={linkClass}>
                retirement income by state report
              </Link>
              {` has the detail.`}
            </li>
          </ul>

          <h2>From Income to a Savings Target</h2>
          <p>
            {`Knowing where you stand is useful only if it changes a decision. The simplest one is how much to save. The 50/30/20 rule sets aside ${IA_REPORT.savingsPct}% of income for saving and debt payoff. On the national 25-to-44 median of ${usd0(median(us, MID))} that is ${usd0(us.savings.value)} a month before taxes; on Priya and Marcus's ${usd0(HOUSEHOLD)} it is ${usd0(savingsAtHousehold)} a month. In ${home.name}, 20% of the 25-to-44 median is ${usd0(homeSavings)} a month. Use your take-home pay for the real split. Our `}
            <Link href="/calculators/budget-50-30-20" className={linkClass}>
              50/30/20 Budget Calculator
            </Link>
            {` does that, and the `}
            <Link href="/guides/50-30-20-budget-rule" className={linkClass}>
              50/30/20 budget rule guide
            </Link>
            {` shows what to do when housing alone takes more than 30%, as it does in ${home.name}.`}
          </p>
          <p>
            {`If you are comparing yourself with the six-figure benchmark, the `}
            <Link href="/reports/six-figure-households-by-state" className={linkClass}>
              six-figure households report
            </Link>
            {` shows what share of households in each state earns $100,000 or more, and the `}
            <Link href="/reports/mortgage-affordability-by-state" className={linkClass}>
              mortgage affordability report
            </Link>
            {` shows the payment on the median home in each state.`}
          </p>
        </section>

        <div className="rounded-lg border border-brand-200 bg-brand-50 p-6 my-8 text-center">
          <p className="font-semibold text-ink-800">Run Your Own Numbers</p>
          <p className="mt-1 text-sm text-ink-600">
            Split your income into needs, wants, and savings, set a monthly savings target, and see what a home payment does to your budget.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/calculators/budget-50-30-20" className={ctaPrimary}>
              50/30/20 Budget Calculator
            </Link>
            <Link href="/calculators/savings-goal" className={ctaSecondary}>
              Savings Goal Calculator
            </Link>
            <Link href="/calculators/net-worth" className={ctaSecondary}>
              Net Worth Calculator
            </Link>
          </div>
        </div>

        <section className="prose mt-8 max-w-none">
          <Sources
            items={[
              IA_SOURCES.acsMedian,
              IA_SOURCES.acsDistribution,
              IA_SOURCES.acsIncome,
              IA_SOURCES.acsHome,
              IA_SOURCES.acsTax,
              IA_SOURCES.acsDefinitions,
              IA_SOURCES.acsFile,
              IA_SOURCES.pmms,
            ]}
            checked="December 2026"
            note={`Median income and the 16-bracket distribution are Census Bureau estimates for ${IA_REPORT.acsYear}, with 90% margins of error; national shares in the percentile tables are exact sums of published counts at bracket edges, and state shares are computed the same way. The home payment is the one in our mortgage affordability report (${AFFORDABILITY_PINNED.downPaymentPct}% down, ${AFFORDABILITY_PINNED.rate.toFixed(2)}% Freddie Mac average for the week of ${AFFORDABILITY_PINNED.rateDate}, ${AFFORDABILITY_PINNED.termYears}-year fixed, plus the median property tax bill). Priya and Marcus are an illustrative couple, not real people.`}
          />
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-ink-900">FAQ</h2>
          {faqs.map((faq, i) => (
            <div key={i} className="mt-8">
              <h3 className="text-lg font-semibold text-ink-800">{faq.question}</h3>
              <p className="mt-2 text-ink-700">{faq.answer}</p>
            </div>
          ))}
        </section>

        <RelatedGuides
          currentSlug={slug}
          relatedSlugs={["net-worth-by-age", "is-100k-a-good-salary", "50-30-20-budget-rule"]}
        />
      </article>
    </>
  );
}
