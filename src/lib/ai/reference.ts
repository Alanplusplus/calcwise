/**
 * Reference facts handed to the AI analysis next to the visitor's numbers.
 *
 * Every figure here is imported from the same data files the calculators and articles use, so the
 * AI quotes the dated, sourced numbers instead of whatever it remembers. Rules of thumb are labeled
 * as such so the model never presents them as regulations. Server only.
 */

import type { SourceLink } from "@/components/Sources";
import {
  CREDIT_CARD_MINIMUM_PAYMENT,
  DEFAULT_NEW_CAR_APR,
  FEDERAL_UNDERGRAD_DIRECT_RATE_2026_27,
  G19_CREDIT_CARD_APR,
  MORTGAGE_MARKET,
  MORTGAGE_MARKET_SOURCES,
} from "@/lib/market-data";
import {
  ADDITIONAL_MEDICARE_RATE,
  ADDITIONAL_MEDICARE_THRESHOLDS,
  LONG_TERM_BRACKETS,
  LONG_TERM_TOP_RATE,
  MEDICARE_EMPLOYEE_RATE,
  MEDICARE_SELF_EMPLOYED_RATE,
  NIIT_RATE,
  NIIT_THRESHOLDS,
  ORDINARY_BRACKETS,
  RETIREMENT_LIMITS,
  SE_EARNINGS_FACTOR,
  SOCIAL_SECURITY_EMPLOYEE_RATE,
  SOCIAL_SECURITY_SELF_EMPLOYED_RATE,
  SOCIAL_SECURITY_WAGE_BASE,
  STANDARD_DEDUCTIONS,
  TAX_DATA,
  TAX_SOURCES,
  TOP_ORDINARY_RATE,
  usd,
  type Bracket,
  type FilingStatus,
} from "@/lib/tax-data";
import {
  BLS_AVERAGE_HOURLY_ALL_PRIVATE_SEP_2026,
  BLS_MEDIAN_WEEKLY_FULL_TIME_Q2_2026,
  FEDERAL_MINIMUM_WAGE,
  OEWS_MEDIAN_HOURLY_MAY_2025,
  STANDARD_PAID_HOURS_PER_YEAR,
  WAGE_BENCHMARK_SOURCES,
} from "@/lib/wage-data";

export interface Reference {
  /** One self-contained statement per line, each with its date or source. */
  facts: string[];
  /** Shown under the AI answer so the visitor can check the figures. */
  sources: SourceLink[];
}

interface Group {
  facts: string[];
  sources: SourceLink[];
}

const STATUS_LABEL: Record<FilingStatus, string> = {
  single: "Single",
  mfj: "Married filing jointly",
  hoh: "Head of household",
};

function pct(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

function bracketText(brackets: Bracket[], topRate: number): string {
  const parts = brackets.map((b) => `${pct(b.rate)} up to ${usd(b.upTo)}`);
  const last = brackets[brackets.length - 1];
  parts.push(`${pct(topRate)} above ${usd(last.upTo)}`);
  return parts.join("; ");
}

function mortgageGroup(): Group {
  return {
    facts: [
      `Freddie Mac PMMS for the week of ${MORTGAGE_MARKET.asOfLabel}: 30-year fixed averaged ${MORTGAGE_MARKET.thirtyYear}% (${MORTGAGE_MARKET.thirtyYearYearAgo}% a year earlier) and 15-year fixed averaged ${MORTGAGE_MARKET.fifteenYear}%.`,
      "Rule of thumb: many lenders look for housing costs near 28% of gross income and total debt payments near 36% (the 28/36 rule). Programs differ and some approve higher ratios.",
      "Rule of thumb: a 20% down payment on a conventional loan typically avoids private mortgage insurance (PMI).",
    ],
    sources: MORTGAGE_MARKET_SOURCES,
  };
}

function autoGroup(): Group {
  return {
    facts: [
      `Federal Reserve G.19: average new-car loan rate at commercial banks, 60 months, was ${DEFAULT_NEW_CAR_APR}% (August 2026 data).`,
      "Rule of thumb: the 20/4/10 guideline suggests 20% down, a loan of 4 years or less, and total car costs under 10% of gross income.",
    ],
    sources: [
      {
        label: "Federal Reserve G.19 Consumer Credit (Aug. 2026 data)",
        href: "https://www.federalreserve.gov/releases/g19/current/",
      },
    ],
  };
}

function creditGroup(): Group {
  return {
    facts: [
      `Federal Reserve G.19: credit card APR on accounts assessed interest averaged ${G19_CREDIT_CARD_APR.assessedInterest}% (${G19_CREDIT_CARD_APR.allAccounts}% across all accounts), ${G19_CREDIT_CARD_APR.asOfLabel} data.`,
      `Typical issuer minimum payment: the larger of $${CREDIT_CARD_MINIMUM_PAYMENT.floor} or interest plus ${CREDIT_CARD_MINIMUM_PAYMENT.principalPct}% of the balance. Paying only the minimum stretches payoff over many years.`,
      "Rule of thumb: the avalanche method (highest APR first) minimizes interest; the snowball method (smallest balance first) trades some interest for faster early wins.",
    ],
    sources: [...G19_CREDIT_CARD_APR.sources],
  };
}

function studentLoanGroup(): Group {
  return {
    facts: [
      `Federal Direct undergraduate loans first disbursed July 1, 2026 to June 30, 2027 carry a ${FEDERAL_UNDERGRAD_DIRECT_RATE_2026_27}% fixed rate (Federal Student Aid).`,
    ],
    sources: [{ label: "Federal Student Aid, 2026-27 loan interest rates", href: "https://studentaid.gov/understand-aid/types/loans/interest-rates" }],
  };
}

function incomeTaxGroup(): Group {
  const facts = [
    `Tax year ${TAX_DATA.taxYear} standard deduction: ${usd(STANDARD_DEDUCTIONS.single)} single, ${usd(STANDARD_DEDUCTIONS.mfj)} married filing jointly, ${usd(STANDARD_DEDUCTIONS.hoh)} head of household.`,
    `${STATUS_LABEL.single} filers, ${TAX_DATA.taxYear} federal ordinary-income brackets on taxable income: ${bracketText(ORDINARY_BRACKETS.single, TOP_ORDINARY_RATE)}.`,
    `${STATUS_LABEL.mfj} filers, ${TAX_DATA.taxYear} federal ordinary-income brackets on taxable income: ${bracketText(ORDINARY_BRACKETS.mfj, TOP_ORDINARY_RATE)}.`,
    `Payroll taxes for employees: Social Security ${pct(SOCIAL_SECURITY_EMPLOYEE_RATE)} on wages up to ${usd(SOCIAL_SECURITY_WAGE_BASE)}, Medicare ${pct(MEDICARE_EMPLOYEE_RATE)} on all wages, plus ${pct(ADDITIONAL_MEDICARE_RATE)} Additional Medicare Tax on wages above ${usd(ADDITIONAL_MEDICARE_THRESHOLDS.single)} (single) or ${usd(ADDITIONAL_MEDICARE_THRESHOLDS.mfj)} (joint).`,
    "Federal figures only. State and local income taxes vary and are not included unless the calculator says so.",
  ];
  return { facts, sources: [TAX_SOURCES.revProc, TAX_SOURCES.federalRates, TAX_SOURCES.ssaWageBase] };
}

function selfEmploymentGroup(): Group {
  const group = incomeTaxGroup();
  group.facts.unshift(
    `Self-employment tax: net profit is multiplied by ${SE_EARNINGS_FACTOR * 100}%, then ${pct(SOCIAL_SECURITY_SELF_EMPLOYED_RATE)} Social Security applies up to ${usd(SOCIAL_SECURITY_WAGE_BASE)} and ${pct(MEDICARE_SELF_EMPLOYED_RATE)} Medicare applies to everything. Half of the SE tax is deductible.`,
  );
  group.sources.push(TAX_SOURCES.selfEmploymentTax);
  return group;
}

function capitalGainsGroup(): Group {
  const group = incomeTaxGroup();
  group.facts.unshift(
    `${STATUS_LABEL.single} filers, ${TAX_DATA.taxYear} long-term capital gains rates on taxable income: ${bracketText(LONG_TERM_BRACKETS.single, LONG_TERM_TOP_RATE)}. Assets held one year or less are taxed as ordinary income.`,
    `${STATUS_LABEL.mfj} filers, ${TAX_DATA.taxYear} long-term capital gains rates: ${bracketText(LONG_TERM_BRACKETS.mfj, LONG_TERM_TOP_RATE)}.`,
    `Net Investment Income Tax: ${pct(NIIT_RATE)} on investment income when income exceeds ${usd(NIIT_THRESHOLDS.single)} (single) or ${usd(NIIT_THRESHOLDS.mfj)} (joint).`,
  );
  group.sources.push(TAX_SOURCES.capitalGains, TAX_SOURCES.niit);
  return group;
}

function retirementGroup(): Group {
  return {
    facts: [
      `${TAX_DATA.taxYear} contribution limits: ${usd(RETIREMENT_LIMITS.employeeDeferral)} for 401(k), 403(b), and TSP (plus ${usd(RETIREMENT_LIMITS.catchUp50)} catch-up at 50+), and ${usd(RETIREMENT_LIMITS.ira)} for IRAs (plus ${usd(RETIREMENT_LIMITS.iraCatchUp50)} catch-up at 50+).`,
      "Rule of thumb: retirees often plan to replace roughly 70% to 80% of pre-retirement income, and the 4% rule treats a first-year withdrawal of 4% of the portfolio as a historically cautious starting point. Both are guidelines, not guarantees.",
    ],
    sources: [TAX_SOURCES.retirementLimits],
  };
}

function wageGroup(): Group {
  return {
    facts: [
      `BLS: average hourly earnings of all private-sector employees were $${BLS_AVERAGE_HOURLY_ALL_PRIVATE_SEP_2026} in September 2026; the median hourly wage across all occupations was $${OEWS_MEDIAN_HOURLY_MAY_2025} (OEWS, May 2025 data); median weekly earnings of full-time workers were $${BLS_MEDIAN_WEEKLY_FULL_TIME_Q2_2026} in Q2 2026.`,
      `A standard full-time year is ${STANDARD_PAID_HOURS_PER_YEAR.toLocaleString("en-US")} paid hours (40 hours x 52 weeks). The federal minimum wage is $${FEDERAL_MINIMUM_WAGE.toFixed(2)} per hour; many states set higher minimums.`,
      "Hourly-to-salary conversions ignore unpaid time off, overtime, and benefits unless the calculator says otherwise.",
    ],
    sources: [
      WAGE_BENCHMARK_SOURCES.blsEmpsitSep2026,
      WAGE_BENCHMARK_SOURCES.blsOewsMay2025,
      WAGE_BENCHMARK_SOURCES.blsWeeklyQ2_2026,
    ],
  };
}

const DTI_RULE =
  "Rule of thumb: lenders commonly treat a total debt-to-income ratio near 36% as comfortable and 43% as a traditional upper benchmark; some programs allow more with strong compensating factors.";
const EMERGENCY_RULE =
  "Rule of thumb: an emergency fund of 3 to 6 months of essential expenses is the common target; people with variable income or single-income households often aim higher.";
const BUDGET_RULE =
  "Rule of thumb: the 50/30/20 budget puts 50% of after-tax income toward needs, 30% toward wants, and 20% toward savings and debt payoff.";
const FIRE_RULE =
  "Rule of thumb: the 4% rule suggests a portfolio of about 25 times annual spending. It is based on historical US data and is not a guarantee, especially for retirements longer than 30 years.";

const GROUPS: Record<string, Array<() => Group>> = {
  mortgage: [mortgageGroup],
  "house-payment": [mortgageGroup],
  "refinance-calculator": [mortgageGroup],
  amortization: [mortgageGroup],
  "home-affordability": [mortgageGroup],
  "down-payment": [mortgageGroup],
  "rent-vs-buy": [mortgageGroup],
  "loan-comparison": [mortgageGroup],
  "auto-loan": [autoGroup],
  "car-affordability": [autoGroup],
  "lease-vs-buy-car": [autoGroup],
  "credit-card-payoff": [creditGroup],
  "debt-payoff": [creditGroup],
  "student-loan": [studentLoanGroup],
  "debt-to-income": [() => ({ facts: [DTI_RULE], sources: [] })],
  "income-tax": [incomeTaxGroup],
  paycheck: [incomeTaxGroup],
  "self-employment-tax": [selfEmploymentGroup],
  "capital-gains-tax": [capitalGainsGroup],
  retirement: [retirementGroup],
  "fire-calculator": [retirementGroup, () => ({ facts: [FIRE_RULE], sources: [] })],
  "emergency-fund": [() => ({ facts: [EMERGENCY_RULE], sources: [] })],
  "budget-50-30-20": [() => ({ facts: [BUDGET_RULE], sources: [] })],
  "salary-to-hourly": [wageGroup],
  "hourly-to-salary": [wageGroup],
};

/** Reference facts and sources for one calculator. Calculators without published benchmarks get none. */
export function referenceFor(slug: string): Reference {
  const factories = GROUPS[slug] ?? [];
  const facts: string[] = [];
  const sources: SourceLink[] = [];
  const seen = new Set<string>();

  for (const make of factories) {
    const group = make();
    facts.push(...group.facts);
    for (const source of group.sources) {
      if (seen.has(source.href)) continue;
      seen.add(source.href);
      sources.push(source);
    }
  }
  return { facts, sources };
}
