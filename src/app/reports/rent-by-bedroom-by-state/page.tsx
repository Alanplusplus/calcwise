import type { Metadata } from "next";
import { AuthorByline } from "@/components/AuthorByline";
import Link from "next/link";
import { ArticleJsonLd } from "@/components/ArticleJsonLd";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { FaqJsonLd } from "@/components/FaqJsonLd";
import { Sources } from "@/components/Sources";
import { StateRentByBedroomTable } from "@/components/StateRentByBedroomTable";
import {
  CSV_HEADER,
  REPORT,
  REPORT_SOURCES,
  STATE_RESULTS,
  US_RESULT,
  STUDIO,
  ONE,
  TWO,
  THREE,
  FOUR,
  FIVE_PLUS,
  BEDROOMS,
  correlation,
  marginOf,
  pct1,
  usd0,
  type BedroomResult,
} from "@/lib/reports/rent-by-bedroom-by-state";
import { STATE_RESULTS as MORTGAGE_RESULTS } from "@/lib/reports/mortgage-affordability-by-state";
import { STATE_RESULTS as TENURE_RESULTS } from "@/lib/reports/homeownership-rate-by-state";
import { rss } from "@/lib/reports/retirement-income-by-state";
import { site } from "@/lib/site";
import { reportCitation, reportH1 } from "@/lib/reports/press";

const title = "Rent by Bedroom Count by State: Studio to 3 BR";
const h1 = reportH1(REPORT.slug);

const longList = (items: string[]) =>
  items.length <= 2
    ? items.join(" and ")
    : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

const short = (r: { abbr: string; name: string }) => (r.abbr === "DC" ? "DC" : r.name);

type Result = BedroomResult;

const sortedBy = (fn: (r: Result) => number) => [...STATE_RESULTS].sort((a, b) => fn(b) - fn(a));

const wage2 = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

const rentMoeLine = (value: number, moe: number) => (
  <>
    {usd0(value)}
    <span className="block text-[0.6875rem] font-normal text-ink-500">±{usd0(moe)}</span>
  </>
);

// ---- Derived facts (computed from the data module) ----
const us = US_RESULT;
const total = STATE_RESULTS.length;
const byTwoBr = STATE_RESULTS;
const twoBrHigh = byTwoBr[0];
const twoBrLow = byTwoBr[total - 1];
const twoBrTop5 = byTwoBr.slice(0, 5);
const twoBrBottom4 = byTwoBr.slice(-4).reverse();
const aboveUsTwoBr = STATE_RESULTS.filter((r) => r.rents[TWO].value > us.rents[TWO].value).length;
const twoBrRatio = twoBrHigh.rents[TWO].value / twoBrLow.rents[TWO].value;

const byOneBr = sortedBy((r) => r.rents[ONE].value);
const oneBrHigh = byOneBr[0];
const oneBrLow = byOneBr[total - 1];
const byStudio = sortedBy((r) => r.rents[STUDIO].value);
const studioHigh = byStudio[0];
const studioLow = byStudio[total - 1];
const byThreeBr = sortedBy((r) => r.rents[THREE].value);
const threeBrHigh = byThreeBr[0];
const threeBrLow = byThreeBr[total - 1];
const threeBrTiedWa = STATE_RESULTS.filter((r) => r.rents[THREE].value === threeBrHigh.rents[THREE].value);

const studioMoreThanOne = STATE_RESULTS.filter((r) => r.studioPremium.value > 0);
const studioPremiumSig = STATE_RESULTS.filter((r) => r.studioPremium.value > r.studioPremium.moe);
const oneBrHigherSig = STATE_RESULTS.filter((r) => r.studioPremium.value < -r.studioPremium.moe);

const withoutDc = STATE_RESULTS.filter((r) => r.abbr !== "DC");
const byStep12 = [...withoutDc].sort((a, b) => b.step12.value - a.step12.value);
const byStep12Asc = [...withoutDc].sort((a, b) => a.step12.value - b.step12.value);
const step12High = byStep12[0];
const step12Low = byStep12Asc[0];
const step12Top4 = byStep12.slice(0, 4);
const step12Bottom4 = byStep12Asc.slice(0, 4);
const byStep23 = [...withoutDc].sort((a, b) => b.step23.value - a.step23.value);
const step23High = byStep23[0];
const step23Top4 = byStep23.slice(0, 4);

const dc = STATE_RESULTS.find((r) => r.abbr === "DC")!;

const bySplit = sortedBy((r) => r.splitSaving.value);
const splitHigh = bySplit[0];
const splitLow = bySplit[total - 1];
const splitAllPositive = STATE_RESULTS.every((r) => r.splitSaving.value > 0);
const splitAllExceedsMoe = STATE_RESULTS.every((r) => r.splitSaving.value > r.splitSaving.moe);

const need2ExceedsRenter = STATE_RESULTS.filter((r) => r.need[TWO].value > r.renterIncome);
const need1ExceedsRenter = STATE_RESULTS.filter((r) => r.need[ONE].value > r.renterIncome);
const byNeed2Ratio = sortedBy((r) => r.needVsIncome[TWO].value);
const need2RatioHigh = byNeed2Ratio[0];
const need2RatioLow = byNeed2Ratio[total - 1];
const need2RatioTop = byNeed2Ratio.slice(0, 4);
const need2RatioBottom4 = [...byNeed2Ratio].reverse().slice(0, 4);

const byMix2OrFewer = sortedBy((r) => r.mix2OrFewer.pct);
const mix2High = byMix2OrFewer[0];
const mix2Low = byMix2OrFewer[total - 1];
const mix2Top4 = byMix2OrFewer.slice(0, 4);
const mix2Bottom4 = byMix2OrFewer.slice(-4).reverse();
const byMix4Plus = sortedBy((r) => r.mix4Plus.pct);
const mix4High = byMix4Plus[0];
const mix4Low = byMix4Plus[total - 1];
const byStudioMix = sortedBy((r) => r.mix[STUDIO].pct);
const studioMixHigh = byStudioMix[0];
const studioMixLow = byStudioMix[total - 1];

const corrTwoValue = correlation(
  STATE_RESULTS.map((r) => r.rents[TWO].value),
  STATE_RESULTS.map((r) => MORTGAGE_RESULTS.find((m) => m.abbr === r.abbr)!.value),
);
const corrTwoRenterInc = correlation(
  STATE_RESULTS.map((r) => r.rents[TWO].value),
  STATE_RESULTS.map((r) => r.renterIncome),
);
const corrTwoOwn = correlation(
  STATE_RESULTS.map((r) => r.rents[TWO].value),
  STATE_RESULTS.map((r) => TENURE_RESULTS.find((t) => t.abbr === r.abbr)!.rate.pct),
);

const br4WideMoe = STATE_RESULTS.filter(
  (r) => r.rents[FOUR].moe !== null && r.rents[FOUR].moe > 250,
).length;
const br5WideMoe = STATE_RESULTS.filter(
  (r) => r.rents[FIVE_PLUS].moe !== null && r.rents[FIVE_PLUS].moe > 500,
).length;

const top6 = STATE_RESULTS.slice(0, 6);
const closePairA = top6[3];
const closePairB = top6[4];
const hiNjWithinMoe =
  closePairA.rents[TWO].value - closePairB.rents[TWO].value <=
  rss([marginOf(closePairA.rents[TWO]), marginOf(closePairB.rents[TWO])]);

// Places where the 2-to-3-bedroom step is smaller than its margin of error (DC excluded), and the largest of the four smallest 1-to-2 steps
const step23Unmeasurable = withoutDc.filter((r) => Math.abs(r.step23.value) <= r.step23.moe);
const step12SmallestMax = step12Bottom4[step12Bottom4.length - 1].step12.value;

for (const r of STATE_RESULTS) {
  for (let i = STUDIO; i <= THREE; i++) {
    if (r.rents[i].moe === null) {
      throw new Error(`${r.abbr} ${BEDROOMS[i].label} is top-coded; the headline table should not use it`);
    }
  }
}

if (
  twoBrHigh.abbr !== "DC" ||
  twoBrLow.abbr !== "WV" ||
  aboveUsTwoBr !== 19 ||
  studioMoreThanOne.length !== 19 ||
  studioPremiumSig.length !== 4 ||
  oneBrHigherSig.length !== 15 ||
  step12High.abbr !== "RI" ||
  step12Low.abbr !== "NC" ||
  step23High.abbr !== "HI" ||
  splitAllPositive !== true ||
  splitAllExceedsMoe !== true ||
  Math.round(us.splitSaving.value) !== 581 ||
  need2ExceedsRenter.length !== 36 ||
  need1ExceedsRenter.length !== 8 ||
  need2RatioHigh.abbr !== "DC" ||
  corrTwoValue < 0.86 ||
  corrTwoValue >= 0.92 ||
  corrTwoRenterInc < 0.88 ||
  corrTwoRenterInc >= 0.94 ||
  corrTwoOwn > -0.55 ||
  corrTwoOwn < -0.67 ||
  br4WideMoe !== 11 ||
  br5WideMoe !== 15 ||
  hiNjWithinMoe !== true ||
  closePairA.abbr !== "HI" ||
  closePairB.abbr !== "NJ" ||
  oneBrHigh.abbr !== "DC" ||
  studioHigh.abbr !== "DC" ||
  step23Unmeasurable.map((r) => r.abbr).sort().join(",") !== "RI,VT" ||
  step12SmallestMax >= 100 ||
  dc.rents[THREE].value >= dc.rents[TWO].value ||
  dc.rents[THREE].value + marginOf(dc.rents[THREE]) < dc.rents[TWO].value ||
  dc.mix[THREE].pct >= us.mix[THREE].pct
) {
  throw new Error(
    "Rent-by-bedroom findings no longer match the data. Rewrite the copy, guards, and FAQ answers.",
  );
}

const ladderRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: twoBrHigh.name, r: twoBrHigh },
  { label: twoBrLow.name, r: twoBrLow },
  { label: step12High.name, r: step12High },
  { label: step23High.name, r: step23High },
];

const incomeWhatIfSizes = [STUDIO, ONE, TWO, THREE] as const;

const extremesRows: { label: string; r: Omit<Result, "rank"> | Result }[] = [
  { label: "United States", r: us },
  { label: `${twoBrHigh.name} (highest 2BR rent)`, r: twoBrHigh },
  { label: `${twoBrLow.name} (lowest 2BR rent)`, r: twoBrLow },
  { label: `${splitHigh.name} (largest roommate saving)`, r: splitHigh },
  { label: `${need2RatioHigh.name} (highest 2BR need ÷ renter income)`, r: need2RatioHigh },
  { label: `${need2RatioLow.name} (lowest 2BR need ÷ renter income)`, r: need2RatioLow },
];

const tableRows = STATE_RESULTS.map((r) => ({
  rank: r.rank,
  name: r.name,
  abbr: r.abbr,
  twoBr: r.rents[TWO].value,
  twoBrMoe: marginOf(r.rents[TWO]),
  studio: r.rents[STUDIO].value,
  studioMoe: marginOf(r.rents[STUDIO]),
  oneBr: r.rents[ONE].value,
  oneBrMoe: marginOf(r.rents[ONE]),
  threeBr: r.rents[THREE].value,
  threeBrMoe: marginOf(r.rents[THREE]),
  splitSaving: r.splitSaving.value,
  splitSavingMoe: r.splitSaving.moe,
  need2Br: r.need[TWO].value,
  need2BrMoe: r.need[TWO].moe,
  hourly2Br: r.hourly[TWO].value,
  hourly2BrMoe: r.hourly[TWO].moe,
}));

const findings: { lead: string; body: string }[] = [
  {
    lead: `Nationally, median gross rent is ${usd0(us.rents[STUDIO].value)} for a studio, ${usd0(us.rents[ONE].value)} for 1 bedroom, ${usd0(us.rents[TWO].value)} for 2 bedrooms, and ${usd0(us.rents[THREE].value)} for 3 bedrooms.`,
    body: `4-bedroom and 5+ medians are ${usd0(us.rents[FOUR].value)} and ${usd0(us.rents[FIVE_PLUS].value)} with wider margins; this page focuses on studio through 3 bedrooms and the CSV carries every size. Gross rent is contract rent plus estimated utilities when the tenant pays them.`,
  },
  {
    lead: `Studios and 1-bedroom units sit on the same step nationally: the studio median is only ${usd0(us.studioPremium.value)} above the 1-bedroom median, inside the ±${usd0(us.studioPremium.moe)} margin.`,
    body: `Yet the studio median exceeds the 1-bedroom median in ${studioMoreThanOne.length} of ${total} places, and in only ${studioPremiumSig.length} (${longList(studioPremiumSig.map((r) => short(r)))}) does that gap exceed the margin. In ${oneBrHigherSig.length} places the 1-bedroom median is more than a margin above the studio. Studio medians are noisy and studios are a small, mixed set of units, so do not read a studio premium into the noise.`,
  },
  {
    lead: `Two-bedroom median rent runs from ${usd0(twoBrLow.rents[TWO].value)} in ${short(twoBrLow)} to ${usd0(twoBrHigh.rents[TWO].value)} in ${short(twoBrHigh)}, ${twoBrRatio.toFixed(2)} times apart.`,
    body: `${longList(twoBrTop5.map((r) => `${short(r)} (${usd0(r.rents[TWO].value)})`))} lead the ranking. The lowest four are ${longList(twoBrBottom4.map((r) => `${short(r)} (${usd0(r.rents[TWO].value)})`))}. The U.S. median is ${usd0(us.rents[TWO].value)}, and ${aboveUsTwoBr} of ${total} places are above it. Margins on 2-bedroom medians are small (up to ±${usd0(Math.max(...STATE_RESULTS.map((r) => marginOf(r.rents[TWO]))))}), so the ranking is stable except among close neighbors; ${short(closePairA)} (${usd0(closePairA.rents[TWO].value)}) and ${short(closePairB)} (${usd0(closePairB.rents[TWO].value)}) sit within the margin of each other in the top six.`,
  },
  {
    lead: `Adding a bedroom costs different amounts in different places when DC is set aside.`,
    body: `The largest step from 1 bedroom to 2 is ${usd0(step12High.step12.value)} a month in ${short(step12High)} (±${usd0(step12High.step12.moe)}), followed by ${longList(step12Top4.slice(1).map((r) => `${short(r)} (+${usd0(r.step12.value)})`))}. The smallest steps are ${longList(step12Bottom4.map((r) => `${short(r)} (+${usd0(r.step12.value)}, ±${usd0(r.step12.moe)})`))}, where a second bedroom adds no more than ${usd0(step12SmallestMax)} a month in the median. From 2 to 3 bedrooms, ${short(step23High)} adds ${usd0(step23High.step23.value)} (±${usd0(step23High.step23.moe)}), with ${longList(step23Top4.slice(1).map((r) => `${short(r)} (+${usd0(r.step23.value)})`))} next; in ${longList(step23Unmeasurable.map((r) => short(r)))} the 2-to-3-bedroom step is smaller than its margin of error.`,
  },
  {
    lead: `Splitting a 2-bedroom with one roommate saves money versus a solo 1-bedroom in every state, by this report's arithmetic.`,
    body: `Nationally, paying half of the 2-bedroom median instead of the full 1-bedroom median saves ${usd0(us.splitSaving.value)} a month (±${usd0(us.splitSaving.moe)}). The gap exceeds its margin everywhere. It runs from ${usd0(splitLow.splitSaving.value)} in ${short(splitLow)} to ${usd0(splitHigh.splitSaving.value)} in ${short(splitHigh)}. That ignores roommate fit, utilities, and that listed units differ; it is a median-to-median comparison only.`,
  },
  {
    lead: `At the ${REPORT.rentSharePct}% housing cost line and ${REPORT.hoursPerYear.toLocaleString()} paid hours, a 2-bedroom at the U.S. median needs ${usd0(us.need[TWO].value)} a year (${wage2(us.hourly[TWO].value)}/hour).`,
    body: `The highest requirements are ${longList([twoBrHigh, byTwoBr[1], byTwoBr[2], byTwoBr[3]].map((r) => `${short(r)} ${usd0(r.need[TWO].value)} (${wage2(r.hourly[TWO].value)}/h)`))}. The lowest are ${longList([twoBrLow, byTwoBr[total - 2], byTwoBr[total - 3], byTwoBr[total - 4]].map((r) => `${short(r)} ${usd0(r.need[TWO].value)}`))}. Median income of all renter households is ${usd0(us.renterIncome)} nationally; the income needed for a 2-bedroom exceeds that renter median in ${need2ExceedsRenter.length} of ${total} places and for a 1-bedroom in ${need1ExceedsRenter.length}. The ratio of 2-bedroom need to renter median is highest in ${longList(need2RatioTop.map((r) => `${short(r)} (${r.needVsIncome[TWO].value.toFixed(2)})`))} and lowest in ${longList(need2RatioBottom4.map((r) => `${short(r)} (${r.needVsIncome[TWO].value.toFixed(2)})`))}. Renter income is for all renters, not only households in that unit size.`,
  },
  {
    lead: `Renter-occupied units skew small: ${pct1(us.mix2OrFewer.pct)} nationally have 2 bedrooms or fewer.`,
    body: `That share is highest in ${longList(mix2Top4.map((r) => `${short(r)} (${pct1(r.mix2OrFewer.pct)})`))} and lowest in ${longList(mix2Bottom4.map((r) => `${short(r)} (${pct1(r.mix2OrFewer.pct)})`))}. Four or more bedrooms are ${pct1(us.mix4Plus.pct)} of rentals nationally, peaking in ${short(mix4High)} (${pct1(mix4High.mix4Plus.pct)}) and bottoming in ${short(mix4Low)} (${pct1(mix4Low.mix4Plus.pct)}). Studio share is ${pct1(us.mix[STUDIO].pct)} nationally; ${short(studioMixHigh)} is ${pct1(studioMixHigh.mix[STUDIO].pct)} and ${short(studioMixLow)} ${pct1(studioMixLow.mix[STUDIO].pct)}.`,
  },
  {
    lead: `DC is an outlier in level and in the survey tables.`,
    body: `It leads 1-bedroom (${usd0(oneBrHigh.rents[ONE].value)}), studio (${usd0(studioHigh.rents[STUDIO].value)}), and 2-bedroom (${usd0(twoBrHigh.rents[TWO].value)}) medians. Its 3-bedroom median (${usd0(dc.rents[THREE].value)}, ±${usd0(marginOf(dc.rents[THREE]))}) is below its 2-bedroom median, but the 3-bedroom margin is wider than the gap and 3-bedroom units are only ${pct1(dc.mix[THREE].pct)} of DC's rental units (${pct1(us.mix[THREE].pct)} nationally), so DC is excluded from bedroom-step rankings. Its 4-bedroom median is published as "${usd0(REPORT.topCodedRent)}+" with no margin.`,
  },
  {
    lead: `Higher 2-bedroom rent tends to travel with higher home values and renter incomes and with lower homeownership rates.`,
    body: `Across the ${total} places, the correlation of 2-bedroom rent with median home value is ${corrTwoValue.toFixed(2)}, with median renter household income ${corrTwoRenterInc.toFixed(2)}, and with homeownership rate ${corrTwoOwn.toFixed(2)}. That is association, not proof that rent causes ownership or income.`,
  },
];

const faqs = [
  {
    question: "What is the average 2-bedroom rent by state?",
    answer: `The report ranks the ${total} places by median gross rent for 2 bedrooms from the ${REPORT.acsYear} ACS. ${short(twoBrHigh)} is highest at ${usd0(twoBrHigh.rents[TWO].value)} a month; ${short(twoBrLow)} is lowest at ${usd0(twoBrLow.rents[TWO].value)}. The U.S. median is ${usd0(us.rents[TWO].value)} (±${usd0(marginOf(us.rents[TWO]))}). Sort the table above or download the CSV for every state and margins.`,
  },
  {
    question: "Which states have the cheapest and priciest rents?",
    answer: `For 2 bedrooms, ${short(twoBrLow)} (${usd0(twoBrLow.rents[TWO].value)}) and ${short(twoBrHigh)} (${usd0(twoBrHigh.rents[TWO].value)}) are the extremes. For 1 bedroom, ${short(oneBrLow)} is lowest (${usd0(oneBrLow.rents[ONE].value)}) and ${short(oneBrHigh)} highest (${usd0(oneBrHigh.rents[ONE].value)}). For 3 bedrooms, ${short(threeBrLow)} is lowest (${usd0(threeBrLow.rents[THREE].value)}) and ${short(threeBrHigh)} highest (${usd0(threeBrHigh.rents[THREE].value)}${threeBrTiedWa.length > 1 ? `, tied with ${threeBrTiedWa.filter((r) => r.abbr !== threeBrHigh.abbr).map((r) => short(r)).join(" and ")} at ${usd0(threeBrHigh.rents[THREE].value)}` : ""}).`,
  },
  {
    question: "Is a studio more expensive than a 1-bedroom?",
    answer: `Nationally, no: the studio median is ${usd0(us.rents[STUDIO].value)} and the 1-bedroom ${usd0(us.rents[ONE].value)}, a ${usd0(us.studioPremium.value)} gap inside the margin. In ${studioMoreThanOne.length} places the studio median exceeds the 1-bedroom median, but only in ${studioPremiumSig.length} states does that difference exceed the margin (${longList(studioPremiumSig.map((r) => short(r)))}). Studio estimates are volatile where few studios exist.`,
  },
  {
    question: `How much do I need to earn for a 2-bedroom at the ${REPORT.rentSharePct}% line?`,
    answer: `At the ${REPORT.rentSharePct}% housing cost rule and ${REPORT.hoursPerYear.toLocaleString()} paid hours, the U.S. 2-bedroom median of ${usd0(us.rents[TWO].value)} a month implies ${usd0(us.need[TWO].value)} a year or ${wage2(us.hourly[TWO].value)} an hour. ${short(twoBrHigh)} needs ${usd0(twoBrHigh.need[TWO].value)} (${wage2(twoBrHigh.hourly[TWO].value)}/h); ${short(twoBrLow)} needs ${usd0(twoBrLow.need[TWO].value)} (${wage2(twoBrLow.hourly[TWO].value)}/h). Compare with your own budget in the salary-to-hourly or 50/30/20 calculators linked on this page.`,
  },
  {
    question: "How much does a roommate save versus a solo 1-bedroom?",
    answer: `This report defines saving as 1-bedroom median rent minus half of the 2-bedroom median (what one person pays to split a 2BR instead of renting a 1BR alone). Nationally that is ${usd0(us.splitSaving.value)} a month (±${usd0(us.splitSaving.moe)}). It is positive in all ${total} places and largest in ${short(splitHigh)} (${usd0(splitHigh.splitSaving.value)}) and smallest in ${short(splitLow)} (${usd0(splitLow.splitSaving.value)}). It is arithmetic on medians, not a lease quote.`,
  },
  {
    question: "Why does DC show a cheaper 3-bedroom than 2-bedroom median?",
    answer: `DC's 3-bedroom median is ${usd0(dc.rents[THREE].value)} (±${usd0(marginOf(dc.rents[THREE]))}) against ${usd0(dc.rents[TWO].value)} (±${usd0(marginOf(dc.rents[TWO]))}) for 2 bedrooms. The gap is smaller than the 3-bedroom margin, and 3-bedroom units are only ${pct1(dc.mix[THREE].pct)} of DC's rental units, so the inversion is not a reliable price ladder. DC is omitted from step rankings for that reason. Its 4-bedroom median is top-coded at "${usd0(REPORT.topCodedRent)}+".`,
  },
  {
    question: "Can I reuse the data from this report?",
    answer: `Yes. Figures calculated by ${site.name} are licensed under CC BY 4.0: use them anywhere, including commercially, with a link to this page. The Census Bureau inputs are public domain. Download ${site.url}${REPORT.csvPath} for all bedroom sizes and margins.`,
  },
];

const longDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const description = `Median rent for a studio through 3 bedrooms in 50 states and DC. The 2-bedroom median is ${usd0(us.rents[TWO].value)} nationally, ${usd0(twoBrLow.rents[TWO].value)} to ${usd0(twoBrHigh.rents[TWO].value)} by state. ACS ${REPORT.acsYear}, free CSV.`;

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
const thClass = "px-3 py-2.5 text-right font-semibold";
const linkClass = "text-brand-600 underline";

function DatasetJsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${h1} (${REPORT.acsYear} ACS data)`,
    description: `Median gross rent by number of bedrooms (studio through 5+), rent steps, roommate split saving, income and hourly wage needed at the ${REPORT.rentSharePct}% housing cost line, renter household income comparisons, and renter unit mix by bedroom count, with 90% margins of error, for the 50 states, DC, and the United States.`,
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
      "average rent by bedroom by state",
      "2 bedroom rent by state",
      "studio apartment rent by state",
      "median rent by number of bedrooms",
    ],
    isBasedOn: [
      REPORT_SOURCES.acsRentByBedroom.href,
      REPORT_SOURCES.acsBedroomsByTenure.href,
      REPORT_SOURCES.acsRent.href,
      REPORT_SOURCES.acsRenterIncome.href,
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

export default function RentByBedroomByStatePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <BreadcrumbJsonLd
        items={[
          { name: "Data Reports", href: "/reports" },
          { name: "Rent by Bedroom by State", href: REPORT.path },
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
        <span className="text-ink-700">Rent by Bedroom by State</span>
      </nav>

      <h1 className="text-3xl font-bold text-ink-900 sm:text-4xl">{h1}</h1>
      <p className="mt-3 text-sm text-ink-500">
        {`Published ${longDate.format(new Date(REPORT.datePublished))} · Data: Census ACS ${REPORT.acsYear} 1-year · Tables B25031, B25042, B25064, B25119`}
      </p>
      <AuthorByline />

      <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <p className="eyebrow">Quick answer</p>
        <p className="mt-2 text-base leading-relaxed text-ink-800">
          {`In the ${REPORT.acsYear} American Community Survey, the U.S. median gross rent for `}
          <strong>{`2 bedrooms is ${usd0(us.rents[TWO].value)} a month`}</strong>
          {` (±${usd0(marginOf(us.rents[TWO]))}). It runs from ${usd0(twoBrLow.rents[TWO].value)} in ${short(twoBrLow)} to ${usd0(twoBrHigh.rents[TWO].value)} in ${short(twoBrHigh)}. Studios through 3 bedrooms cover ${pct1(100 - us.mix4Plus.pct)} of U.S. rental units; larger sizes and full margins are in the CSV download below.`}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "U.S. median, 2 bedrooms",
            value: usd0(us.rents[TWO].value),
            note: `Highest ${short(twoBrHigh)} ${usd0(twoBrHigh.rents[TWO].value)} · Lowest ${short(twoBrLow)} ${usd0(twoBrLow.rents[TWO].value)}`,
          },
          {
            label: "U.S. median, 1 bedroom",
            value: usd0(us.rents[ONE].value),
            note: `Studio ${usd0(us.rents[STUDIO].value)} · 3BR ${usd0(us.rents[THREE].value)} · 4BR ${usd0(us.rents[FOUR].value)} (wider margins; all sizes in the CSV)`,
          },
          {
            label: `Income for 2BR at ${REPORT.rentSharePct}%`,
            value: usd0(us.need[TWO].value),
            note: `${wage2(us.hourly[TWO].value)}/hour at ${REPORT.hoursPerYear.toLocaleString()} hours · High ${short(twoBrHigh)} · Low ${short(twoBrLow)}`,
          },
          {
            label: "Roommate saving vs solo 1BR",
            value: usd0(us.splitSaving.value),
            note: `${usd0(splitLow.splitSaving.value)} (${short(splitLow)}) to ${usd0(splitHigh.splitSaving.value)} (${short(splitHigh)}) per month`,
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

        <h2>The rent ladder in selected places</h2>
        <p>
          {`The table compares the U.S. figure with the highest and lowest 2-bedroom medians and the places with the largest bedroom steps (DC excluded from step rankings). The step columns show what an extra bedroom costs. In ${short(step12Low)} the step from 1 to 2 bedrooms is only ${usd0(step12Low.step12.value)} a month (±${usd0(step12Low.step12.moe)}), so a solo renter pays almost the same for the larger unit; in ${short(step12High)} it is ${usd0(step12High.step12.value)}, so a solo 2-bedroom is a big jump. Splitting a 2-bedroom with one roommate instead of renting a 1-bedroom alone saves ${usd0(us.splitSaving.value)} a month nationally, and the saving ranges from ${usd0(splitLow.splitSaving.value)} in ${short(splitLow)} to ${usd0(splitHigh.splitSaving.value)} in ${short(splitHigh)}.`}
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
                Studio
              </th>
              <th scope="col" className={thClass}>
                1 bedroom
              </th>
              <th scope="col" className={thClass}>
                2 bedrooms
              </th>
              <th scope="col" className={thClass}>
                3 bedrooms
              </th>
              <th scope="col" className={thClass}>
                Step 1BR → 2BR
              </th>
              <th scope="col" className={thClass}>
                Step 2BR → 3BR
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {ladderRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {rentMoeLine(r.rents[STUDIO].value, marginOf(r.rents[STUDIO]))}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {rentMoeLine(r.rents[ONE].value, marginOf(r.rents[ONE]))}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {rentMoeLine(r.rents[TWO].value, marginOf(r.rents[TWO]))}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {rentMoeLine(r.rents[THREE].value, marginOf(r.rents[THREE]))}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  +{usd0(r.step12.value)}
                  <span className="block text-[0.6875rem] font-normal text-ink-500">
                    ±{usd0(r.step12.moe)}
                  </span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.step23.value >= 0 ? "+" : ""}
                  {usd0(r.step23.value)}
                  <span className="block text-[0.6875rem] font-normal text-ink-500">
                    ±{usd0(r.step23.moe)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="prose mt-10 max-w-none">
        <h2>What you need to earn</h2>
        <p>
          {`The ${REPORT.rentSharePct}% line is the rule of thumb HUD uses for housing cost burden (see the `}
          <Link href="/reports/housing-cost-burden-by-state" className={linkClass}>
            housing cost burden by state report
          </Link>
          {`). Annual income needed is twelve months of rent divided by ${REPORT.rentSharePct}%; hourly wage divides that income by ${REPORT.hoursPerYear.toLocaleString()} paid hours. Convert offers with the `}
          <Link href="/calculators/salary-to-hourly" className={linkClass}>
            salary-to-hourly calculator
          </Link>
          {" "}
          or slot rent into the{" "}
          <Link href="/calculators/budget-50-30-20" className={linkClass}>
            50/30/20 budget calculator
          </Link>
          .
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                Unit size (U.S.)
              </th>
              <th scope="col" className={thClass}>
                Median rent
              </th>
              <th scope="col" className={thClass}>
                Income needed
              </th>
              <th scope="col" className={thClass}>
                Hourly wage
              </th>
              <th scope="col" className={thClass}>
                Need ÷ renter median income
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {incomeWhatIfSizes.map((i) => (
              <tr key={i} className="bg-brand-50">
                <td className="px-3 py-2 font-medium text-ink-800">{BEDROOMS[i].long}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {usd0(us.rents[i].value)}/mo
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(us.need[i].value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{wage2(us.hourly[i].value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {us.needVsIncome[i].value.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        {`For 2-bedroom medians at the extremes: ${short(twoBrHigh)} needs ${usd0(twoBrHigh.need[TWO].value)} (${wage2(twoBrHigh.hourly[TWO].value)}/h, ratio ${twoBrHigh.needVsIncome[TWO].value.toFixed(2)}); ${short(twoBrLow)} needs ${usd0(twoBrLow.need[TWO].value)} (${wage2(twoBrLow.hourly[TWO].value)}/h, ratio ${twoBrLow.needVsIncome[TWO].value.toFixed(2)}). Renter median income is ${usd0(us.renterIncome)} nationally.`}
      </p>

      <section className="mt-12" id="state-table">
        <h2 className="text-2xl font-bold text-ink-900">All 50 states and DC, ranked</h2>
        <p className="mt-2 text-ink-600">
          Sort any column or search for your state. Rank 1 is the highest median gross rent for 2 bedrooms.
          Studio through 3-bedroom medians, roommate saving, and income needed for a 2-bedroom at the{" "}
          {REPORT.rentSharePct}% line are shown; 4-bedroom and 5+ figures with margins are in the CSV.
        </p>
        <div className="mt-4">
          <StateRentByBedroomTable rows={tableRows} usTwoBr={us.rents[TWO].value} />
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
          The same measures for the national benchmark, the highest and lowest 2-bedroom medians, the largest
          roommate saving, and the highest and lowest ratios of 2-bedroom income need to median renter income.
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
                2BR rent
              </th>
              <th scope="col" className={thClass}>
                1BR rent
              </th>
              <th scope="col" className={thClass}>
                Roommate saving
              </th>
              <th scope="col" className={thClass}>
                Income for 2BR
              </th>
              <th scope="col" className={thClass}>
                Need ÷ renter income
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {extremesRows.map(({ label, r }, i) => (
              <tr key={label} className={i === 0 ? "bg-brand-50 font-semibold" : ""}>
                <td className="px-3 py-2 text-ink-800">{label}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.rents[TWO].value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.rents[ONE].value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.splitSaving.value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">{usd0(r.need[TWO].value)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-ink-700">
                  {r.needVsIncome[TWO].value.toFixed(2)}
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
            <strong>Budget a move across state lines.</strong>
            {" "}
            {`A 2-bedroom in ${short(twoBrHigh)} at ${usd0(twoBrHigh.rents[TWO].value)} is ${twoBrRatio.toFixed(1)} times the ${short(twoBrLow)} median of ${usd0(twoBrLow.rents[TWO].value)}. Pair this table with the `}
            <Link href="/calculators/budget-50-30-20" className={linkClass}>
              50/30/20 budget calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/50-30-20-budget-rule" className={linkClass}>
              50/30/20 guide
            </Link>
            {" "}
            to see whether rent fits the needs slice.
          </li>
          <li>
            <strong>Compare states before you compare cities.</strong>
            {" "}
            {`${aboveUsTwoBr} of ${total} places (DC included) are above the U.S. 2-bedroom median of ${usd0(us.rents[TWO].value)}; within a state, a metro can sit well above or below its state median. Cross-check tenure with the `}
            <Link href="/reports/homeownership-rate-by-state" className={linkClass}>
              homeownership rate report
            </Link>
            .
          </li>
          <li>
            <strong>Decide between a roommate and a solo 1-bedroom.</strong>
            {" "}
            {`Nationally the 1-bedroom median (${usd0(us.rents[ONE].value)}) is about ${usd0(us.splitSaving.value)} a month above half of the 2-bedroom median (${usd0(us.rents[TWO].value)}). The gap is ${usd0(splitHigh.splitSaving.value)} in ${short(splitHigh)} and ${usd0(splitLow.splitSaving.value)} in ${short(splitLow)}. Weigh it against shared space and a lease that names two people.`}
          </li>
          <li>
            <strong>Check whether a quoted rent is high for its size.</strong>
            {" "}
            {`Find your state's median for your unit size in the table. The 1-bedroom median runs from ${usd0(oneBrLow.rents[ONE].value)} in ${short(oneBrLow)} to ${usd0(oneBrHigh.rents[ONE].value)} in ${short(oneBrHigh)}. A listing far above its state median may reflect location or a new-lease premium, since the medians include older leases, so use the median to frame questions rather than as a ceiling.`}
          </li>
          <li>
            <strong>Place rent next to buying.</strong>
            {" "}
            {`The `}
            <Link href="/reports/rent-vs-buy-by-state" className={linkClass}>
              rent vs. buy by state report
            </Link>
            {` ties the all-sizes median rent here to mortgage payments on the median home. Try the `}
            <Link href="/calculators/rent-vs-buy" className={linkClass}>
              rent vs. buy calculator
            </Link>
            {" "}
            and the{" "}
            <Link href="/guides/rent-vs-buy-decision" className={linkClass}>
              rent vs. buy guide
            </Link>
            {" "}
            for your own price and rate.
          </li>
          <li>
            <strong>Translate rent to required pay.</strong>
            {" "}
            {`A ${usd0(us.rents[TWO].value)} 2-bedroom needs ${usd0(us.need[TWO].value)} at the ${REPORT.rentSharePct}% line (${wage2(us.hourly[TWO].value)}/h). Use the `}
            <Link href="/calculators/hourly-to-salary" className={linkClass}>
              hourly-to-salary calculator
            </Link>
            {" "}
            when a job offer is quoted per hour.
          </li>
        </ul>

        <h2>How the numbers were built</h2>
        <ul>
          <li>
            <strong>Median gross rent by bedrooms</strong>
            {" "}
            (table B25031) for renter-occupied units paying cash rent: studio through 5+ bedrooms plus the
            all-sizes median (B25031_001).
          </li>
          <li>
            <strong>Unit mix</strong>
            {" "}
            (B25042 renter-occupied counts by bedrooms) divided by total renter-occupied units, with margins
            from the ACS General Handbook chapter 8.
          </li>
          <li>
            <strong>All-sizes median tie-out</strong>
            {" "}
            (B25064) matches the median gross rent in the rent-vs-buy report in every state and DC.
          </li>
          <li>
            <strong>Renter household income</strong>
            {" "}
            (B25119) is imported from the rent-vs-buy inputs so comparisons use one income series.
          </li>
          <li>
            <strong>Income needed and hourly wage</strong>
            {" "}
            {`use twelve months of rent divided by ${REPORT.rentSharePct}% and ${REPORT.hoursPerYear.toLocaleString()} paid hours (the same ${REPORT.rentSharePct}% line as the housing cost burden report).`}
          </li>
          <li>
            <strong>Rent steps and roommate saving</strong>
            {" "}
            {`are differences of medians; margins combine with the square root of the sum of squares. Studio premium is studio minus 1-bedroom; split saving is 1-bedroom minus half of 2-bedroom.`}
          </li>
          <li>
            <strong>Gross rent definition</strong>
            {" "}
            {`follows the Census Bureau: contract rent plus the estimated monthly cost of electricity, gas, water, sewer, and fuels when the tenant pays them (see `}
            <a href={REPORT_SOURCES.acsDefinitions.href} className={linkClass}>
              ACS subject definitions
            </a>
            ).
          </li>
          <li>
            <strong>Top coding</strong>
            {" "}
            {`applies only to DC's 4-bedroom median, published as "${usd0(REPORT.topCodedRent)}+" with no margin.`}
          </li>
        </ul>

        <h2>What this report does not capture</h2>
        <ul>
          <li>
            <strong>Asking rent for vacant units today.</strong>
            {" "}
            ACS medians reflect what current renter households pay, including long leases, so newly listed
            units are often priced above these medians.
          </li>
          <li>
            <strong>Cash rent only.</strong>
            {" "}
            Units with no cash rent are excluded from the rent medians; owner-occupied homes are excluded
            entirely.
          </li>
          <li>
            <strong>State averages hide local markets.</strong>
            {" "}
            A state median can blend a cheap rural county with an expensive metro in one number.
          </li>
          <li>
            <strong>Renter income is for all renters.</strong>
            {" "}
            It is not limited to households in a given bedroom size, so need-to-income ratios describe market
            pressure, not what a specific household pays.
          </li>
          <li>
            <strong>Bedrooms are not quality or neighborhood.</strong>
            {" "}
            Two 2-bedroom medians can describe very different housing stock.
          </li>
          <li>
            <strong>Larger units are noisier.</strong>
            {" "}
            {`The 4-bedroom margin exceeds $250 in ${br4WideMoe} places and the 5+ margin exceeds $500 in ${br5WideMoe} places, so the CSV carries those sizes but the headline table stops at 3 bedrooms.`}
          </li>
        </ul>
      </div>

      <Sources
        className="mt-8"
        items={[
          REPORT_SOURCES.acsRentByBedroom,
          REPORT_SOURCES.acsBedroomsByTenure,
          REPORT_SOURCES.acsRent,
          REPORT_SOURCES.acsRenterIncome,
          REPORT_SOURCES.acsFile,
          REPORT_SOURCES.acsDefinitions,
          REPORT_SOURCES.hudBurden,
        ]}
        checked="December 2026"
        note={`Medians and margins were read from the Census Bureau's ${REPORT.acsYear} ACS 1-year Summary File on December 5, 2026. The all-sizes median matches table B25064 in the rent-vs-buy report; renter counts match B25003 in the homeownership report; state rows sum to the U.S. row.`}
      />

      <section className="mt-12 rounded-xl border border-ink-200 bg-white p-6 shadow-card">
        <h2 className="text-xl font-bold text-ink-900">Cite or reuse this report</h2>
        <p className="mt-2 text-sm text-ink-600">
          The figures calculated by {site.name} (steps, ratios, margins, rankings) are licensed under{" "}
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/calculators/rent-vs-buy",
              label: "Rent vs. Buy Calculator",
              note: `Compare ${usd0(us.rents[TWO].value)}/mo rent with owning at your rate`,
            },
            {
              href: "/calculators/budget-50-30-20",
              label: "50/30/20 Budget Calculator",
              note: `Slot ${usd0(us.rents[ONE].value)} or ${usd0(us.rents[TWO].value)} rent into the needs slice`,
            },
            {
              href: "/calculators/salary-to-hourly",
              label: "Salary to Hourly Calculator",
              note: `Turn ${usd0(us.need[TWO].value)} into an hourly wage`,
            },
            {
              href: "/calculators/home-affordability",
              label: "Home Affordability Calculator",
              note: `Compare ${usd0(us.need[TWO].value)} a year of income for rent with what a home purchase takes`,
            },
            {
              href: "/calculators/savings-goal",
              label: "Savings Goal Calculator",
              note: `Plan a deposit plus first month on a ${usd0(us.rents[TWO].value)} 2-bedroom`,
            },
            {
              href: "/calculators/emergency-fund",
              label: "Emergency Fund Calculator",
              note: `Three to six months of 2-bedroom rent alone is ${usd0(us.rents[TWO].value * 3)} to ${usd0(us.rents[TWO].value * 6)}`,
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
          <Link href="/reports/housing-cost-burden-by-state" className={linkClass}>
            housing cost burden by state
          </Link>
          ,{" "}
          <Link href="/reports/commute-time-by-state" className={linkClass}>
            commute time by state
          </Link>
          , and guides{" "}
          <Link href="/guides/how-much-house-can-i-afford" className={linkClass}>
            how much house can I afford
          </Link>
          ,{" "}
          <Link href="/guides/salary-vs-hourly-pay" className={linkClass}>
            salary vs. hourly pay
          </Link>
          , and{" "}
          <Link href="/guides/is-100k-a-good-salary" className={linkClass}>
            is $100k a good salary
          </Link>
          .
        </p>
      </section>
    </div>
  );
}