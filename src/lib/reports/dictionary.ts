/**
 * Data dictionary for the nineteen CSV downloads.
 *
 * The rows are generated from each report's CSV_HEADER, so the dictionary always lists exactly the
 * columns the file has, in the file's order. TypeScript refuses to compile when a column has no entry
 * or an entry has no column. Margin-of-error columns (names containing "moe90") are not written by hand:
 * each one is the 90% margin of error of the column right before it, in that column's unit (percentage
 * points for a percent). Units are checked against the column name, so "_usd" cannot be described as a
 * percent. Meanings and table numbers restate the field comments in each report's data module and the
 * method notes on the report pages.
 */

import * as affordability from "./mortgage-affordability-by-state";
import * as rentVsBuy from "./rent-vs-buy-by-state";
import * as costBurden from "./housing-cost-burden-by-state";
import * as insurance from "./homeowners-insurance-by-state";
import * as cars from "./car-ownership-by-state";
import * as retirement from "./retirement-income-by-state";
import * as mortgageFree from "./mortgage-free-homeowners-by-state";
import * as sixFigure from "./six-figure-households-by-state";
import * as propertyTax from "./property-tax-by-state";
import * as selfEmployment from "./self-employment-by-state";
import * as commute from "./commute-time-by-state";
import * as investment from "./investment-income-by-state";
import * as education from "./education-earnings-by-state";
import * as homeownership from "./homeownership-rate-by-state";
import * as rentByBedroom from "./rent-by-bedroom-by-state";
import * as incomeByAge from "./income-by-age-by-state";
import * as millionHomes from "./million-dollar-homes-by-state";
import * as stay from "./length-of-homeownership-by-state";
import * as dualIncome from "./dual-income-families-by-state";
import { csvFilename } from "./csv";
import type { ReportSlug } from "./press";

export interface DictionaryRow {
  column: string;
  unit: string;
  meaning: string;
  /** ACS table and line, or the other source, the column comes from */
  tables: string;
  /** true for a 90% margin-of-error column */
  isMargin: boolean;
}

export interface Dictionary {
  slug: ReportSlug;
  filename: string;
  rows: DictionaryRow[];
}

interface Def {
  unit: string;
  meaning: string;
  tables: string;
}

const d = (unit: string, meaning: string, tables: string): Def => ({ unit, meaning, tables });

/** Columns that need a hand-written entry: not the identifier columns, not the margin-of-error columns. */
type Columns<H extends readonly string[]> = Exclude<H[number], `${string}moe90${string}` | `rank_${string}` | "state" | "abbr" | "fips">;

const USD = "US dollars";
const USD_YR = "US dollars per year";
const USD_MO = "US dollars per month";
const PCT = "percent";
const PTS = "percentage points";
const RANK = "rank, 1 to 51";
const TEXT = "text";
const CALC = "Calculated by CalcWise";
const NONE = "None (identifier)";

/** Identifier columns every file starts with. Only the rank column differs by report. */
const ids = (rankMeaning: string) => ({
  state: d(TEXT, "State name, DC, or United States (the last row of the file)", NONE),
  abbr: d(TEXT, "Two-letter abbreviation (US for the United States)", NONE),
  fips: d(TEXT, "Two-digit FIPS code of the state (00 for the United States)", NONE),
  rankColumn: d(RANK, `${rankMeaning}. Blank on the United States row`, CALC),
});

function checkUnit(column: string, unit: string) {
  const tokens = column.split("_");
  const has = (t: string) => tokens.includes(t);
  const bad = (why: string) => {
    throw new Error(`Data dictionary: column "${column}" has unit "${unit}", but ${why}`);
  };
  if (has("usd") && !unit.startsWith(USD)) bad("its name says US dollars");
  if (has("pct") && !has("moe90") && unit !== PCT) bad("its name says percent");
  if (has("pts") && unit !== PTS) bad("its name says percentage points");
  // "ratio_computed" counts households whose housing-cost ratio could be computed; it is not a ratio itself.
  if (has("ratio") && !has("computed") && !unit.startsWith("ratio")) bad("its name says ratio");
}

function build<H extends readonly string[]>(
  slug: ReportSlug,
  report: { slug: string; acsYear: number; csvVersion: number },
  header: H,
  rank: string,
  defs: Record<Columns<H>, Def>,
): Dictionary {
  const all: Record<string, Def> = { ...defs };
  const idDefs = ids(rank);
  const rows: DictionaryRow[] = [];

  if (!header[0]?.startsWith("rank_")) throw new Error(`Data dictionary: the first column of ${slug} is not the rank column`);

  header.forEach((column, i) => {
    if (column.includes("moe90")) {
      const prev = header[i - 1];
      if (!prev || prev.includes("moe90")) throw new Error(`Data dictionary: margin column "${column}" does not follow an estimate column`);
      const base = i === 0 ? undefined : rows[i - 1];
      if (!base) throw new Error(`Data dictionary: no estimate row for "${column}"`);
      const unit = base.unit === PCT ? PTS : base.unit;
      checkUnit(column, unit);
      rows.push({
        column,
        unit,
        meaning: `90% margin of error of ${prev}`,
        tables: base.tables,
        isMargin: true,
      });
      return;
    }
    let def: Def | undefined;
    if (i === 0) def = idDefs.rankColumn;
    else if (column === "state" || column === "abbr" || column === "fips") def = idDefs[column];
    else def = all[column];
    if (!def) throw new Error(`Data dictionary: no definition for column "${column}" of ${slug}`);
    checkUnit(column, def.unit);
    rows.push({ column, unit: def.unit, meaning: def.meaning, tables: def.tables, isMargin: false });
  });

  return { slug, filename: csvFilename(report), rows };
}

// ---- Mortgage affordability -----------------------------------------------------------------------------

const AF = affordability.REPORT;
const AF_CALC = "Calculated from B25077, B25103, B19013; Freddie Mac PMMS";

const mortgageAffordability = build(AF.slug, AF, affordability.CSV_HEADER, "1 = the payment on the median home takes the smallest share of income", {
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_property_tax_paid_usd: d(USD_YR, "Median real estate taxes paid by owner-occupied housing units", "B25103_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  down_payment_usd: d(USD, `Down payment on the median home: ${AF.downPaymentPct}% of the median home value`, AF_CALC),
  loan_amount_usd: d(USD, "Median home value minus the down payment", AF_CALC),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${AF.mortgageRateDate}, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_principal_interest_usd: d(USD_MO, `Principal and interest on the loan, ${AF.termYears}-year fixed at the report rate`, AF_CALC),
  monthly_property_tax_usd: d(USD_MO, "Median property tax paid divided by 12", "Calculated from B25103"),
  monthly_payment_usd: d(USD_MO, "Principal, interest, and property tax on the median home (homeowners insurance is not included)", AF_CALC),
  payment_share_of_gross_income_pct: d(PCT, "Monthly payment as a share of gross monthly income (median household income divided by 12)", AF_CALC),
  share_range_low_pct: d(PCT, "Low end of a conservative range for the payment share, using every input at its 90% margin of error", AF_CALC),
  share_range_high_pct: d(PCT, "High end of the same conservative range", AF_CALC),
  income_needed_at_28pct_usd: d(USD_YR, `Annual income at which the payment equals the ${AF.guidelinePct}% guideline share of gross income`, AF_CALC),
  price_to_income_ratio: d("ratio", "Median home value divided by median household income", "Calculated from B25077, B19013"),
  effective_property_tax_rate_pct: d(PCT, "Median property tax paid divided by median home value", "Calculated from B25103, B25077"),
  monthly_payment_at_year_ago_rate_usd: d(USD_MO, `The same monthly payment recalculated at the rate of a year earlier (${AF.mortgageRateYearAgo}%)`, AF_CALC),
  share_at_year_ago_rate_pct: d(PCT, "Payment at the year-ago rate as a share of gross monthly income", AF_CALC),
});

// ---- Rent vs. buy -----------------------------------------------------------------------------------------

const RB = rentVsBuy.REPORT;
const RB_CALC = "Calculated from B25077, B25103, B25064; Freddie Mac PMMS";

const rentVsBuyDict = build(RB.slug, RB, rentVsBuy.CSV_HEADER, "1 = the payment on the median home is closest to the median rent", {
  median_gross_rent_usd_per_month: d(USD_MO, "Median gross rent: contract rent plus tenant-paid utilities", "B25064_001"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_property_tax_paid_usd: d(USD_YR, "Median real estate taxes paid by owner-occupied housing units", "B25103_001"),
  down_payment_usd: d(USD, `Down payment on the median home: ${RB.downPaymentPct}% of the median home value`, "Calculated from B25077"),
  loan_amount_usd: d(USD, "Median home value minus the down payment", "Calculated from B25077"),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${RB.mortgageRateDate}, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_principal_interest_usd: d(USD_MO, `Principal and interest on the loan, ${RB.termYears}-year fixed at the report rate`, RB_CALC),
  monthly_property_tax_usd: d(USD_MO, "Median property tax paid divided by 12", "Calculated from B25103"),
  monthly_payment_usd: d(USD_MO, "Principal, interest, and property tax on the median home", RB_CALC),
  payment_minus_rent_usd: d(USD_MO, "Monthly payment minus median gross rent", RB_CALC),
  payment_to_rent_ratio: d("ratio", "Monthly payment divided by median gross rent", RB_CALC),
  ratio_range_low: d("ratio", "Low end of a conservative range for the payment-to-rent ratio, using every input at its 90% margin of error", RB_CALC),
  ratio_range_high: d("ratio", "High end of the same conservative range", RB_CALC),
  price_to_annual_rent_ratio: d("ratio", "Median home value divided by a year of median gross rent", "Calculated from B25077, B25064"),
  down_payment_in_years_of_rent: d("years of rent", "Down payment expressed in years of median gross rent", "Calculated from B25077, B25064"),
  first_year_principal_repaid_usd: d(USD, "Principal repaid during the first 12 payments", RB_CALC),
  monthly_interest_plus_tax_first_year_usd: d(USD_MO, "Average monthly interest plus property tax over the first year (excludes principal repaid)", RB_CALC),
  interest_plus_tax_to_rent_ratio: d("ratio", "That monthly interest plus property tax divided by median gross rent", RB_CALC),
  break_even_rate_pct: d(
    PCT,
    "Mortgage rate at which the payment on the median home equals the median rent. Blank when even a 0% loan would cost more than the rent",
    RB_CALC,
  ),
  rent_equivalent_home_price_usd: d(USD, "Price of a home whose payment equals the median rent at the report rate, using the state's property tax rate", RB_CALC),
  rent_equivalent_price_pct_of_median_value: d(PCT, "That price as a percent of the median home value", "Calculated from B25077, B25064, B25103"),
  median_renter_household_income_usd: d(USD_YR, "Median household income of renter-occupied households", "B25119_003"),
  median_owner_household_income_usd: d(USD_YR, "Median household income of owner-occupied households", "B25119_002"),
  rent_share_of_renter_income_pct: d(PCT, "Median rent as a percent of median renter-household income", "Calculated from B25064, B25119"),
  payment_share_of_owner_income_pct: d(PCT, "Monthly payment as a percent of median owner-household income", RB_CALC + ", B25119"),
  payment_share_of_renter_income_pct: d(PCT, "Monthly payment as a percent of median renter-household income: what a typical renter would pay to buy the median home", RB_CALC + ", B25119"),
  monthly_payment_at_year_ago_rate_usd: d(USD_MO, `The same monthly payment recalculated at the rate of a year earlier (${RB.mortgageRateYearAgo}%)`, RB_CALC),
  payment_to_rent_ratio_at_year_ago_rate: d("ratio", "Payment at the year-ago rate divided by median gross rent", RB_CALC),
});

// ---- Housing cost burden ------------------------------------------------------------------------------------

const CB = costBurden.REPORT;

const costBurdenDict = build(CB.slug, CB, costBurden.CSV_HEADER, "1 = the largest share of households paying 30% or more of income for housing", {
  all_households_30pct_or_more_share_pct: d(PCT, "Share of households paying 30% or more of income on housing: renters, owners with a mortgage, and owners without a mortgage, among those with a computed ratio", "B25070, B25091"),
  all_households_50pct_or_more_share_pct: d(PCT, "Share of households paying 50% or more of income on housing, same group", "B25070, B25091"),
  all_households_30pct_or_more_count: d("households", "Households paying 30% or more of income on housing", "B25070_007 to _010; B25091_008 to _011 and _019 to _022"),
  all_households_50pct_or_more_count: d("households", "Households paying 50% or more of income on housing", "B25070_010; B25091_011 and _022"),
  all_households_ratio_computed_count: d("households", "Households for which the housing-cost ratio was computed: renters plus owners with and without a mortgage", "B25070, B25091"),
  renter_households_total: d("renter-occupied housing units", "All renter-occupied housing units", "B25070_001"),
  renter_households_ratio_computed: d("renter households", "Renter households with a computed gross-rent ratio: the total minus the \"not computed\" row", "B25070_001 minus _011"),
  renter_30pct_or_more_count: d("renter households", "Renter households paying 30% or more of income in gross rent", "B25070_007 to _010"),
  renter_30pct_or_more_share_pct: d(PCT, "Renter households paying 30% or more, as a share of renter households with a computed ratio", "B25070"),
  renter_50pct_or_more_count: d("renter households", "Renter households paying 50% or more of income in gross rent", "B25070_010"),
  renter_50pct_or_more_share_pct: d(PCT, "Renter households paying 50% or more, as a share of renter households with a computed ratio", "B25070"),
  owner_households_total: d("owner-occupied housing units", "All owner-occupied housing units", "B25091_001"),
  owner_with_mortgage_ratio_computed: d("owner households", "Owners with a mortgage and a computed cost ratio", "B25091_002 minus _012"),
  owner_with_mortgage_30pct_or_more_count: d("owner households", "Owners with a mortgage whose selected monthly owner costs are 30% or more of income", "B25091_008 to _011"),
  owner_with_mortgage_30pct_or_more_share_pct: d(PCT, "That count as a share of owners with a mortgage and a computed ratio", "B25091"),
  owner_with_mortgage_50pct_or_more_count: d("owner households", "Owners with a mortgage whose costs are 50% or more of income", "B25091_011"),
  owner_with_mortgage_50pct_or_more_share_pct: d(PCT, "That count as a share of owners with a mortgage and a computed ratio", "B25091"),
  owner_without_mortgage_ratio_computed: d("owner households", "Owners without a mortgage and a computed cost ratio", "B25091_013 minus _023"),
  owner_without_mortgage_30pct_or_more_count: d("owner households", "Owners without a mortgage whose costs are 30% or more of income", "B25091_019 to _022"),
  owner_without_mortgage_30pct_or_more_share_pct: d(PCT, "That count as a share of owners without a mortgage and a computed ratio", "B25091"),
  owner_without_mortgage_50pct_or_more_count: d("owner households", "Owners without a mortgage whose costs are 50% or more of income", "B25091_022"),
  owner_without_mortgage_50pct_or_more_share_pct: d(PCT, "That count as a share of owners without a mortgage and a computed ratio", "B25091"),
  renter_share_of_all_households_pct: d(PCT, "Renter-occupied units as a percent of all occupied units", "B25070_001, B25091_001"),
  renter_share_of_households_paying_30pct_or_more_pct: d(PCT, "Renters as a percent of all households paying 30% or more", "B25070, B25091"),
  median_gross_rent_pct_of_income: d(PCT, "Median gross rent as a percentage of household income", "B25071_001"),
  median_owner_costs_pct_of_income_with_mortgage: d(PCT, "Median selected monthly owner costs as a percentage of income, owners with a mortgage", "B25092_002"),
  median_gross_rent_usd_per_month: d(USD_MO, "Median gross rent", "B25064_001"),
  median_renter_household_income_usd: d(USD_YR, "Median household income of renter-occupied households", "B25119_003"),
  income_needed_for_median_rent_at_30pct_usd: d(USD_YR, `Annual income at which the median rent is exactly ${CB.burdenPct}% of income`, "Calculated from B25064"),
  median_renter_income_vs_income_needed_pct: d(PCT, "Median renter household income relative to the income needed, in percent (negative means below)", "Calculated from B25119, B25064"),
});

// ---- Homeowners insurance ---------------------------------------------------------------------------------------

const IN = insurance.REPORT;
const IN_PAY = "Calculated from B25077, B25103, B25141, B19013; Freddie Mac PMMS";

const insuranceDict = build(IN.slug, IN, insurance.CSV_HEADER, "1 = the highest estimated median premium among owners with a mortgage", {
  owners_with_mortgage_count: d("owner-occupied housing units", "Owner-occupied units with a mortgage", "B25141_002"),
  estimated_median_annual_premium_with_mortgage_usd: d(
    USD_YR,
    "Estimated median annual premium, owners with a mortgage. The Census Bureau publishes brackets, not a median, so the median is placed by linear interpolation inside its bracket and rounded to the nearest $10",
    "B25141_003 to _014",
  ),
  median_premium_bracket_with_mortgage: d(TEXT, "The published annual-premium bracket that holds that median, owners with a mortgage", "B25141_003 to _014"),
  share_paying_3000_or_more_with_mortgage_pct: d(PCT, "Owners with a mortgage paying $3,000 or more a year, as a share of owners with a mortgage", "B25141_012 to _014 over _002"),
  share_paying_2000_or_more_with_mortgage_pct: d(PCT, "Owners with a mortgage paying $2,000 or more a year, as a share of owners with a mortgage", "B25141_010 to _014 over _002"),
  share_reporting_under_100_with_mortgage_pct: d(PCT, "Owners with a mortgage reporting less than $100 a year, as a share of owners with a mortgage", "B25141_003 over _002"),
  owners_without_mortgage_count: d("owner-occupied housing units", "Owner-occupied units without a mortgage", "B25141_015"),
  estimated_median_annual_premium_without_mortgage_usd: d(USD_YR, "Estimated median annual premium, owners without a mortgage, by the same interpolation", "B25141_016 to _027"),
  median_premium_bracket_without_mortgage: d(TEXT, "The published annual-premium bracket that holds that median, owners without a mortgage", "B25141_016 to _027"),
  share_paying_3000_or_more_without_mortgage_pct: d(PCT, "Owners without a mortgage paying $3,000 or more a year, as a share of owners without a mortgage", "B25141_025 to _027 over _015"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_property_tax_paid_usd: d(USD_YR, "Median real estate taxes paid", "B25103_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  premium_pct_of_median_home_value: d(PCT, "Estimated median premium as a percent of the median home value", "Calculated from B25141, B25077"),
  premium_to_property_tax_ratio: d("ratio", "Estimated median premium divided by the median property tax bill", "Calculated from B25141, B25103"),
  monthly_tax_plus_insurance_usd: d(USD_MO, "Median property tax plus estimated median premium, per month", "Calculated from B25103, B25141"),
  tax_plus_insurance_share_of_income_pct: d(PCT, "Median property tax plus estimated median premium, as a percent of median household income", "Calculated from B25103, B25141, B19013"),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${IN.mortgageRateDate}, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_principal_interest_usd: d(USD_MO, "Principal and interest on the loan for the median home at the report rate", IN_PAY),
  monthly_property_tax_usd: d(USD_MO, "Median property tax paid divided by 12", "Calculated from B25103"),
  monthly_insurance_usd: d(USD_MO, "Estimated median premium divided by 12", "Calculated from B25141"),
  monthly_payment_with_insurance_usd: d(USD_MO, "Principal, interest, property tax, and insurance", IN_PAY),
  payment_share_of_gross_income_with_insurance_pct: d(PCT, "Payment with insurance as a percent of gross monthly income", IN_PAY),
  monthly_payment_without_insurance_usd: d(USD_MO, "Principal, interest, and property tax only", IN_PAY),
  payment_share_of_gross_income_without_insurance_pct: d(PCT, "Payment without insurance as a percent of gross monthly income", IN_PAY),
  insurance_adds_pts_of_income: d(PTS, "Percentage points of income that insurance adds to the payment", IN_PAY),
  income_needed_at_28pct_with_insurance_usd: d(USD_YR, `Annual income at which the full payment equals the ${IN.guidelinePct}% guideline share of gross income`, IN_PAY),
});

// ---- Car ownership ----------------------------------------------------------------------------------------------

const CO = cars.REPORT;
const AAA_NOTE = `AAA Your Driving Costs ${cars.AAA.year}, national figure applied to every state`;

const carDict = build(CO.slug, CO, cars.CSV_HEADER, "1 = the most vehicles per household", {
  households: d("households", "Occupied housing units (households)", "B25044_001"),
  vehicles_available_total: d("vehicles", "Aggregate number of vehicles available to all occupied housing units", "B25046_001"),
  vehicles_per_household: d("vehicles per household", "Vehicles available per household, all households", "B25046_001 over B25044_001"),
  vehicles_per_household_with_a_vehicle: d("vehicles per household", "Vehicles available per household that has at least one", "B25046_001 over B25044"),
  households_no_vehicle_pct: d(PCT, "Households with no vehicle available, owners and renters together", "B25044"),
  households_1_vehicle_pct: d(PCT, "Households with 1 vehicle available", "B25044"),
  households_2_vehicles_pct: d(PCT, "Households with 2 vehicles available", "B25044"),
  households_3_plus_vehicles_pct: d(PCT, "Households with 3 or more vehicles available", "B25044"),
  households_2_plus_vehicles_pct: d(PCT, "Households with 2 or more vehicles available", "B25044"),
  owner_households_no_vehicle_pct: d(PCT, "Owner-occupied households with no vehicle, as a share of owner-occupied households", "B25044_003 over _002"),
  renter_households_no_vehicle_pct: d(PCT, "Renter-occupied households with no vehicle, as a share of renter-occupied households", "B25044_010 over _009"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  aaa_insurance_plus_fuel_per_vehicle_usd: d(USD_YR, `Insurance plus fuel for one new vehicle driven ${cars.AAA.milesPerYear.toLocaleString("en-US")} miles a year; the same value in every row`, AAA_NOTE),
  insurance_plus_fuel_average_car_household_usd: d(USD_YR, "AAA insurance plus fuel for the vehicles of the average household that has a vehicle", `${AAA_NOTE}; B25046, B25044`),
  insurance_plus_fuel_share_of_income_pct: d(PCT, "That amount as a percent of median household income", `${AAA_NOTE}; B19013`),
  aaa_running_cost_per_vehicle_usd: d(USD_YR, "Insurance, fuel, maintenance, and registration for one vehicle: what a paid-off vehicle costs to keep on the road; the same value in every row", AAA_NOTE),
  running_cost_average_car_household_usd: d(USD_YR, "That running cost for the vehicles of the average household that has a vehicle", `${AAA_NOTE}; B25046, B25044`),
  running_cost_share_of_income_pct: d(PCT, "That amount as a percent of median household income", `${AAA_NOTE}; B19013`),
  aaa_all_in_one_new_vehicle_share_of_income_pct: d(PCT, "AAA all-in cost of one new vehicle as a percent of median household income", `${AAA_NOTE}; B19013`),
  vehicles_inside_10pct_line_at_median_income: d("vehicles", `How many vehicles' worth of AAA insurance and fuel fit inside the ${CO.guidelinePct}% line at the median income`, `${AAA_NOTE}; B19013`),
});

// ---- Social Security and retirement income ----------------------------------------------------------------------------

const RT = retirement.REPORT;

const retirementDict = build(RT.slug, RT, retirement.CSV_HEADER, "1 = the most Social Security plus retirement income per household", {
  households: d("households", "Households", "B19055_001"),
  households_with_social_security: d("households", "Households with Social Security income", "B19055_002"),
  households_with_social_security_pct: d(PCT, "Households with Social Security income as a share of all households", "B19055"),
  social_security_aggregate_usd: d(USD, "Aggregate Social Security income of households", "B19065_001"),
  social_security_mean_per_recipient_household_usd: d(USD_YR, "Mean Social Security income of the households that receive it: aggregate divided by households with the income", "B19065_001 over B19055_002"),
  social_security_mean_per_recipient_household_monthly_usd: d(USD_MO, "That mean divided by 12", "B19065_001 over B19055_002"),
  households_with_retirement_income: d("households", "Households with retirement, survivor, or disability income", "B19059_002"),
  households_with_retirement_income_pct: d(PCT, "Households with retirement, survivor, or disability income as a share of all households", "B19059"),
  retirement_income_aggregate_usd: d(USD, "Aggregate retirement, survivor, and disability income of households", "B19069_001"),
  retirement_income_mean_per_recipient_household_usd: d(USD_YR, "Mean retirement income of the households that receive it: aggregate divided by households with the income", "B19069_001 over B19059_002"),
  social_security_plus_retirement_per_household_usd: d(USD_YR, "Social Security plus retirement dollars per household, counting households with none", "B19065_001, B19069_001, B19055_001"),
  households_with_65plus_member_pct: d(PCT, "Households with one or more people 65 years and over, as a share of all households", "B11007_002"),
  median_income_householder_65plus_usd: d(USD_YR, "Median household income of householders 65 years and over", "B19049_005"),
  median_household_income_all_ages_usd: d(USD_YR, "Median household income, all ages", "B19013_001"),
});

// ---- Mortgage-free homeowners -----------------------------------------------------------------------------------------

const MF = mortgageFree.REPORT;

const mortgageFreeDict = build(MF.slug, MF, mortgageFree.CSV_HEADER, "1 = the highest share of owners without a mortgage", {
  owner_households: d("owner-occupied households", "Owner-occupied households", "B25081_001"),
  owners_without_mortgage: d("owner-occupied households", "Owners without a mortgage (owned free and clear of debt)", "B25081_009"),
  owners_without_mortgage_pct: d(PCT, "Owners without a mortgage as a share of owner households", "B25081"),
  owners_with_mortgage: d("owner-occupied households", "Owners with a mortgage, contract to purchase, or similar debt", "B25081_002"),
  owners_with_mortgage_pct: d(PCT, "Owners with a mortgage as a share of owner households", "B25081"),
  owners_with_second_mortgage_or_home_equity_loan: d("owner-occupied households", "Owners with a second mortgage or a home equity loan, with or without a first mortgage", "B25081_004 plus _008"),
  owners_with_second_mortgage_or_home_equity_loan_pct_of_all_owners: d(PCT, "Owners with a second mortgage or home equity loan as a share of all owner households", "B25081"),
  owners_with_second_mortgage_or_home_equity_loan_pct_of_owners_with_mortgage: d(PCT, "Owners with a second mortgage or home equity loan as a share of owners with a mortgage", "B25081"),
  owners_65plus: d("owner-occupied households", "Owner households with a householder 65 and over", "B25027_008, _009, _016, _017"),
  owners_65plus_with_mortgage_pct: d(PCT, "Owners with a householder 65 and over that still have a mortgage, as a share of owners in that age group", "B25027_008 and _009 over _008, _009, _016, _017"),
  owners_55_to_64_with_mortgage_pct: d(PCT, "Owners with a householder 55 to 64 that have a mortgage, as a share of owners in that age group", "B25027_006 and _007 over _006, _007, _014, _015"),
  owners_under_45_with_mortgage_pct: d(PCT, "Owners with a householder under 45 that have a mortgage, as a share of owners in that age group", "B25027_003, _004 over _003, _004, _011, _012"),
  median_monthly_owner_cost_with_mortgage_usd: d(USD_MO, "Median selected monthly owner costs, owners with a mortgage", "B25088_002"),
  median_monthly_owner_cost_without_mortgage_usd: d(USD_MO, "Median selected monthly owner costs, owners without a mortgage", "B25088_003"),
  median_cost_without_mortgage_as_pct_of_median_cost_with_mortgage: d(PCT, "Median cost without a mortgage divided by median cost with one, as a percent", "B25088_003 over _002"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  median_real_estate_taxes_usd_per_year: d(USD_YR, "Median real estate taxes paid", "B25103_001"),
  avg_monthly_social_security_per_recipient_household_usd: d(USD_MO, "Average monthly Social Security income of households that receive it, from the retirement income report", "B19065_001 over B19055_002, divided by 12"),
  median_owner_cost_with_mortgage_as_pct_of_avg_monthly_social_security: d(PCT, "Median monthly owner cost with a mortgage divided by the average monthly Social Security amount, as a percent", "B25088_002; B19065_001 and B19055_002"),
});

// ---- Six-figure households --------------------------------------------------------------------------------------------

const SF = sixFigure.REPORT;
const SF_PAY = `Calculated from B25077, B25103, B19013; Freddie Mac PMMS (affordability report's rate, week of ${sixFigure.AFFORDABILITY_PINNED.rateDate})`;

const sixFigureDict = build(SF.slug, SF, sixFigure.CSV_HEADER, "1 = the highest share of households with income of $100,000 or more", {
  households: d("households", "Households in the income distribution", "B19001_001"),
  households_100k_plus: d("households", "Households with income of $100,000 or more", "B19001_014 to _017"),
  households_100k_plus_pct: d(PCT, "Households with income of $100,000 or more as a share of all households", "B19001"),
  households_150k_plus_pct: d(PCT, "Households with income of $150,000 or more as a share of all households", "B19001_016 and _017"),
  households_200k_plus_pct: d(PCT, "Households with income of $200,000 or more as a share of all households", "B19001_017"),
  households_under_50k_pct: d(PCT, "Households with income under $50,000 as a share of all households", "B19001_002 to _010"),
  percentile_of_a_100k_household_pct_below: d(PCT, "Share of households with income under $100,000: the percentile at which a $100,000 household sits", "B19001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  quintile1_upper_limit_usd: d(USD_YR, "Upper limit of the lowest household income quintile", "B19080_001"),
  quintile2_upper_limit_usd: d(USD_YR, "Upper limit of the second household income quintile", "B19080_002"),
  quintile3_upper_limit_usd: d(USD_YR, "Upper limit of the third household income quintile", "B19080_003"),
  top_quintile_lower_limit_usd: d(USD_YR, "Upper limit of the fourth quintile, which is the lower limit of the top quintile", "B19080_004"),
  top_5pct_lower_limit_usd: d(USD_YR, "Lower limit of the top 5 percent of households. The Census Bureau top-codes it at $250,001, which means $250,000 or more; no margin of error is published for it", "B19080_005"),
  top_5pct_lower_limit_is_top_coded_250000_or_more: d(TEXT, "yes when the top 5 percent limit is top-coded at $250,000 or more, otherwise no", "B19080_005"),
  gini_index: d("index, 0 to 1", "Gini index of income inequality: 0 is equal, 1 is one household having everything", "B19083_001"),
  median_earnings_men_full_time_year_round_usd: d(USD_YR, "Median earnings of men who worked full-time, year-round", "B20017_003"),
  median_earnings_women_full_time_year_round_usd: d(USD_YR, "Median earnings of women who worked full-time, year-round", "B20017_006"),
  women_to_men_median_earnings_pct: d(PCT, "Median earnings of women who work full-time, year-round, divided by the same for men, as a percent", "B20017_006 over _003"),
  median_gross_rent_usd_per_month: d(USD_MO, "Median gross rent, from the rent vs. buy report", "B25064_001"),
  median_rent_as_pct_of_100k: d(PCT, `Median monthly rent times 12 as a percent of the benchmark income of $${SF.benchmarkIncome.toLocaleString("en-US")}`, "Calculated from B25064"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units, from the mortgage affordability report", "B25077_001"),
  payment_on_median_home_usd_per_month: d(USD_MO, `Principal, interest, and property tax on the median home (${sixFigure.AFFORDABILITY_PINNED.downPaymentPct}% down, ${sixFigure.AFFORDABILITY_PINNED.rate.toFixed(2)}%, the affordability report's terms)`, SF_PAY),
  payment_as_pct_of_100k: d(PCT, `That payment times 12 as a percent of the benchmark income of $${SF.benchmarkIncome.toLocaleString("en-US")}`, SF_PAY),
  income_needed_for_median_home_at_28pct_usd: d(USD_YR, `Annual income at which the payment equals the affordability report's ${sixFigure.AFFORDABILITY_PINNED.guidelinePct}% guideline`, SF_PAY),
});

// ---- Property tax ------------------------------------------------------------------------------------------------------

const PT = propertyTax.REPORT;

const propertyTaxDict = build(PT.slug, PT, propertyTax.CSV_HEADER, "1 = the highest median property tax bill", {
  owner_occupied_units: d("owner-occupied housing units", "Owner-occupied housing units", "B25102_001"),
  median_property_tax_usd: d(USD_YR, "Median real estate taxes paid, all owners", "B25103_001"),
  median_property_tax_with_mortgage_usd: d(USD_YR, "Median real estate taxes paid, owners with a mortgage", "B25103_002"),
  median_property_tax_without_mortgage_usd: d(USD_YR, "Median real estate taxes paid, owners without a mortgage", "B25103_003"),
  mean_property_tax_among_owners_with_a_bill_usd: d(USD_YR, "Aggregate real estate taxes divided by the owners who report a bill: all owners minus the \"no real estate taxes paid\" bracket", "B25090_001; B25102"),
  effective_rate_median_tax_over_median_home_value_pct: d(PCT, "Median tax divided by median home value. A ratio of two medians, not the median of each home's own rate", "B25103_001 over B25077"),
  median_property_tax_pct_of_median_household_income: d(PCT, "Median tax as a percent of median household income", "B25103_001 over B19013"),
  tax_on_400000_home_at_state_effective_rate_usd: d(USD_YR, `The state's effective rate applied to a round home value of $${PT.illustrativeHome.toLocaleString("en-US")}`, "Calculated from B25103, B25077"),
  owners_paying_under_800_pct: d(PCT, "Owners whose bill is under $800, as a share of all owners", "B25102_003 and _010 over _001"),
  owners_paying_3000_or_more_pct: d(PCT, "Owners whose bill is $3,000 or more, as a share of all owners", "B25102_007 and _014 over _001"),
  owners_reporting_no_property_tax_pct: d(PCT, "Owners who report no real estate taxes paid, as a share of all owners", "B25102_008 and _015 over _001"),
  aggregate_property_tax_usd: d(USD, "Aggregate real estate taxes paid by owner-occupied units", "B25090_001"),
  aggregate_property_tax_pct_of_us: d(PCT, "This place's share of all property tax paid by U.S. owner-occupants", "B25090_001"),
  owner_occupied_units_pct_of_us: d(PCT, "This place's share of all U.S. owner-occupied homes", "B25102_001"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
});

// ---- Self-employment ----------------------------------------------------------------------------------------------------

const SE = selfEmployment.REPORT;

const selfEmploymentDict = build(SE.slug, SE, selfEmployment.CSV_HEADER, "1 = the largest share of workers who are self-employed", {
  employed_workers_16plus: d("workers", "Civilian employed workers 16 and over", "B24080_001"),
  self_employed_workers: d("workers", "Self-employed workers: incorporated plus unincorporated own business", "B24080_005, _010, _015, _020"),
  self_employed_workers_pct_of_workers: d(PCT, "Self-employed workers as a share of all employed workers", "B24080"),
  self_employed_incorporated_workers: d("workers", "Workers self-employed in an own incorporated business", "B24080_005 plus _015"),
  self_employed_unincorporated_workers: d("workers", "Workers self-employed in an own unincorporated business", "B24080_010 plus _020"),
  unincorporated_pct_of_self_employed: d(PCT, "Unincorporated self-employed workers as a share of the self-employed", "B24080"),
  women_self_employed_workers: d("workers", "Women among the self-employed workers", "B24080_015 plus _020"),
  women_pct_of_self_employed: d(PCT, "Women as a share of the self-employed", "B24080"),
  women_pct_of_all_workers: d(PCT, "Women as a share of all employed workers", "B24080_012 over _001"),
  households: d("households", "Households", "B19053_001"),
  households_with_self_employment_income: d("households", "Households with self-employment income", "B19053_002"),
  households_with_self_employment_income_pct: d(PCT, "Households with self-employment income as a share of all households", "B19053"),
  self_employment_income_aggregate_usd: d(USD, "Aggregate self-employment income of households: net of expenses, losses counted as negative amounts", "B19063_001"),
  self_employment_income_mean_per_household_with_it_usd: d(USD_YR, "Mean self-employment income of the households that report it: aggregate divided by households with the income", "B19063_001 over B19053_002"),
  households_with_wage_income: d("households", "Households with wage or salary income", "B19052_002"),
  wage_income_mean_per_household_with_it_usd: d(USD_YR, "Mean wage and salary income of the households that report it", "B19062_001 over B19052_002"),
  self_employment_pct_of_self_employment_plus_wage_income: d(PCT, "Self-employment income as a share of self-employment plus wage and salary income, all households", "B19063_001, B19062_001"),
  se_tax_on_mean_self_employment_income_2026_rules_usd: d(
    USD_YR,
    `Self-employment tax on the mean self-employment income under the ${selfEmployment.SE_TAX_BASIS.taxYear} rules (IRC 1401 and 1402), applied to the income the ACS measured`,
    "Calculated from B19063_001, B19053_002; IRS and SSA rules",
  ),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
});

// ---- Commute time -------------------------------------------------------------------------------------------------------

const CT = commute.REPORT;
const CT_HOURS = `Calculated from B08013, B08303: one-way mean doubled for the round trip and multiplied by ${CT.commuteDays} commuting days`;

const commuteDict = build(CT.slug, CT, commute.CSV_HEADER, "1 = the longest mean one-way commute", {
  workers_16plus: d("workers", "Workers 16 and over, all means of transportation including worked from home", "B08301_001"),
  workers_who_commute: d("workers", "Workers 16 and over who did not work from home: the people the travel-time figures describe", "B08303_001"),
  mean_one_way_commute_minutes: d("minutes", "Mean one-way travel time to work of workers who did not work from home: aggregate minutes divided by commuters", "B08013_001 over B08303_001"),
  round_trip_commute_hours_per_year: d("hours per year", `Mean one-way commute doubled for the round trip and multiplied by ${CT.commuteDays} commuting days (5 days a week for 50 weeks), converted to hours`, CT_HOURS),
  effective_hourly_pay_drop_pct: d(PCT, `Share of an hour of pay lost when the round trip counts as time given to the job: commute hours divided by (${CT.commuteDays} days of ${CT.workdayHours} hours on the job plus commute hours)`, CT_HOURS),
  commuters_under_15_minutes_pct: d(PCT, "Commuters whose one-way trip is under 15 minutes, as a share of commuters", "B08303_002 to _004 over _001"),
  commuters_15_to_29_minutes_pct: d(PCT, "Commuters whose one-way trip is 15 to 29 minutes, as a share of commuters", "B08303_005 to _007 over _001"),
  commuters_30_to_44_minutes_pct: d(PCT, "Commuters whose one-way trip is 30 to 44 minutes, as a share of commuters", "B08303_008 to _010 over _001"),
  commuters_45_to_59_minutes_pct: d(PCT, "Commuters whose one-way trip is 45 to 59 minutes, as a share of commuters", "B08303_011 over _001"),
  commuters_60_to_89_minutes_pct: d(PCT, "Commuters whose one-way trip is 60 to 89 minutes, as a share of commuters", "B08303_012 over _001"),
  commuters_90_plus_minutes_pct: d(PCT, "Commuters whose one-way trip is 90 minutes or more, as a share of commuters", "B08303_013 over _001"),
  commuters_60_plus_minutes: d("workers", "Commuters whose one-way trip is 60 minutes or more", "B08303_012 plus _013"),
  commuters_60_plus_minutes_pct: d(PCT, "Commuters whose one-way trip is 60 minutes or more, as a share of commuters", "B08303_012 and _013 over _001"),
  worked_from_home_workers: d("workers", "Workers 16 and over who worked from home", "B08301_021"),
  worked_from_home_pct: d(PCT, "Workers who worked from home as a share of all workers 16 and over", "B08301_021 over _001"),
  drove_alone_pct: d(PCT, "Workers who drove alone in a car, truck, or van, as a share of all workers", "B08301_003 over _001"),
  carpooled_pct: d(PCT, "Workers who carpooled, as a share of all workers", "B08301_004 over _001"),
  public_transit_pct: d(PCT, "Workers who took public transportation (bus, subway, commuter rail, light rail, ferry; taxicab excluded), as a share of all workers", "B08301_010 over _001"),
  walked_or_bicycled_pct: d(PCT, "Workers who walked or bicycled, as a share of all workers", "B08301_018 and _019 over _001"),
  other_means_pct: d(PCT, "Workers who used a taxi or ride-hailing service, a motorcycle, or another means, as a share of all workers", "B08301_016, _017, _020 over _001"),
  median_earnings_all_workers_usd: d(USD_YR, "Median earnings in the past 12 months of workers 16 and over with earnings, in 2025 dollars", "B08121_001"),
  median_earnings_drove_alone_usd: d(USD_YR, "Median earnings of workers who drove alone", "B08121_002"),
  median_earnings_worked_from_home_usd: d(USD_YR, "Median earnings of workers who worked from home", "B08121_007"),
  worked_from_home_to_drove_alone_earnings_ratio: d("ratio", "Median earnings of workers who worked from home divided by median earnings of workers who drove alone", "B08121_007 over _002"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
});

// ---- Investment income --------------------------------------------------------------------------------------------------

const IV = investment.REPORT;

const investmentDict = build(IV.slug, IV, investment.CSV_HEADER, "1 = the most investment income per household", {
  households: d("households", "Households", "B19054_001"),
  households_with_investment_income: d("households", "Households with interest, dividends, or net rental income", "B19054_002"),
  households_with_investment_income_pct: d(PCT, "Households with interest, dividends, or net rental income as a share of all households", "B19054"),
  investment_income_aggregate_usd: d(USD, "Aggregate interest, dividends, and net rental income of households in the past 12 months, in 2025 dollars. The Census Bureau rounds it to a multiple of $100", "B19064_001"),
  investment_income_mean_per_recipient_household_usd: d(USD_YR, "Mean interest, dividend, and net rental income of the households that report it: aggregate divided by households with the income", "B19064_001 over B19054_002"),
  investment_income_per_household_usd: d(USD_YR, "Aggregate investment income divided by all households, counting households with none", "B19064_001 over B19054_001"),
  investment_income_pct_of_aggregate_household_income: d(PCT, "Aggregate interest, dividends, and net rental income as a share of the aggregate income of all households from every source", "B19064_001 over B19025_001"),
  aggregate_household_income_usd: d(USD, "Aggregate income of all households from every source in the past 12 months, in 2025 dollars. The Census Bureau rounds it to a multiple of $100", "B19025_001"),
  implied_balance_per_household_at_assumed_yield_usd: d(USD, `Investment income per household divided by an assumed yield of ${IV.yieldPct}%: a what-if for the money that would produce it, not a measured balance`, "Calculated from B19064_001, B19054_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
});

// ---- Education and earnings ---------------------------------------------------------------------------------------------

const ED = education.REPORT;
const ED_LOAN = `What-if, the same in every row: a $${ED.loanBalance.toLocaleString("en-US")} balance at ${ED.loanRatePct.toFixed(2)}%, standard ${ED.loanTermYears}-year plan; Federal Student Aid rate for 2026-27`;

const educationDict = build(ED.slug, ED, education.CSV_HEADER, "1 = the largest dollar premium of a bachelor's degree over a high school diploma", {
  population_25plus: d("people", "Population 25 years and over", "B15003_001"),
  bachelors_degree_or_higher_pct: d(PCT, "People 25 and over with a bachelor's, master's, professional, or doctorate degree, as a share of people 25 and over", "B15003_020 to _023 over _001"),
  less_than_high_school_pct: d(PCT, "People 25 and over who did not graduate from high school, as a share of people 25 and over", "B15003_002 to _014 over _001"),
  high_school_graduate_pct: d(PCT, "People 25 and over whose highest attainment is a high school diploma or a GED, as a share of people 25 and over", "B15003_015, _016 over _001"),
  some_college_or_associate_pct: d(PCT, "People 25 and over whose highest attainment is some college or an associate's degree, as a share of people 25 and over", "B15003_017 to _019 over _001"),
  bachelors_degree_pct: d(PCT, "People 25 and over whose highest attainment is a bachelor's degree, as a share of people 25 and over", "B15003_020 over _001"),
  graduate_or_professional_degree_pct: d(PCT, "People 25 and over whose highest attainment is a master's, professional, or doctorate degree, as a share of people 25 and over", "B15003_021 to _023 over _001"),
  median_earnings_all_25plus_usd: d(USD_YR, "Median earnings in the past 12 months of people 25 and over with earnings, in 2025 dollars. Includes part-time and part-year workers", "B20004_001"),
  median_earnings_less_than_high_school_usd: d(USD_YR, "Median earnings of people 25 and over with earnings whose highest attainment is less than high school", "B20004_002"),
  median_earnings_high_school_graduate_usd: d(USD_YR, "Median earnings of people 25 and over with earnings whose highest attainment is a high school diploma or equivalent", "B20004_003"),
  median_earnings_some_college_or_associate_usd: d(USD_YR, "Median earnings of people 25 and over with earnings whose highest attainment is some college or an associate's degree", "B20004_004"),
  median_earnings_bachelors_degree_usd: d(USD_YR, "Median earnings of people 25 and over with earnings whose highest attainment is a bachelor's degree", "B20004_005"),
  median_earnings_graduate_or_professional_usd: d(USD_YR, "Median earnings of people 25 and over with earnings whose highest attainment is a graduate or professional degree", "B20004_006"),
  bachelors_premium_over_high_school_usd: d(USD_YR, "Median earnings with a bachelor's degree minus median earnings with a high school diploma: a difference between two groups, not what a degree causes", "B20004_005 minus _003"),
  bachelors_to_high_school_earnings_ratio: d("ratio", "Median earnings with a bachelor's degree divided by median earnings with a high school diploma", "B20004_005 over _003"),
  graduate_premium_over_bachelors_usd: d(USD_YR, "Median earnings with a graduate or professional degree minus median earnings with a bachelor's degree", "B20004_006 minus _005"),
  bachelors_premium_over_assumed_career_usd: d(USD, `The bachelor's premium held for ${ED.careerYears} years: a what-if with no discounting, raises, or tax`, "B20004_005 minus _003, times the assumed years"),
  unemployment_rate_less_than_high_school_pct: d(PCT, "Unemployed civilians 25 to 64 with less than high school, as a share of their civilian labor force", "B23006_007 over _005"),
  unemployment_rate_high_school_graduate_pct: d(PCT, "Unemployed civilians 25 to 64 with a high school diploma or equivalent, as a share of their civilian labor force", "B23006_014 over _012"),
  unemployment_rate_some_college_or_associate_pct: d(PCT, "Unemployed civilians 25 to 64 with some college or an associate's degree, as a share of their civilian labor force", "B23006_021 over _019"),
  unemployment_rate_bachelors_degree_or_higher_pct: d(PCT, "Unemployed civilians 25 to 64 with a bachelor's degree or higher, as a share of their civilian labor force", "B23006_028 over _026"),
  employment_rate_less_than_high_school_pct: d(PCT, "Employed civilians as a share of all people 25 to 64 with less than high school", "B23006_006 over _002"),
  employment_rate_high_school_graduate_pct: d(PCT, "Employed civilians as a share of all people 25 to 64 with a high school diploma or equivalent", "B23006_013 over _009"),
  employment_rate_some_college_or_associate_pct: d(PCT, "Employed civilians as a share of all people 25 to 64 with some college or an associate's degree", "B23006_020 over _016"),
  employment_rate_bachelors_degree_or_higher_pct: d(PCT, "Employed civilians as a share of all people 25 to 64 with a bachelor's degree or higher", "B23006_027 over _023"),
  assumed_loan_monthly_payment_usd: d(USD_MO, `Monthly payment on the what-if loan. ${ED_LOAN}`, "Calculated by CalcWise; Federal Student Aid"),
  assumed_loan_payments_pct_of_bachelors_median_earnings: d(PCT, `A year of what-if loan payments as a share of the median earnings of workers with a bachelor's degree. ${ED_LOAN}`, "Calculated from B20004_005; Federal Student Aid"),
  assumed_loan_total_payments_in_years_of_bachelors_premium: d("years", `All payments on the what-if loan divided by the bachelor's premium (before tax). ${ED_LOAN}`, "Calculated from B20004_005 and _003; Federal Student Aid"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
});

// ---- Homeownership ------------------------------------------------------------------------------------------------------

const HW = homeownership.REPORT;
const HW_RATE = (group: string, cells: string) =>
  `Owner-occupied homes headed by a householder ${group} as a share of all occupied homes headed by someone in that age group (owners plus renters)`;
const HW_HH = (group: string) => `Occupied housing units (owners plus renters) headed by a householder ${group}`;

const homeownershipDict = build(HW.slug, HW, homeownership.CSV_HEADER, "1 = the highest share of households that own their home", {
  households: d("households", "Occupied housing units, which is the number of households", "B25003_001"),
  owner_occupied_households: d("households", "Owner-occupied housing units, with or without a mortgage", "B25003_002"),
  renter_occupied_households: d("households", "Renter-occupied housing units, with or without cash rent", "B25003_003"),
  homeownership_rate_pct: d(PCT, "Owner-occupied housing units as a share of all occupied housing units", "B25003_002 over _001"),
  homeownership_rate_householders_under_35_pct: d(PCT, HW_RATE("under 35 (15 to 24 and 25 to 34)", ""), "B25007_003, _004 over _003, _004, _013, _014"),
  homeownership_rate_householders_35_to_44_pct: d(PCT, HW_RATE("35 to 44", ""), "B25007_005 over _005 and _015"),
  homeownership_rate_householders_45_to_54_pct: d(PCT, HW_RATE("45 to 54", ""), "B25007_006 over _006 and _016"),
  homeownership_rate_householders_55_to_64_pct: d(PCT, HW_RATE("55 to 64 (55 to 59 and 60 to 64)", ""), "B25007_007, _008 over _007, _008, _017, _018"),
  homeownership_rate_householders_65_plus_pct: d(PCT, HW_RATE("65 and over (65 to 74, 75 to 84, 85 and over)", ""), "B25007_009 to _011 over _009 to _011 and _019 to _021"),
  households_headed_under_35: d("households", HW_HH("under 35"), "B25007_003, _004, _013, _014"),
  households_headed_35_to_44: d("households", HW_HH("35 to 44"), "B25007_005 and _015"),
  households_headed_45_to_54: d("households", HW_HH("45 to 54"), "B25007_006 and _016"),
  households_headed_55_to_64: d("households", HW_HH("55 to 64"), "B25007_007, _008, _017, _018"),
  households_headed_65_plus: d("households", HW_HH("65 and over"), "B25007_009 to _011 and _019 to _021"),
  homeownership_rate_gap_65_plus_minus_under_35_pts: d(PTS, "Homeownership rate of householders 65 and over minus the rate of householders under 35, in percentage points", "Calculated from B25007"),
  owner_households_headed_65_plus_pct_of_owners: d(PCT, "Owner-occupied homes headed by a householder 65 and over as a share of all owner-occupied homes", "B25007_009 to _011 over B25003_002"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  down_payment_at_3_5_percent_of_median_home_usd: d(
    USD,
    `What-if, the same share in every row: ${HW.downPaymentLowPct}% of the median home value, the smallest down payment on an FHA-insured loan for a borrower with a credit score of 580 or higher`,
    "Calculated from B25077_001; FDIC 203(b) summary",
  ),
  down_payment_at_20_percent_of_median_home_usd: d(
    USD,
    `What-if, the same share in every row: ${HW.downPaymentHighPct}% of the median home value, the usual down payment that avoids private mortgage insurance on a conventional loan`,
    "Calculated from B25077_001",
  ),
  down_payment_at_20_percent_in_years_of_median_household_income: d(
    "years",
    `The ${HW.downPaymentHighPct}% down payment on the median home divided by median household income, in years of that income before tax. A what-if that mixes two medians`,
    "Calculated from B25077_001, B19013_001",
  ),
});

// ---- Rent by bedroom count ----------------------------------------------------------------------------------------------

const RN = rentByBedroom.REPORT;
const RN_GROSS = "contract rent plus the tenant-paid cost of electricity, gas, water, sewer, and fuel";
const RN_NEED = (size: string) =>
  `Annual income at which twelve months of the median ${size} gross rent equals ${RN.rentSharePct}% of income (the 30% line of the housing cost burden report)`;
const RN_HOURLY = (size: string) =>
  `The income needed for the median ${size} rent expressed as an hourly wage, divided by ${RN.hoursPerYear.toLocaleString("en-US")} paid hours (40 hours for 52 weeks, the hourly-to-salary calculator default)`;
const RN_MIX = (size: string) => `Renter-occupied housing units with ${size} as a share of all renter-occupied units, including the few that pay no cash rent`;

const rentByBedroomDict = build(RN.slug, RN, rentByBedroom.CSV_HEADER, "1 = the highest median gross rent for 2 bedrooms", {
  median_gross_rent_all_usd: d(USD_MO, `Median gross rent of all renter-occupied units that pay cash rent, any size: ${RN_GROSS}. Equals the median in the rent-vs-buy report`, "B25031_001 (equals B25064_001)"),
  median_gross_rent_studio_usd: d(USD_MO, `Median gross rent of studios (the Census Bureau's "no bedroom" row): ${RN_GROSS}`, "B25031_002"),
  median_gross_rent_1_bedroom_usd: d(USD_MO, "Median gross rent of 1-bedroom units", "B25031_003"),
  median_gross_rent_2_bedroom_usd: d(USD_MO, "Median gross rent of 2-bedroom units. The report ranks places by this figure", "B25031_004"),
  median_gross_rent_3_bedroom_usd: d(USD_MO, "Median gross rent of 3-bedroom units", "B25031_005"),
  median_gross_rent_4_bedroom_usd: d(USD_MO, "Median gross rent of 4-bedroom units. In DC the Census Bureau publishes it as $3,500+: the file shows 3500 and leaves the margin blank", "B25031_006"),
  median_gross_rent_5_plus_bedroom_usd: d(USD_MO, "Median gross rent of units with 5 or more bedrooms. Margins are wide in most small states", "B25031_007"),
  rent_step_1_to_2_bedroom_usd: d(USD_MO, "Median rent for 2 bedrooms minus median rent for 1 bedroom: what the second bedroom adds, comparing two medians, not the same building", "B25031_004 minus _003"),
  rent_step_2_to_3_bedroom_usd: d(USD_MO, "Median rent for 3 bedrooms minus median rent for 2 bedrooms", "B25031_005 minus _004"),
  studio_rent_minus_1_bedroom_rent_usd: d(USD_MO, "Median studio rent minus median 1-bedroom rent: above zero where the median studio costs more", "B25031_002 minus _003"),
  roommate_split_saving_per_person_usd: d(
    USD_MO,
    "Median 1-bedroom rent minus half the median 2-bedroom rent: a what-if for two people who split a 2-bedroom equally, compared with one person renting a 1-bedroom alone",
    "Calculated from B25031_003, _004",
  ),
  income_needed_for_1_bedroom_at_30_percent_usd: d(USD_YR, RN_NEED("1-bedroom"), "Calculated from B25031_003"),
  income_needed_for_2_bedroom_at_30_percent_usd: d(USD_YR, RN_NEED("2-bedroom"), "Calculated from B25031_004"),
  income_needed_for_3_bedroom_at_30_percent_usd: d(USD_YR, RN_NEED("3-bedroom"), "Calculated from B25031_005"),
  hourly_wage_needed_for_1_bedroom_usd: d("US dollars per hour", RN_HOURLY("1-bedroom"), "Calculated from B25031_003"),
  hourly_wage_needed_for_2_bedroom_usd: d("US dollars per hour", RN_HOURLY("2-bedroom"), "Calculated from B25031_004"),
  median_renter_household_income_usd: d(USD_YR, "Median household income of renter-occupied households", "B25119_003"),
  income_needed_for_1_bedroom_over_median_renter_income_ratio: d("ratio", "Income needed for the median 1-bedroom rent divided by the median renter household income. Above 1 means the median renter household earns less than the income needed", "Calculated from B25031_003, B25119_003"),
  income_needed_for_2_bedroom_over_median_renter_income_ratio: d("ratio", "Income needed for the median 2-bedroom rent divided by the median renter household income", "Calculated from B25031_004, B25119_003"),
  renter_occupied_units: d("housing units", "Renter-occupied housing units, with or without cash rent", "B25042_009"),
  renter_units_studio_pct: d(PCT, RN_MIX("no bedroom (studios)"), "B25042_010 over _009"),
  renter_units_1_bedroom_pct: d(PCT, RN_MIX("1 bedroom"), "B25042_011 over _009"),
  renter_units_2_bedrooms_pct: d(PCT, RN_MIX("2 bedrooms"), "B25042_012 over _009"),
  renter_units_3_bedrooms_pct: d(PCT, RN_MIX("3 bedrooms"), "B25042_013 over _009"),
  renter_units_4_plus_bedrooms_pct: d(PCT, RN_MIX("4 or more bedrooms"), "B25042_014, _015 over _009"),
});

// ---- Household income by age ----------------------------------------------------------------------------------------------

const IA = incomeByAge.REPORT;
const IA_PAY = `Calculated from B19049, B25077, B25103; Freddie Mac PMMS (affordability report's rate, week of ${incomeByAge.AFFORDABILITY_PINNED.rateDate})`;
const IA_MED = (age: string) => `Median household income of households whose householder is ${age}`;
const IA_HH = (age: string) => `Households whose householder is ${age}`;
const IA_SHARE = (age: string) => `Households headed by someone ${age}, as a share of all households`;
const IA_LOW = (age: string) => `Households headed by someone ${age} with income under $50,000, as a share of that age group's households`;
const IA_HIGH = (age: string) => `Households headed by someone ${age} with income of $100,000 or more, as a share of that age group's households`;

const incomeByAgeDict = build(IA.slug, IA, incomeByAge.CSV_HEADER, "1 = the highest median household income for householders 25 to 44", {
  households: d("households", "Households, all ages", "B19037_001"),
  median_household_income_all_ages_usd: d(USD_YR, "Median household income, all ages", "B19013_001"),
  median_household_income_under_25_usd: d(USD_YR, IA_MED("under 25 years old"), "B19049_002"),
  median_household_income_25_to_44_usd: d(USD_YR, `${IA_MED("25 to 44 years old")}. The report ranks places by this figure`, "B19049_003"),
  median_household_income_45_to_64_usd: d(USD_YR, IA_MED("45 to 64 years old"), "B19049_004"),
  median_household_income_65_plus_usd: d(USD_YR, `${IA_MED("65 years or older")}. Equals the figure in the retirement income report`, "B19049_005"),
  households_headed_under_25: d("households", IA_HH("under 25 years old"), "B19037_002"),
  households_headed_25_to_44: d("households", IA_HH("25 to 44 years old"), "B19037_019"),
  households_headed_45_to_64: d("households", IA_HH("45 to 64 years old"), "B19037_036"),
  households_headed_65_plus: d("households", IA_HH("65 years or older"), "B19037_053"),
  households_headed_under_25_pct_of_all_households: d(PCT, IA_SHARE("under 25 years old"), "B19037"),
  households_headed_25_to_44_pct_of_all_households: d(PCT, IA_SHARE("25 to 44 years old"), "B19037"),
  households_headed_45_to_64_pct_of_all_households: d(PCT, IA_SHARE("45 to 64 years old"), "B19037"),
  households_headed_65_plus_pct_of_all_households: d(PCT, IA_SHARE("65 years or older"), "B19037"),
  households_headed_under_25_income_under_50k_pct: d(PCT, IA_LOW("under 25 years old"), "B19037_003 to _011"),
  households_headed_25_to_44_income_under_50k_pct: d(PCT, IA_LOW("25 to 44 years old"), "B19037_020 to _028"),
  households_headed_45_to_64_income_under_50k_pct: d(PCT, IA_LOW("45 to 64 years old"), "B19037_037 to _045"),
  households_headed_65_plus_income_under_50k_pct: d(PCT, IA_LOW("65 years or older"), "B19037_054 to _062"),
  households_headed_under_25_income_100k_plus_pct: d(PCT, IA_HIGH("under 25 years old"), "B19037_015 to _018"),
  households_headed_25_to_44_income_100k_plus_pct: d(PCT, IA_HIGH("25 to 44 years old"), "B19037_032 to _035"),
  households_headed_45_to_64_income_100k_plus_pct: d(PCT, IA_HIGH("45 to 64 years old"), "B19037_049 to _052"),
  households_headed_65_plus_income_100k_plus_pct: d(PCT, IA_HIGH("65 years or older"), "B19037_066 to _069"),
  median_income_45_to_64_over_25_to_44_ratio: d("ratio", "Median household income of householders 45 to 64 divided by that of householders 25 to 44 (above 1: income keeps rising after 44)", "Calculated from B19049_004, _003"),
  median_income_65_plus_over_45_to_64_ratio: d("ratio", "Median household income of householders 65 and over divided by that of householders 45 to 64", "Calculated from B19049_005, _004"),
  median_income_25_to_44_over_under_25_ratio: d("ratio", "Median household income of householders 25 to 44 divided by that of householders under 25", "Calculated from B19049_003, _002"),
  savings_at_20_percent_of_25_to_44_median_income_monthly_usd: d(USD_MO, `What saving ${IA.savingsPct}% of the 25-to-44 median household income comes to a month (the median divided by 12, times ${IA.savingsPct}%)`, "Calculated from B19049_003"),
  median_home_payment_monthly_usd: d(USD_MO, `Principal, interest, and property tax on the median home (${incomeByAge.AFFORDABILITY_PINNED.downPaymentPct}% down, ${incomeByAge.AFFORDABILITY_PINNED.rate.toFixed(2)}%, the affordability report's terms), the same figure as in that report`, IA_PAY),
  median_home_payment_pct_of_25_to_44_median_income: d(PCT, "That payment as a percent of the monthly 25-to-44 median household income", IA_PAY),
});

// ---- Million-dollar homes ---------------------------------------------------------------------------------------------------

const MH = millionHomes.REPORT;
const MH_PAY = `Calculated from B25075, B25103, B25077; Freddie Mac PMMS (affordability report's rate, week of ${millionHomes.AFFORDABILITY_PINNED.rateDate})`;
const MH_BAND = (band: string) => `Owner-occupied homes ${band}, as a share of all owner-occupied homes`;

const millionHomesDict = build(MH.slug, MH, millionHomes.CSV_HEADER, "1 = the highest share of owner-occupied homes worth $1 million or more", {
  owner_occupied_homes: d("owner-occupied housing units", "Owner-occupied housing units", "B25075_001"),
  homes_worth_1m_plus: d("owner-occupied housing units", "Owner-occupied homes worth $1,000,000 or more (the sum of the brackets from $1,000,000 up)", "B25075_030 to _035"),
  homes_worth_2m_plus: d("owner-occupied housing units", "Owner-occupied homes worth $2,000,000 or more", "B25075_033 to _035"),
  homes_worth_500k_plus_pct: d(PCT, MH_BAND("worth $500,000 or more"), "B25075_022 to _035"),
  homes_worth_1m_plus_pct: d(PCT, `${MH_BAND("worth $1,000,000 or more")}. The report ranks places by this figure`, "B25075_030 to _035"),
  share_of_us_homes_worth_1m_plus_pct: d(PCT, "Owner-occupied homes worth $1,000,000 or more in this place, as a share of all such homes in the United States", "B25075_030 to _035"),
  homes_worth_under_200k_pct: d(PCT, MH_BAND("worth less than $200,000"), "B25075_002 to _015"),
  homes_worth_200k_to_399k_pct: d(PCT, MH_BAND("worth $200,000 to $399,999"), "B25075_016 to _019"),
  homes_worth_400k_to_599k_pct: d(PCT, MH_BAND("worth $400,000 to $599,999"), "B25075_020 to _023"),
  homes_worth_600k_to_999k_pct: d(PCT, MH_BAND("worth $600,000 to $999,999"), "B25075_024 to _029"),
  homes_worth_1m_to_1_99m_pct: d(PCT, MH_BAND("worth $1,000,000 to $1,999,999"), "B25075_030 to _032"),
  homes_worth_2m_plus_pct: d(PCT, MH_BAND("worth $2,000,000 or more"), "B25075_033 to _035"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  median_household_income_usd: d(USD_YR, "Median household income", "B19013_001"),
  one_million_over_median_home_value_ratio: d("ratio", "$1,000,000 divided by the median home value: how many median homes a $1 million home is worth", "Calculated from B25077_001"),
  effective_property_tax_rate_pct: d(PCT, "Median property tax paid divided by median home value: the effective rate, as in the property tax report", "Calculated from B25103_001, B25077_001"),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${millionHomes.AFFORDABILITY_PINNED.rateDate}, the affordability report's rate, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_principal_interest_on_1m_home_usd: d(USD_MO, `Principal and interest on a $1,000,000 home, ${millionHomes.AFFORDABILITY_PINNED.downPaymentPct}% down, ${millionHomes.AFFORDABILITY_PINNED.termYears}-year fixed at the report rate: the same in every row`, MH_PAY),
  monthly_property_tax_on_1m_home_usd: d(USD_MO, "Property tax on a $1,000,000 home at this place's effective rate, divided by 12", MH_PAY),
  monthly_payment_on_1m_home_usd: d(USD_MO, "Principal, interest, and property tax on a $1,000,000 home (homeowners insurance is not included)", MH_PAY),
  income_needed_for_1m_home_at_28pct_usd: d(USD_YR, `Annual income at which that payment equals the affordability report's ${millionHomes.AFFORDABILITY_PINNED.guidelinePct}% guideline`, MH_PAY),
  income_needed_for_1m_home_over_median_income_ratio: d("ratio", "That income divided by the median household income", `${MH_PAY}; B19013`),
});

// ---- Length of homeownership ------------------------------------------------------------------------------------------------

const LS = stay.REPORT;
const LS_PAY = `Calculated from B25077, B25038, B25039; Freddie Mac PMMS (affordability report's rate, week of ${stay.AFFORDABILITY_PINNED.rateDate})`;
const LS_OWN = (period: string) => `Owner-occupied homes whose householder moved in ${period}, as a share of all owner-occupied homes`;
const LS_RENT = (period: string) => `Renter-occupied homes whose householder moved in ${period}, as a share of all renter-occupied homes`;

const stayDict = build(LS.slug, LS, stay.CSV_HEADER, "1 = the longest median stay of owner householders (ties broken by the share of owners who moved in 2009 or earlier)", {
  occupied_housing_units: d("housing units", "Occupied housing units, which is the number of households", "B25038_001"),
  owner_occupied_units: d("housing units", "Owner-occupied housing units", "B25038_002"),
  renter_occupied_units: d("housing units", "Renter-occupied housing units", "B25038_009"),
  owner_median_year_moved_in: d("year", "Median year the owner householder moved into the unit, rounded to a whole year by the Census Bureau", "B25039_002"),
  owner_median_years_in_home: d("years", `The ${LS.acsYear} survey year minus the median year the owner householder moved in: about how many years the median owner has lived in the home so far. The report ranks places by this figure. The margin of error is the margin of the year`, "Calculated from B25039_002"),
  owners_moved_in_2023_or_later_pct: d(PCT, LS_OWN("in 2023 or later"), "B25038_003"),
  owners_moved_in_2020_to_2022_pct: d(PCT, LS_OWN("from 2020 to 2022"), "B25038_004"),
  owners_moved_in_2010_to_2019_pct: d(PCT, LS_OWN("from 2010 to 2019"), "B25038_005"),
  owners_moved_in_2000_to_2009_pct: d(PCT, LS_OWN("from 2000 to 2009"), "B25038_006"),
  owners_moved_in_1990_to_1999_pct: d(PCT, LS_OWN("from 1990 to 1999"), "B25038_007"),
  owners_moved_in_1989_or_earlier_pct: d(PCT, LS_OWN("in 1989 or earlier"), "B25038_008"),
  owners_moved_in_2020_or_later_pct: d(PCT, LS_OWN("in 2020 or later (five years or less so far)"), "B25038_003 to _004"),
  owners_moved_in_2019_or_earlier_pct: d(PCT, LS_OWN("in 2019 or earlier (at least about six years so far)"), "B25038_005 to _008"),
  owners_moved_in_2009_or_earlier_units: d("owner-occupied housing units", "Owner-occupied homes whose householder moved in during 2009 or earlier (at least about sixteen years so far)", "B25038_006 to _008"),
  owners_moved_in_2009_or_earlier_pct: d(PCT, LS_OWN("in 2009 or earlier (at least about sixteen years so far)"), "B25038_006 to _008"),
  owners_moved_in_1999_or_earlier_pct: d(PCT, LS_OWN("in 1999 or earlier (at least about twenty-six years so far)"), "B25038_007 to _008"),
  renters_moved_in_2023_or_later_pct: d(PCT, LS_RENT("in 2023 or later"), "B25038_010"),
  renters_moved_in_2020_to_2022_pct: d(PCT, LS_RENT("from 2020 to 2022"), "B25038_011"),
  renters_moved_in_2010_to_2019_pct: d(PCT, LS_RENT("from 2010 to 2019"), "B25038_012"),
  renters_moved_in_2000_to_2009_pct: d(PCT, LS_RENT("from 2000 to 2009"), "B25038_013"),
  renters_moved_in_1990_to_1999_pct: d(PCT, LS_RENT("from 1990 to 1999"), "B25038_014"),
  renters_moved_in_1989_or_earlier_pct: d(PCT, LS_RENT("in 1989 or earlier"), "B25038_015"),
  renters_moved_in_2019_or_earlier_pct: d(PCT, LS_RENT("in 2019 or earlier (at least about six years so far)"), "B25038_012 to _015"),
  owners_over_renters_in_home_6_plus_years_ratio: d("ratio", "Share of owners who moved in 2019 or earlier divided by the share of renters who moved in 2019 or earlier", "Calculated from B25038"),
  homeownership_rate_pct: d(PCT, "Owner-occupied homes as a share of all occupied homes, the same figure as in the homeownership rate report", "B25003_002, _001"),
  median_home_value_usd: d(USD, "Median value of owner-occupied housing units", "B25077_001"),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${stay.AFFORDABILITY_PINNED.rateDate}, the affordability report's rate, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_principal_interest_on_median_home_usd: d(USD_MO, `Principal and interest on the median home, ${stay.AFFORDABILITY_PINNED.downPaymentPct}% down, ${stay.AFFORDABILITY_PINNED.termYears}-year fixed at the report rate`, LS_PAY),
  principal_repaid_in_median_owner_stay_usd: d(USD, "Loan principal repaid after as many years of payments as the median owner has lived in the home, on the median home at the report's terms. The margin of error reflects the margin of the median year only", LS_PAY),
  principal_repaid_in_median_owner_stay_pct_of_loan: d(PCT, "That principal as a percent of the original loan", LS_PAY),
  interest_paid_in_median_owner_stay_usd: d(USD, "Interest paid over the same years of payments (twelve payments a year times the monthly principal and interest, minus the principal repaid)", LS_PAY),
});

// ---- Dual-income families ---------------------------------------------------------------------------------------------------

const DI = dualIncome.REPORT;
const DI_PAY = `Calculated from B19121, B25077, B25103; Freddie Mac PMMS (affordability report's rate, week of ${dualIncome.AFFORDABILITY_PINNED.rateDate})`;
const DI_FAM = (earners: string) => `Families with ${earners} in the past 12 months`;
const DI_SHARE = (earners: string) => `Families with ${earners}, as a share of all families`;
const DI_MED = (earners: string) => `Median family income of families with ${earners}`;
const DI_TOP = ". 250001 means the Census Bureau top-coded the median at $250,000 or more; no margin of error is published and 0 is stored";

const dualIncomeDict = build(DI.slug, DI, dualIncome.CSV_HEADER, "1 = the highest median family income of families with two earners", {
  families: d("families", "Families (a householder and relatives living with them)", "B19122_001"),
  families_no_earners: d("families", DI_FAM("no earners"), "B19122_002"),
  families_no_earners_pct: d(PCT, DI_SHARE("no earners"), "B19122_002"),
  families_one_earner: d("families", DI_FAM("one earner"), "B19122_003"),
  families_one_earner_pct: d(PCT, DI_SHARE("one earner"), "B19122_003"),
  families_two_earners: d("families", DI_FAM("two earners"), "B19122_004"),
  families_two_earners_pct: d(PCT, DI_SHARE("two earners"), "B19122_004"),
  families_three_plus_earners: d("families", DI_FAM("three or more earners"), "B19122_005"),
  families_three_plus_earners_pct: d(PCT, DI_SHARE("three or more earners"), "B19122_005"),
  families_two_plus_earners_pct: d(PCT, DI_SHARE("two or more earners"), "B19122_004, _005"),
  median_family_income_all_usd: d(USD_YR, "Median family income of all families", "B19121_001"),
  median_family_income_no_earners_usd: d(USD_YR, DI_MED("no earners"), "B19121_002"),
  median_family_income_one_earner_usd: d(USD_YR, DI_MED("one earner"), "B19121_003"),
  median_family_income_two_earners_usd: d(USD_YR, `${DI_MED("two earners")}. The report ranks places by this figure${DI_TOP}`, "B19121_004"),
  median_family_income_three_plus_earners_usd: d(USD_YR, DI_MED("three or more earners"), "B19121_005"),
  two_earner_minus_one_earner_median_usd: d(USD_YR, `Median family income of two-earner families minus that of one-earner families: what separates the two groups, not what a second job adds to one family. A lower bound where the two-earner median is top-coded`, "Calculated from B19121_004, _003"),
  two_earner_over_one_earner_median_ratio: d("ratio", "Median family income of two-earner families divided by that of one-earner families. A lower bound where the two-earner median is top-coded", "Calculated from B19121_004, _003"),
  mortgage_rate_pct: d(
    PCT,
    `Freddie Mac PMMS 30-year fixed-rate average for the week of ${dualIncome.AFFORDABILITY_PINNED.rateDate}, the affordability report's rate, fixed for the whole report: the same value in every row`,
    "Freddie Mac PMMS",
  ),
  monthly_payment_on_median_home_usd: d(USD_MO, `Principal, interest, and property tax on the median home (${dualIncome.AFFORDABILITY_PINNED.downPaymentPct}% down, ${dualIncome.AFFORDABILITY_PINNED.termYears}-year fixed at the report rate), the same figure as in the mortgage affordability report`, DI_PAY),
  income_needed_for_median_home_at_28pct_usd: d(USD_YR, `Annual income at which that payment equals the affordability report's ${dualIncome.AFFORDABILITY_PINNED.guidelinePct}% guideline`, DI_PAY),
  home_payment_pct_of_one_earner_median_income: d(PCT, "That payment as a percent of the monthly median family income of one-earner families. The margin of error reflects the income only", DI_PAY),
  home_payment_pct_of_two_earner_median_income: d(PCT, "That payment as a percent of the monthly median family income of two-earner families. An upper bound where the median is top-coded. The margin of error reflects the income only", DI_PAY),
});

/** Newest report first, the same order as the press page table. */
export const DICTIONARIES: Dictionary[] = [
  dualIncomeDict,
  stayDict,
  millionHomesDict,
  incomeByAgeDict,
  rentByBedroomDict,
  homeownershipDict,
  investmentDict,
  educationDict,
  commuteDict,
  propertyTaxDict,
  selfEmploymentDict,
  sixFigureDict,
  mortgageFreeDict,
  retirementDict,
  carDict,
  insuranceDict,
  costBurdenDict,
  rentVsBuyDict,
  mortgageAffordability,
];

export function getDictionary(slug: ReportSlug): Dictionary {
  const found = DICTIONARIES.find((x) => x.slug === slug);
  if (!found) throw new Error(`No data dictionary for ${slug}`);
  return found;
}
