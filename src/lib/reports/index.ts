import { REPORT } from "./mortgage-affordability-by-state";
import { REPORT as RENT_VS_BUY } from "./rent-vs-buy-by-state";
import { REPORT as COST_BURDEN, US_RESULT as COST_BURDEN_US } from "./housing-cost-burden-by-state";
import { REPORT as INSURANCE, STATE_RESULTS as INSURANCE_STATES, US_RESULT as INSURANCE_US } from "./homeowners-insurance-by-state";
import { REPORT as CARS, STATE_RESULTS as CAR_STATES, US_RESULT as CARS_US } from "./car-ownership-by-state";
import { REPORT as RETIREMENT, US_RESULT as RETIREMENT_US } from "./retirement-income-by-state";
import { REPORT as MORTGAGE_FREE, US_RESULT as MORTGAGE_FREE_US } from "./mortgage-free-homeowners-by-state";
import { REPORT as SIX_FIGURE, US_RESULT as SIX_FIGURE_US, STATE_RESULTS as SIX_FIGURE_STATES } from "./six-figure-households-by-state";
import { REPORT as PROPERTY_TAX, US_RESULT as PROPERTY_TAX_US, STATE_RESULTS as PROPERTY_TAX_STATES } from "./property-tax-by-state";
import { REPORT as SELF_EMPLOYED, US_RESULT as SELF_EMPLOYED_US, STATE_RESULTS as SELF_EMPLOYED_STATES } from "./self-employment-by-state";
import { REPORT as COMMUTE, US_RESULT as COMMUTE_US, STATE_RESULTS as COMMUTE_STATES } from "./commute-time-by-state";
import { REPORT as INVESTMENT, US_RESULT as INVESTMENT_US, STATE_RESULTS as INVESTMENT_STATES } from "./investment-income-by-state";
import { REPORT as EDUCATION, US_RESULT as EDUCATION_US, STATE_RESULTS as EDUCATION_STATES } from "./education-earnings-by-state";
import { REPORT as HOMEOWNERSHIP, US_RESULT as HOMEOWNERSHIP_US, STATE_RESULTS as HOMEOWNERSHIP_STATES } from "./homeownership-rate-by-state";
import { REPORT as BEDROOM, US_RESULT as BEDROOM_US, STATE_RESULTS as BEDROOM_STATES } from "./rent-by-bedroom-by-state";
import { REPORT as INCOME_AGE, US_RESULT as INCOME_AGE_US, STATE_RESULTS as INCOME_AGE_STATES, AGE as INCOME_AGE_IDX } from "./income-by-age-by-state";
import { REPORT as MILLION, US_RESULT as MILLION_US, STATE_RESULTS as MILLION_STATES } from "./million-dollar-homes-by-state";
import { REPORT as STAY, US_RESULT as STAY_US, STATE_RESULTS as STAY_STATES } from "./length-of-homeownership-by-state";
import { REPORT as DUAL, US_RESULT as DUAL_US, AFFORDABILITY_PINNED as DUAL_PINNED } from "./dual-income-families-by-state";

export interface ReportListing {
  slug: string;
  path: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified: string;
  dataSource: string;
}

export const reports: ReportListing[] = [
  {
    slug: DUAL.slug,
    path: DUAL.path,
    title: "Dual-Income Families by State: How Much a Second Earner Adds",
    description: `Median family income of families with one, two, and three or more earners in all 50 states and DC ($${DUAL_US.groups[1].median.value.toLocaleString("en-US")} with one earner and $${DUAL_US.groups[2].median.value.toLocaleString("en-US")} with two nationally), how many families have two or more earners (${DUAL_US.twoPlus.share.pct.toFixed(1)}%), and what the payment on the median home takes of each (${DUAL_US.oneShare.pct.toFixed(1)}% of a one-earner family's income, ${DUAL_US.twoShare.pct.toFixed(1)}% of a two-earner family's at ${DUAL_PINNED.rate.toFixed(2)}%).`,
    datePublished: DUAL.datePublished,
    dateModified: DUAL.dateModified,
    dataSource: `Census ACS ${DUAL.acsYear} 1-year (B19122, B19121, B25077, B25103) and Freddie Mac PMMS`,
  },
  {
    slug: STAY.slug,
    path: STAY.path,
    title: "Length of Homeownership by State: How Long Owners and Renters Stay Put",
    description: `Years the median owner has lived in their home (${STAY_US.ownYears.value} nationally) in all 50 states and DC, from ${STAY_STATES[STAY_STATES.length - 1].ownYears.value} to ${STAY_STATES[0].ownYears.value}, the share of owners who moved in before 2010 (${STAY_US.own16plus.share.pct.toFixed(1)}%), how often renters move (${STAY_US.rentSince2023.share.pct.toFixed(1)}% moved in during 2023 or later), and how much principal a stay that long repays at today's rate.`,
    datePublished: STAY.datePublished,
    dateModified: STAY.dateModified,
    dataSource: `Census ACS ${STAY.acsYear} 1-year (B25038, B25039, B25003, B25077) and Freddie Mac PMMS`,
  },
  {
    slug: MILLION.slug,
    path: MILLION.path,
    title: "Million-Dollar Homes by State: How Many Homes Are Worth $1 Million or More",
    description: `Share of owner-occupied homes worth $1 million or more (${MILLION_US.over1mShare.pct.toFixed(1)}% nationally) in all 50 states and DC, from ${MILLION_STATES[MILLION_STATES.length - 1].over1mShare.pct.toFixed(1)}% to ${MILLION_STATES[0].over1mShare.pct.toFixed(1)}%, how many such homes each state has (${(MILLION_US.over1m / 1e6).toFixed(1)} million in all), and the income needed to carry a $1 million home at each state's property tax rate.`,
    datePublished: MILLION.datePublished,
    dateModified: MILLION.dateModified,
    dataSource: `Census ACS ${MILLION.acsYear} 1-year (B25075, B25077, B25103, B19013) and Freddie Mac PMMS`,
  },
  {
    slug: INCOME_AGE.slug,
    path: INCOME_AGE.path,
    title: "Household Income by Age by State: What Each Age Group Earns",
    description: `Median household income of householders under 25, 25 to 44, 45 to 64, and 65 and over in all 50 states and DC, with the 25-to-44 median from $${INCOME_AGE_STATES[INCOME_AGE_STATES.length - 1].ages[INCOME_AGE_IDX.from25to44].median.value.toLocaleString("en-US")} to $${INCOME_AGE_STATES[0].ages[INCOME_AGE_IDX.from25to44].median.value.toLocaleString("en-US")} ($${INCOME_AGE_US.ages[INCOME_AGE_IDX.from25to44].median.value.toLocaleString("en-US")} nationally), how far income falls after 65, and what the payment on the median home takes of it.`,
    datePublished: INCOME_AGE.datePublished,
    dateModified: INCOME_AGE.dateModified,
    dataSource: `Census ACS ${INCOME_AGE.acsYear} 1-year (B19049, B19037, B19013, B25077, B25103) and Freddie Mac PMMS`,
  },
  {
    slug: BEDROOM.slug,
    path: BEDROOM.path,
    title: "Rent by Bedroom Count by State: What Studios Through 3 Bedrooms Cost",
    description: `Median gross rent for a studio and for 1, 2, and 3 bedrooms in all 50 states and DC, with the 2-bedroom median from $${BEDROOM_STATES[BEDROOM_STATES.length - 1].rents[2].value.toLocaleString("en-US")} to $${BEDROOM_STATES[0].rents[2].value.toLocaleString("en-US")} ($${BEDROOM_US.rents[2].value.toLocaleString("en-US")} nationally), the income and hourly wage needed at the 30% line, and what splitting a 2-bedroom saves.`,
    datePublished: BEDROOM.datePublished,
    dateModified: BEDROOM.dateModified,
    dataSource: `Census ACS ${BEDROOM.acsYear} 1-year (B25031, B25042, B25119, B25064)`,
  },
  {
    slug: HOMEOWNERSHIP.slug,
    path: HOMEOWNERSHIP.path,
    title: "Homeownership Rate by State: Who Owns a Home at Each Age",
    description: `Share of households that own their home (${HOMEOWNERSHIP_US.rate.pct.toFixed(1)}% nationally) in all 50 states and DC, from ${HOMEOWNERSHIP_STATES[HOMEOWNERSHIP_STATES.length - 1].rate.pct.toFixed(1)}% to ${HOMEOWNERSHIP_STATES[0].rate.pct.toFixed(1)}%, the rate by age of householder (${HOMEOWNERSHIP_US.ages[0].rate.pct.toFixed(1)}% under 35, ${HOMEOWNERSHIP_US.ages[4].rate.pct.toFixed(1)}% at 65 and over), and the down payment on the median home.`,
    datePublished: HOMEOWNERSHIP.datePublished,
    dateModified: HOMEOWNERSHIP.dateModified,
    dataSource: `Census ACS ${HOMEOWNERSHIP.acsYear} 1-year (B25003, B25007, B25077, B19013)`,
  },
  {
    slug: INVESTMENT.slug,
    path: INVESTMENT.path,
    title: "Investment Income by State: Who Earns Interest, Dividends, and Rent",
    description: `Share of households with interest, dividend, or net rental income (${INVESTMENT_US.invShare.pct.toFixed(1)}% nationally) in all 50 states and DC, the mean amount, investment income per household from $${Math.round(INVESTMENT_STATES[INVESTMENT_STATES.length - 1].invPerHh.value).toLocaleString("en-US")} to $${Math.round(INVESTMENT_STATES[0].invPerHh.value).toLocaleString("en-US")} ($${Math.round(INVESTMENT_US.invPerHh.value).toLocaleString("en-US")} nationally), and its share of household income.`,
    datePublished: INVESTMENT.datePublished,
    dateModified: INVESTMENT.dateModified,
    dataSource: `Census ACS ${INVESTMENT.acsYear} 1-year (B19054, B19064, B19025, B19013)`,
  },
  {
    slug: EDUCATION.slug,
    path: EDUCATION.path,
    title: "Education and Earnings by State: What a Degree Pays and Who Has One",
    description: `Median earnings by education level in all 50 states and DC, the bachelor's degree premium over a high school diploma ($${EDUCATION_US.premium.value.toLocaleString("en-US")} a year nationally, from $${Math.round(EDUCATION_STATES[EDUCATION_STATES.length - 1].premium.value).toLocaleString("en-US")} to $${Math.round(EDUCATION_STATES[0].premium.value).toLocaleString("en-US")}), the share of adults with a degree (${EDUCATION_US.baPlus.pct.toFixed(1)}%), and unemployment by education.`,
    datePublished: EDUCATION.datePublished,
    dateModified: EDUCATION.dateModified,
    dataSource: `Census ACS ${EDUCATION.acsYear} 1-year (B15003, B20004, B23006, B19013), Federal Student Aid Direct Loan rate`,
  },
  {
    slug: COMMUTE.slug,
    path: COMMUTE.path,
    title: "Commute Time by State: How Long Workers Travel and Who Works From Home",
    description: `Mean one-way commute in all 50 states and DC, from ${COMMUTE_STATES[COMMUTE_STATES.length - 1].meanMin.value.toFixed(1)} to ${COMMUTE_STATES[0].meanMin.value.toFixed(1)} minutes (${COMMUTE_US.meanMin.value.toFixed(1)} nationally), the hours a year that adds up to, the share of commuters at 60 minutes or more, and who works from home (${COMMUTE_US.wfhShare.pct.toFixed(1)}%).`,
    datePublished: COMMUTE.datePublished,
    dateModified: COMMUTE.dateModified,
    dataSource: `Census ACS ${COMMUTE.acsYear} 1-year (B08301, B08303, B08013, B08121, B19013)`,
  },
  {
    slug: PROPERTY_TAX.slug,
    path: PROPERTY_TAX.path,
    title: "Property Tax by State: What Owners Pay and the Effective Tax Rate",
    description: `Median property tax bill in all 50 states and DC, from $${PROPERTY_TAX_STATES[PROPERTY_TAX_STATES.length - 1].med.toLocaleString("en-US")} to $${PROPERTY_TAX_STATES[0].med.toLocaleString("en-US")} ($${PROPERTY_TAX_US.med.toLocaleString("en-US")} nationally), the effective rate, how many owners pay $3,000 or more, and the bill on a $400,000 home.`,
    datePublished: PROPERTY_TAX.datePublished,
    dateModified: PROPERTY_TAX.dateModified,
    dataSource: `Census ACS ${PROPERTY_TAX.acsYear} 1-year (B25102, B25103, B25090, B25077, B19013)`,
  },
  {
    slug: SELF_EMPLOYED.slug,
    path: SELF_EMPLOYED.path,
    title: "Self-Employment by State: Who Works for Themselves and What They Earn",
    description: `Share of workers who are self-employed (${SELF_EMPLOYED_US.seWorkerShare.pct.toFixed(1)}% nationally) in all 50 states and DC, from ${SELF_EMPLOYED_STATES[SELF_EMPLOYED_STATES.length - 1].seWorkerShare.pct.toFixed(1)}% to ${SELF_EMPLOYED_STATES[0].seWorkerShare.pct.toFixed(1)}%, how many are incorporated, mean self-employment income, and the self-employment tax on it.`,
    datePublished: SELF_EMPLOYED.datePublished,
    dateModified: SELF_EMPLOYED.dateModified,
    dataSource: `Census ACS ${SELF_EMPLOYED.acsYear} 1-year (B24080, B19053, B19063, B19052, B19062), IRS and SSA self-employment tax rules`,
  },
  {
    slug: SIX_FIGURE.slug,
    path: SIX_FIGURE.path,
    title: "Six-Figure Households by State: Who Earns $100,000 or More",
    description: `Share of households with income of $100,000 or more (${SIX_FIGURE_US.h100Share.pct.toFixed(1)}% nationally) in all 50 states and DC, from ${SIX_FIGURE_STATES[SIX_FIGURE_STATES.length - 1].h100Share.pct.toFixed(1)}% to ${SIX_FIGURE_STATES[0].h100Share.pct.toFixed(1)}%, the percentile of $100K, top-20% cutoffs, and what housing takes of it.`,
    datePublished: SIX_FIGURE.datePublished,
    dateModified: SIX_FIGURE.dateModified,
    dataSource: `Census ACS ${SIX_FIGURE.acsYear} 1-year (B19001, B19080, B19083, B20017), SSA Wage Statistics`,
  },
  {
    slug: MORTGAGE_FREE.slug,
    path: MORTGAGE_FREE.path,
    title: "Mortgage-Free Homeowners by State: Who Owns Free and Clear",
    description: `Share of homeowners with no mortgage (${MORTGAGE_FREE_US.noMortShare.pct.toFixed(1)}% nationally) in all 50 states and DC, how many owners 65 and over still owe (${MORTGAGE_FREE_US.mort65Share.pct.toFixed(1)}%), second mortgage use, and monthly owner costs.`,
    datePublished: MORTGAGE_FREE.datePublished,
    dateModified: MORTGAGE_FREE.dateModified,
    dataSource: `Census ACS ${MORTGAGE_FREE.acsYear} 1-year (B25081, B25027, B25088, B25077)`,
  },
  {
    slug: RETIREMENT.slug,
    path: RETIREMENT.path,
    title: "Social Security and Retirement Income by State: Who Receives It and How Much",
    description: `Share of households with Social Security (${RETIREMENT_US.ssShare.pct.toFixed(1)}% nationally) and retirement income (${RETIREMENT_US.retShare.pct.toFixed(1)}%), the average amounts, and the median income of householders 65 and over, for all 50 states and DC.`,
    datePublished: RETIREMENT.datePublished,
    dateModified: RETIREMENT.dateModified,
    dataSource: `Census ACS ${RETIREMENT.acsYear} 1-year (B19055, B19059, B19065, B19069, B19049), SSA Monthly Statistical Snapshot`,
  },
  {
    slug: CARS.slug,
    path: CARS.path,
    title: "Car Ownership by State: Vehicles per Household and What They Cost",
    description: `Vehicles per household in all 50 states and DC, from ${CAR_STATES[CAR_STATES.length - 1].perHh.value.toFixed(2)} to ${CAR_STATES[0].perHh.value.toFixed(2)} (${CARS_US.perHh.value.toFixed(2)} nationally), the share of households with no vehicle, and what insurance and fuel take of income.`,
    datePublished: CARS.datePublished,
    dateModified: CARS.dateModified,
    dataSource: `Census ACS ${CARS.acsYear} 1-year (B25044, B25046), AAA Your Driving Costs 2026`,
  },
  {
    slug: INSURANCE.slug,
    path: INSURANCE.path,
    title: "Homeowners Insurance Cost by State: What Owners Actually Pay",
    description: `Typical annual premium for owners with a mortgage in all 50 states and DC, from $${INSURANCE_STATES[INSURANCE_STATES.length - 1].mortMedian.toLocaleString("en-US")} to $${INSURANCE_STATES[0].mortMedian.toLocaleString("en-US")} (about $${INSURANCE_US.mortMedian.toLocaleString("en-US")} nationally), and how much insurance adds to the monthly payment.`,
    datePublished: INSURANCE.datePublished,
    dateModified: INSURANCE.dateModified,
    dataSource: `Census ACS ${INSURANCE.acsYear} 1-year (B25141), Freddie Mac PMMS`,
  },
  {
    slug: COST_BURDEN.slug,
    path: COST_BURDEN.path,
    title: "Housing Cost Burden by State: Households Paying 30% or More of Income",
    description: `How many renters and owners spend 30% or more, and 50% or more, of income on housing, for all 50 states and DC. Nationally ${COST_BURDEN_US.allShare30.pct.toFixed(1)}% of households and ${COST_BURDEN_US.renterShare30.pct.toFixed(1)}% of renters.`,
    datePublished: COST_BURDEN.datePublished,
    dateModified: COST_BURDEN.dateModified,
    dataSource: `Census ACS ${COST_BURDEN.acsYear} 1-year (B25070, B25091), HUD definitions`,
  },
  {
    slug: RENT_VS_BUY.slug,
    path: RENT_VS_BUY.path,
    title: "Rent vs. Buy by State: Median Rent vs. the Payment on the Median Home",
    description: `What owning the median home costs a month at ${RENT_VS_BUY.mortgageRate.toFixed(2)}% against the median rent, with break-even mortgage rates and income shares, for all 50 states and DC.`,
    datePublished: RENT_VS_BUY.datePublished,
    dateModified: RENT_VS_BUY.dateModified,
    dataSource: `Census ACS ${RENT_VS_BUY.acsYear} 1-year, Freddie Mac PMMS`,
  },
  {
    slug: REPORT.slug,
    path: REPORT.path,
    title: "Mortgage Affordability by State: Median Home vs. Median Income",
    description: `What the monthly payment on each state's median home costs at ${REPORT.mortgageRate.toFixed(2)}%, as a share of median household income, for all 50 states and DC.`,
    datePublished: REPORT.datePublished,
    dateModified: REPORT.dateModified,
    dataSource: `Census ACS ${REPORT.acsYear} 1-year, Freddie Mac PMMS`,
  },
];
