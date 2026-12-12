/**
 * Data and calculations for the "Length of Homeownership by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year, tables B25038 and B25039) were read on 2026-12-12 from the Census Bureau's
 * table-based ACS Summary File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/
 * data/1YRData, files acsdt1y2025-b25038 and acsdt1y2025-b25039). The Census API requires a key and was
 * not used. Row labels were checked against the Census variable list
 * (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, the occupied housing units (B25038_001), the owner-occupied units
 * (B25038_002) and renter-occupied units (B25038_009), and for each tenure the units by the year the
 * householder moved in, in six published periods (owners B25038_003 to _008, renters B25038_010 to _015:
 * 2023 or later, 2020 to 2022, 2010 to 2019, 2000 to 2009, 1990 to 1999, 1989 or earlier), each with its
 * published margin of error. The median year the owner householder moved into the unit (B25039_002) is
 * stored with its margin of error. The median year for renters (B25039_003) is NOT used: in 22 places
 * more than half of renters moved in during 2023 or later, so the median falls in the open-ended top
 * period, where the Census Bureau publishes a year with no margin of error (-333333333 in the file), and
 * in the U.S. row and 12 more places the published year (2023) is later than the 2020-to-2022 period that
 * holds the middle of the renter distribution. Renters are described by the shares in the six periods
 * instead.
 *
 * Years in the home are the ACS year minus the median year the owner householder moved in. The ACS
 * collects answers through the year, so this is "about" that many years, and the median year is rounded to
 * a whole year by the Census Bureau, so the margin of error (one or two years) matters as much as the
 * figure. In New York and Pennsylvania the published median year (2010) is one year after the end of the
 * period where the cumulative count reaches half of owners (2000 to 2009), which is what rounding the
 * interpolated median produces; the guard below allows that one-year slack.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). In all 52 rows the six owner periods add up to the owner-occupied units, the six renter
 * periods add up to the renter-occupied units, the two add up to the occupied units, and the 51 state and
 * DC rows add up exactly to the U.S. row for every cell. The occupied, owner-occupied, and renter-occupied
 * units equal the ones in the homeownership rate report (table B25003; the guard below fails the build if
 * they ever differ). No cell is missing, negative, or a Census placeholder except the renter-median margins
 * described above, which this report does not use.
 *
 * What the ACS counts: the year the householder (the person who owns or rents the home) last moved into
 * the unit, from the question "When did this person move into this house, apartment, or mobile home?". It
 * counts the current stay, not a completed one: a household that moved in 2013 and is still there is
 * counted as 12 years so far, and a household that will stay 30 years is not yet distinguishable from one
 * that will leave next year. It is the householder's move, not the year the home was bought, and a
 * household that moved from one home to another in 2024 counts as a 2024 mover for the new home. The
 * what-if (principal repaid in a stay as long as the typical owner's) is arithmetic on the pinned mortgage
 * terms of the mortgage affordability report, not what any owner paid.
 */

import {
  REPORT as AFFORDABILITY_REPORT,
  REPORT_SOURCES as AFFORDABILITY_SOURCES,
  STATE_RESULTS as AFFORDABILITY_RESULTS,
  US_RESULT as AFFORDABILITY_US,
  STATE_ROWS,
  US_ROW,
  pct1,
  usd0,
} from "./mortgage-affordability-by-state";
import { STATE_RESULTS as TENURE_RESULTS, US_RESULT as TENURE_US } from "./homeownership-rate-by-state";
import { rss, share, ratio, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "length-of-homeownership-by-state",
  path: "/reports/length-of-homeownership-by-state",
  csvPath: "/reports/length-of-homeownership-by-state/data.csv",
  datePublished: "2026-12-12",
  dateModified: "2026-12-12",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
} as const;

if (AFFORDABILITY_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `length-of-homeownership-by-state uses ACS ${REPORT.acsYear} but mortgage-affordability-by-state now uses ACS ` +
      `${AFFORDABILITY_REPORT.acsYear}. Refresh the rows in src/lib/reports/length-of-homeownership-by-state.ts ` +
      `(tables B25038, B25039) in the same change.`,
  );
}

/** The mortgage affordability report's pinned terms, which the principal what-if uses. */
export const AFFORDABILITY_PINNED = {
  rate: AFFORDABILITY_REPORT.mortgageRate,
  rateDate: AFFORDABILITY_REPORT.mortgageRateDate,
  downPaymentPct: AFFORDABILITY_REPORT.downPaymentPct,
  termYears: AFFORDABILITY_REPORT.termYears,
  guidelinePct: AFFORDABILITY_REPORT.guidelinePct,
} as const;

export const REPORT_SOURCES = {
  acsMoved: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25038 (tenure by year householder moved into unit)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25038",
  },
  acsMedianYear: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25039 (median year householder moved into unit by tenure)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25039",
  },
  acsTenure: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25003 (tenure), used for the occupied-unit tie-out",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25003",
  },
  acsHome: AFFORDABILITY_SOURCES.acsHome,
  acsIncome: AFFORDABILITY_SOURCES.acsIncome,
  acsFile: AFFORDABILITY_SOURCES.acsFile,
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (Year Householder Moved Into Unit; Tenure)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  pmms: AFFORDABILITY_SOURCES.pmms,
} as const;

/** The six move-in periods Census publishes in B25038, most recent first (file order). */
export const MOVE_PERIODS = [
  { key: "2023plus", label: "2023 or later", csv: "2023_or_later" },
  { key: "2020to2022", label: "2020 to 2022", csv: "2020_to_2022" },
  { key: "2010to2019", label: "2010 to 2019", csv: "2010_to_2019" },
  { key: "2000to2009", label: "2000 to 2009", csv: "2000_to_2009" },
  { key: "1990to1999", label: "1990 to 1999", csv: "1990_to_1999" },
  { key: "1989orEarlier", label: "1989 or earlier", csv: "1989_or_earlier" },
] as const;

/** Positions of the periods in every per-period array. */
export const PERIOD = { y2023plus: 0, y2020to2022: 1, y2010to2019: 2, y2000to2009: 3, y1990to1999: 4, y1989orEarlier: 5 } as const;

/** Periods added up for the thresholds on the page, as positions in MOVE_PERIODS. */
export const THRESHOLDS = {
  /** moved in 2020 or later: five years or less so far */
  since2020: [0, 1],
  /** moved in 2019 or earlier: at least about six years so far */
  by2019: [2, 3, 4, 5],
  /** moved in 2009 or earlier: at least about sixteen years so far */
  by2009: [3, 4, 5],
  /** moved in 1999 or earlier: at least about twenty-six years so far */
  by1999: [4, 5],
} as const;

export interface StayRow {
  fips: string;
  abbr: string;
  /** B25038_001: occupied housing units, which is the number of households */
  hh: number;
  hhMoe: number;
  /** B25038_002: owner-occupied housing units */
  own: number;
  ownMoe: number;
  /** B25038_009: renter-occupied housing units */
  rent: number;
  rentMoe: number;
  /** B25038_003 to _008: owner-occupied units by the year the householder moved in, in MOVE_PERIODS order */
  ownBins: number[];
  ownBinsMoe: number[];
  /** B25038_010 to _015: renter-occupied units by the year the householder moved in, in MOVE_PERIODS order */
  rentBins: number[];
  rentBinsMoe: number[];
  /** B25039_002: median year the owner householder moved into the unit */
  ownMedYear: number;
  ownMedYearMoe: number;
}

export const US_STAY_ROW: StayRow =
{ fips: "00", abbr: "US", hh: 134063422, hhMoe: 130863, own: 87511734, ownMoe: 290818, rent: 46551688, rentMoe: 193219, ownBins: [10508428, 14506925, 26102246, 15940452, 10276872, 10176811], ownBinsMoe: [81788, 84383, 111041, 84614, 65051, 53432], rentBins: [21691241, 10288327, 10412689, 2531865, 935567, 691999], rentBinsMoe: [139565, 84816, 76096, 33117, 18302, 16843], ownMedYear: 2013, ownMedYearMoe: 1 };;

const STAY_ROWS: StayRow[] = [
  { fips: "01", abbr: "AL", hh: 2070835, hhMoe: 13313, own: 1468988, ownMoe: 13637, rent: 601847, rentMoe: 13745, ownBins: [190699, 256482, 414797, 257148, 174023, 175839], ownBinsMoe: [8523, 9103, 11346, 8194, 6905, 6673], rentBins: [284857, 134873, 131737, 29507, 12218, 8655], rentBinsMoe: [10915, 8889, 6785, 3456, 2484, 1454], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "02", abbr: "AK", hh: 278920, hhMoe: 3561, own: 185494, ownMoe: 3875, rent: 93426, rentMoe: 4378, ownBins: [19109, 33503, 55395, 35475, 21277, 20735], ownBinsMoe: [2806, 3402, 4007, 3088, 2208, 2035], rentBins: [51654, 18711, 17985, 3527, 1124, 425], rentBinsMoe: [3600, 2414, 2639, 1074, 532, 226], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "04", abbr: "AZ", hh: 3040935, hhMoe: 13096, own: 2028249, ownMoe: 16762, rent: 1012686, rentMoe: 18271, ownBins: [296632, 397354, 703172, 340556, 174971, 115564], ownBinsMoe: [11195, 10988, 14706, 10695, 7774, 5751], rentBins: [564834, 205144, 197247, 33127, 7432, 4902], rentBinsMoe: [14703, 11476, 10380, 3581, 1444, 1447], ownMedYear: 2015, ownMedYearMoe: 1 },
  { fips: "05", abbr: "AR", hh: 1277805, hhMoe: 8667, own: 858749, ownMoe: 10972, rent: 419056, rentMoe: 9859, ownBins: [110561, 150472, 260674, 154801, 95777, 86464], ownBinsMoe: [6432, 6979, 8522, 6444, 4573, 4691], rentBins: [203187, 101218, 86800, 18221, 5351, 4279], rentBinsMoe: [8393, 6440, 6082, 2806, 1616, 1125], ownMedYear: 2014, ownMedYearMoe: 2 },
  { fips: "06", abbr: "CA", hh: 13898622, hhMoe: 27332, own: 7739255, ownMoe: 41400, rent: 6159367, rentMoe: 44094, ownBins: [759408, 1132432, 2328886, 1507558, 1017920, 993051], ownBinsMoe: [17953, 19756, 27483, 22290, 18785, 17395], rentBins: [2358924, 1301541, 1715540, 500609, 192500, 90253], rentBinsMoe: [33151, 25101, 28600, 15638, 8738, 6367], ownMedYear: 2012, ownMedYearMoe: 2 },
  { fips: "08", abbr: "CO", hh: 2483142, hhMoe: 10139, own: 1621891, ownMoe: 15125, rent: 861251, rentMoe: 15840, ownBins: [233698, 317467, 530180, 263335, 163427, 113784], ownBinsMoe: [9375, 10969, 11514, 10231, 6670, 4529], rentBins: [514947, 169919, 138625, 26450, 6941, 4369], rentBinsMoe: [14228, 8061, 7133, 3610, 1647, 1090], ownMedYear: 2015, ownMedYearMoe: 1 },
  { fips: "09", abbr: "CT", hh: 1456915, hhMoe: 7398, own: 970885, ownMoe: 9905, rent: 486030, rentMoe: 10563, ownBins: [102103, 153314, 258842, 180137, 126493, 149996], ownBinsMoe: [5944, 7495, 9688, 7287, 5658, 6393], rentBins: [188158, 116623, 129124, 33460, 10150, 8515], rentBinsMoe: [9050, 7214, 8403, 4144, 2146, 2156], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "10", abbr: "DE", hh: 422123, hhMoe: 4587, own: 315269, ownMoe: 6875, rent: 106854, rentMoe: 7659, ownBins: [39596, 55092, 96720, 58704, 32332, 32825], ownBinsMoe: [3482, 4424, 6259, 4166, 3357, 2712], rentBins: [47878, 26646, 24536, 5348, 1142, 1304], rentBinsMoe: [5509, 4423, 3757, 1713, 740, 560], ownMedYear: 2013, ownMedYearMoe: 2 },
  { fips: "11", abbr: "DC", hh: 333195, hhMoe: 4240, own: 126951, ownMoe: 4991, rent: 206244, rentMoe: 6179, ownBins: [17237, 20860, 41534, 20437, 13034, 13849], ownBinsMoe: [2650, 2462, 4278, 2870, 1799, 2001], rentBins: [101368, 43488, 42149, 10179, 4647, 4413], rentBinsMoe: [6388, 4854, 5043, 2824, 1476, 1388], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "12", abbr: "FL", hh: 9326796, hhMoe: 31150, own: 6345311, ownMoe: 42598, rent: 2981485, rentMoe: 30575, ownBins: [958007, 1276834, 2058045, 1063158, 596602, 392665], ownBinsMoe: [26556, 20772, 27535, 19006, 16523, 12024], rentBins: [1572780, 687251, 571665, 106369, 29079, 14341], rentBinsMoe: [27057, 22519, 18625, 7089, 3086, 2561], ownMedYear: 2015, ownMedYearMoe: 1 },
  { fips: "13", abbr: "GA", hh: 4269857, hhMoe: 14138, own: 2825592, ownMoe: 27198, rent: 1444265, rentMoe: 24015, ownBins: [360805, 511849, 840931, 544491, 317645, 249871], ownBinsMoe: [12506, 14754, 17306, 12525, 8840, 8881], rentBins: [721268, 340287, 291269, 57884, 17435, 16122], rentBinsMoe: [19955, 13619, 15407, 5360, 2989, 2550], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "15", abbr: "HI", hh: 500883, hhMoe: 5945, own: 314269, ownMoe: 7066, rent: 186614, rentMoe: 5906, ownBins: [30137, 39258, 80443, 57558, 39842, 67031], ownBinsMoe: [3038, 3638, 5378, 3824, 3351, 3695], rentBins: [81870, 38738, 41865, 14351, 6057, 3733], rentBinsMoe: [4963, 3271, 3847, 1825, 1420, 890], ownMedYear: 2009, ownMedYearMoe: 2 },
  { fips: "16", abbr: "ID", hh: 765200, hhMoe: 5511, own: 544227, ownMoe: 8165, rent: 220973, rentMoe: 6953, ownBins: [73809, 102254, 184944, 91871, 50961, 40388], ownBinsMoe: [4890, 4743, 6639, 5188, 3431, 3151], rentBins: [117581, 51783, 40651, 6892, 1937, 2129], rentBinsMoe: [5546, 4413, 3916, 1595, 649, 837], ownMedYear: 2015, ownMedYearMoe: 1 },
  { fips: "17", abbr: "IL", hh: 5134283, hhMoe: 13761, own: 3478753, ownMoe: 24036, rent: 1655530, rentMoe: 22540, ownBins: [378537, 542952, 980424, 677301, 457946, 441593], ownBinsMoe: [11280, 14312, 16790, 14150, 10750, 10275], rentBins: [731471, 387415, 389847, 93814, 30650, 22333], rentBinsMoe: [17102, 15211, 14649, 7140, 3731, 2532], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "18", abbr: "IN", hh: 2816686, hhMoe: 9835, own: 1998396, ownMoe: 16788, rent: 818290, rentMoe: 14171, ownBins: [253127, 323403, 604052, 340926, 238631, 238257], ownBinsMoe: [9209, 8963, 12690, 9685, 7770, 7890], rentBins: [416608, 184672, 168805, 30101, 10618, 7486], rentBinsMoe: [13280, 10015, 7497, 3082, 1967, 1424], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "19", abbr: "IA", hh: 1355504, hhMoe: 6652, own: 967728, ownMoe: 10381, rent: 387776, rentMoe: 9082, ownBins: [110449, 161837, 293591, 167370, 109005, 125476], ownBinsMoe: [5791, 6977, 6555, 5263, 5486, 4536], rentBins: [199636, 81183, 78973, 16247, 5580, 6157], rentBinsMoe: [8356, 5231, 4955, 2163, 1037, 1117], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "20", abbr: "KS", hh: 1205638, hhMoe: 6563, own: 813999, ownMoe: 9852, rent: 391639, rentMoe: 9435, ownBins: [107662, 133219, 245987, 143067, 91570, 92494], ownBinsMoe: [5363, 6349, 7697, 5642, 4801, 4616], rentBins: [207935, 88111, 71695, 16134, 4103, 3661], rentBinsMoe: [8239, 5213, 4962, 2161, 988, 1076], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "21", abbr: "KY", hh: 1885581, hhMoe: 9687, own: 1286890, ownMoe: 14947, rent: 598691, rentMoe: 13222, ownBins: [151175, 207311, 367859, 241949, 155111, 163485], ownBinsMoe: [7478, 8352, 10661, 7662, 6018, 6233], rentBins: [295100, 130658, 126143, 29464, 9897, 7429], rentBinsMoe: [10736, 7362, 7698, 3348, 1597, 1614], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "22", abbr: "LA", hh: 1855847, hhMoe: 11110, own: 1261729, ownMoe: 15061, rent: 594118, rentMoe: 14063, ownBins: [128771, 193563, 359171, 246244, 154027, 179953], ownBinsMoe: [7184, 8507, 10888, 9202, 7380, 6524], rentBins: [278477, 134352, 122241, 36419, 10990, 11639], rentBinsMoe: [11067, 8313, 7098, 3665, 2420, 2157], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "23", abbr: "ME", hh: 620759, hhMoe: 6210, own: 459164, ownMoe: 6227, rent: 161595, rentMoe: 6686, ownBins: [51310, 71162, 137575, 78226, 54569, 66322], ownBinsMoe: [4253, 4851, 6092, 3997, 3224, 3713], rentBins: [70568, 35346, 39903, 9048, 4117, 2613], rentBinsMoe: [4645, 3905, 3987, 1843, 1387, 751], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "24", abbr: "MD", hh: 2428843, hhMoe: 9986, own: 1635289, ownMoe: 15769, rent: 793554, rentMoe: 13555, ownBins: [176667, 272695, 457696, 313362, 209499, 205370], ownBinsMoe: [9105, 10456, 12395, 10056, 7663, 6925], rentBins: [352915, 183438, 194402, 38619, 16986, 7194], rentBinsMoe: [13153, 8272, 10437, 4197, 3229, 1310], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "25", abbr: "MA", hh: 2827794, hhMoe: 12938, own: 1774484, ownMoe: 14797, rent: 1053310, rentMoe: 16029, ownBins: [178618, 261717, 507924, 303462, 240064, 282699], ownBinsMoe: [8295, 9807, 10835, 10853, 8138, 7758], rentBins: [435387, 231907, 265401, 74742, 24430, 21443], rentBinsMoe: [13354, 8133, 12401, 5692, 2923, 3049], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "26", abbr: "MI", hh: 4150990, hhMoe: 12914, own: 3075243, ownMoe: 18580, rent: 1075747, rentMoe: 16514, ownBins: [340114, 462917, 930873, 521594, 393192, 426553], ownBinsMoe: [10739, 11712, 15313, 10447, 10014, 8604], rentBins: [503882, 221892, 265765, 53502, 16739, 13967], rentBinsMoe: [14102, 8474, 9899, 4901, 2005, 2356], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "27", abbr: "MN", hh: 2391870, hhMoe: 8635, own: 1723926, ownMoe: 12370, rent: 667944, rentMoe: 11040, ownBins: [200953, 287565, 515090, 301180, 211590, 207548], ownBinsMoe: [8649, 8918, 10446, 7625, 6152, 6336], rentBins: [345008, 147496, 136193, 25523, 7580, 6144], rentBinsMoe: [9930, 7131, 6719, 3020, 1467, 1289], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "28", abbr: "MS", hh: 1197317, hhMoe: 8286, own: 857689, ownMoe: 10683, rent: 339628, rentMoe: 11085, ownBins: [90075, 132284, 245275, 169154, 107480, 113421], ownBinsMoe: [6137, 7006, 9202, 8033, 5901, 4935], rentBins: [148151, 80235, 77056, 20096, 7514, 6576], rentBinsMoe: [8255, 6428, 5405, 3014, 1738, 1459], ownMedYear: 2012, ownMedYearMoe: 2 },
  { fips: "29", abbr: "MO", hh: 2604619, hhMoe: 11993, own: 1798959, ownMoe: 16531, rent: 805660, rentMoe: 14590, ownBins: [230822, 299207, 534433, 324228, 208215, 202054], ownBinsMoe: [7957, 9839, 9321, 8837, 8634, 6942], rentBins: [391156, 187711, 173274, 34152, 12374, 6993], rentBinsMoe: [12624, 7763, 8230, 3845, 2135, 1420], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "30", abbr: "MT", hh: 481275, hhMoe: 4632, own: 334167, ownMoe: 5760, rent: 147108, rentMoe: 5711, ownBins: [39635, 58272, 106304, 56298, 39997, 33661], ownBinsMoe: [3548, 4306, 5168, 2976, 2658, 2903], rentBins: [68653, 35081, 32314, 7042, 1859, 2159], rentBinsMoe: [5028, 2997, 3545, 1123, 675, 666], ownMedYear: 2013, ownMedYearMoe: 2 },
  { fips: "31", abbr: "NE", hh: 827249, hhMoe: 4929, own: 545211, ownMoe: 8330, rent: 282038, rentMoe: 8055, ownBins: [67638, 78008, 170213, 98270, 59775, 71307], ownBinsMoe: [4709, 3871, 6250, 5228, 3288, 3415], rentBins: [147196, 61288, 52731, 13492, 4416, 2915], rentBinsMoe: [6749, 4516, 5104, 1979, 1288, 825], ownMedYear: 2013, ownMedYearMoe: 2 },
  { fips: "32", abbr: "NV", hh: 1245703, hhMoe: 8030, own: 761654, ownMoe: 12923, rent: 484049, rentMoe: 11584, ownBins: [105923, 152566, 278107, 131914, 64592, 28552], ownBinsMoe: [7246, 8141, 9520, 7102, 4552, 2689], rentBins: [245944, 107288, 109961, 16981, 2928, 947], rentBinsMoe: [9219, 6798, 8518, 2993, 1033, 491], ownMedYear: 2016, ownMedYearMoe: 1 },
  { fips: "33", abbr: "NH", hh: 574089, hhMoe: 5217, own: 412973, ownMoe: 6835, rent: 161116, rentMoe: 6908, ownBins: [40585, 64594, 128355, 77654, 48768, 53017], ownBinsMoe: [3752, 4906, 6686, 4113, 3728, 3453], rentBins: [72780, 35502, 39772, 8540, 2922, 1600], rentBinsMoe: [5054, 3383, 4407, 1658, 1133, 773], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "34", abbr: "NJ", hh: 3565008, hhMoe: 10954, own: 2275717, ownMoe: 18446, rent: 1289291, rentMoe: 17120, ownBins: [229221, 360671, 623009, 446614, 298867, 317335], ownBinsMoe: [10130, 11247, 13782, 10875, 8126, 9299], rentBins: [455224, 308517, 377895, 91586, 31449, 24620], rentBinsMoe: [13813, 13295, 13621, 6133, 3494, 3588], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "35", abbr: "NM", hh: 863010, hhMoe: 7332, own: 602506, ownMoe: 9186, rent: 260504, rentMoe: 8952, ownBins: [71216, 92288, 171201, 116241, 79621, 71939], ownBinsMoe: [4832, 6293, 5731, 6295, 5256, 3914], rentBins: [120612, 63819, 59252, 9134, 4439, 3248], rentBinsMoe: [7239, 5692, 4867, 2249, 1373, 854], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "36", abbr: "NY", hh: 7867612, hhMoe: 17339, own: 4247594, ownMoe: 24877, rent: 3620018, rentMoe: 26625, ownBins: [395117, 566929, 1142526, 817188, 608981, 716853], ownBinsMoe: [11962, 14514, 19182, 15968, 13982, 13769], rentBins: [1110854, 809272, 931898, 357807, 212366, 197821], rentBinsMoe: [23104, 20599, 18788, 13843, 10589, 10311], ownMedYear: 2010, ownMedYearMoe: 1 },
  { fips: "37", abbr: "NC", hh: 4539531, hhMoe: 17005, own: 3040120, ownMoe: 25841, rent: 1499411, rentMoe: 21884, ownBins: [396215, 536897, 892692, 554568, 326005, 333743], ownBinsMoe: [12598, 17810, 16864, 11684, 9402, 8843], rentBins: [766718, 348508, 289059, 57294, 20591, 17241], rentBinsMoe: [18604, 14156, 10679, 5466, 3265, 2424], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "38", abbr: "ND", hh: 352013, hhMoe: 3073, own: 217405, ownMoe: 5422, rent: 134608, rentMoe: 5333, ownBins: [29325, 33838, 71186, 34604, 21664, 26788], ownBinsMoe: [3193, 3331, 3744, 2563, 2150, 2042], rentBins: [74688, 30904, 22276, 4322, 1175, 1243], rentBinsMoe: [4839, 3978, 2815, 1102, 446, 627], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "39", abbr: "OH", hh: 4957873, hhMoe: 12038, own: 3343094, ownMoe: 23883, rent: 1614779, rentMoe: 21975, ownBins: [373747, 494554, 946629, 615950, 438237, 473977], ownBinsMoe: [11069, 12469, 16644, 12393, 10256, 9496], rentBins: [718203, 375859, 387784, 85481, 26671, 20781], rentBinsMoe: [17131, 12878, 15476, 6118, 2818, 2942], ownMedYear: 2012, ownMedYearMoe: 2 },
  { fips: "40", abbr: "OK", hh: 1616177, hhMoe: 6690, own: 1057933, ownMoe: 9821, rent: 558244, rentMoe: 10113, ownBins: [135024, 183420, 330787, 190663, 110321, 107718], ownBinsMoe: [6059, 5832, 6485, 5073, 4079, 3643], rentBins: [286912, 125815, 109578, 23638, 7056, 5245], rentBinsMoe: [8033, 5895, 4955, 2453, 1258, 913], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "41", abbr: "OR", hh: 1745361, hhMoe: 9072, own: 1101360, ownMoe: 14222, rent: 644001, rentMoe: 14181, ownBins: [136531, 198172, 351515, 191199, 120048, 103895], ownBinsMoe: [5627, 8257, 9977, 8029, 6157, 4990], rentBins: [299805, 144462, 155337, 31581, 8352, 4464], rentBinsMoe: [10457, 8619, 8699, 3252, 1854, 1137], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "42", abbr: "PA", hh: 5405581, hhMoe: 14199, own: 3738856, ownMoe: 22114, rent: 1666725, rentMoe: 20986, ownBins: [370461, 498204, 997074, 702869, 511760, 658488], ownBinsMoe: [12322, 13492, 18555, 15324, 10355, 10375], rentBins: [713798, 371750, 413636, 99177, 36607, 31757], rentBinsMoe: [15892, 14155, 12512, 6262, 4122, 2933], ownMedYear: 2010, ownMedYearMoe: 1 },
  { fips: "44", abbr: "RI", hh: 450467, hhMoe: 4304, own: 293926, ownMoe: 6539, rent: 156541, rentMoe: 6721, ownBins: [27369, 43055, 84670, 54961, 37072, 46799], ownBinsMoe: [3095, 4204, 6202, 4541, 3735, 3089], rentBins: [55893, 41212, 41747, 10894, 4050, 2745], rentBinsMoe: [4784, 4946, 4328, 2322, 1527, 1020], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "45", abbr: "SC", hh: 2296350, hhMoe: 12026, own: 1649384, ownMoe: 13290, rent: 646966, rentMoe: 15958, ownBins: [242469, 309151, 482029, 269241, 170091, 176403], ownBinsMoe: [9939, 11915, 12895, 8835, 7430, 7802], rentBins: [324017, 143127, 133376, 28616, 8199, 9631], rentBinsMoe: [12852, 7723, 9124, 3743, 1918, 2009], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "46", abbr: "SD", hh: 387580, hhMoe: 3932, own: 256889, ownMoe: 5301, rent: 130691, rentMoe: 5292, ownBins: [33167, 40982, 79401, 44930, 29271, 29138], ownBinsMoe: [3181, 3100, 4445, 2908, 2495, 2362], rentBins: [70277, 26744, 24455, 4854, 2159, 2202], rentBinsMoe: [4519, 3523, 2585, 1261, 780, 814], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "47", abbr: "TN", hh: 2954096, hhMoe: 11880, own: 1998766, ownMoe: 18922, rent: 955330, rentMoe: 17492, ownBins: [266198, 349558, 595625, 341851, 222973, 222561], ownBinsMoe: [12533, 12170, 16286, 10492, 8327, 7195], rentBins: [495551, 209194, 186837, 39403, 12886, 11459], rentBinsMoe: [14485, 9144, 10059, 4403, 2190, 1891], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "48", abbr: "TX", hh: 11607274, hhMoe: 26154, own: 7273364, ownMoe: 38723, rent: 4333910, rentMoe: 35839, ownBins: [1000461, 1341257, 2237155, 1336722, 744208, 613561], ownBinsMoe: [21338, 26267, 26194, 22141, 17663, 13114], rentBins: [2528817, 887723, 716788, 136476, 38661, 25445], rentBinsMoe: [36213, 24080, 18298, 8089, 3847, 3289], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "49", abbr: "UT", hh: 1208124, hhMoe: 6720, own: 829454, ownMoe: 9786, rent: 378670, rentMoe: 10759, ownBins: [110440, 152596, 282505, 141130, 70990, 71793], ownBinsMoe: [7057, 6668, 8086, 5638, 4089, 3355], rentBins: [226925, 81797, 55820, 9988, 2535, 1605], rentBinsMoe: [9804, 6793, 5314, 2076, 836, 582], ownMedYear: 2015, ownMedYearMoe: 1 },
  { fips: "50", abbr: "VT", hh: 285750, hhMoe: 2748, own: 207670, ownMoe: 4101, rent: 78080, rentMoe: 3871, ownBins: [19409, 32373, 59223, 39405, 26730, 30530], ownBinsMoe: [2302, 3140, 3884, 2864, 2178, 2143], rentBins: [35157, 17639, 18441, 5685, 533, 625], rentBinsMoe: [2889, 2340, 2553, 1602, 335, 315], ownMedYear: 2011, ownMedYearMoe: 1 },
  { fips: "51", abbr: "VA", hh: 3480219, hhMoe: 10199, own: 2362907, ownMoe: 18701, rent: 1117312, rentMoe: 17876, ownBins: [289720, 398918, 686767, 440731, 269954, 276817], ownBinsMoe: [10350, 12475, 14262, 9572, 8553, 8105], rentBins: [566709, 241338, 223322, 52842, 19040, 14061], rentBinsMoe: [14647, 7993, 10754, 4208, 2567, 2639], ownMedYear: 2013, ownMedYearMoe: 1 },
  { fips: "53", abbr: "WA", hh: 3180129, hhMoe: 10710, own: 1997703, ownMoe: 16415, rent: 1182426, rentMoe: 16485, ownBins: [257938, 351244, 646928, 367512, 201799, 172282], ownBinsMoe: [9886, 12300, 12652, 10193, 7715, 7832], rentBins: [624460, 244675, 241430, 51664, 12768, 7429], rentBinsMoe: [14830, 9896, 11278, 4873, 2185, 1444], ownMedYear: 2014, ownMedYearMoe: 1 },
  { fips: "54", abbr: "WV", hh: 747801, hhMoe: 6569, own: 558933, ownMoe: 8009, rent: 188868, rentMoe: 7991, ownBins: [56758, 75501, 152179, 103149, 73760, 97586], ownBinsMoe: [4379, 4114, 5701, 5076, 4391, 4295], rentBins: [90000, 39166, 42804, 10443, 2859, 3596], rentBinsMoe: [6234, 3939, 3877, 2014, 823, 1112], ownMedYear: 2010, ownMedYearMoe: 1 },
  { fips: "55", abbr: "WI", hh: 2567583, hhMoe: 9080, own: 1747732, ownMoe: 13592, rent: 819851, rentMoe: 12412, ownBins: [197030, 263416, 497410, 332840, 230212, 226824], ownBinsMoe: [7666, 9350, 12012, 7903, 7202, 6856], rentBins: [364284, 190063, 192644, 49244, 12612, 11004], rentBinsMoe: [10337, 8899, 8115, 4905, 1662, 1845], ownMedYear: 2012, ownMedYearMoe: 1 },
  { fips: "56", abbr: "WY", hh: 256608, hhMoe: 3485, own: 179037, ownMoe: 4689, rent: 77571, rentMoe: 4671, ownBins: [26750, 33458, 54243, 30656, 15973, 17957], ownBinsMoe: [3006, 3246, 4114, 3044, 2294, 1812], rentBins: [42164, 16946, 14641, 1896, 843, 1081], rentBinsMoe: [3711, 2774, 2689, 841, 481, 626], ownMedYear: 2015, ownMedYearMoe: 2 },
];

export interface PeriodStat {
  key: (typeof MOVE_PERIODS)[number]["key"];
  label: string;
  owners: number;
  ownersMoe: number;
  /** owner-occupied units that moved in during the period, as a share of all owner-occupied units */
  ownShare: Share;
  renters: number;
  rentersMoe: number;
  /** renter-occupied units that moved in during the period, as a share of all renter-occupied units */
  rentShare: Share;
}

export interface CountShare {
  n: number;
  moe: number;
  share: Share;
}

export interface StayResult extends StayRow {
  name: string;
  /** 1 = the longest median stay of owner householders */
  rank: number;
  /** B25077 median home value, dollars */
  value: number;
  valueMoe: number;
  /** B19013 median household income, dollars a year */
  income: number;
  incomeMoe: number;
  /** the six move-in periods, most recent first */
  periods: PeriodStat[];
  /** years the median owner householder has been in the home: the ACS year minus B25039_002 (the margin is that of the year) */
  ownYears: Ratio;
  /** owners who moved in during 2020 or later, with the count */
  ownSince2020: CountShare;
  /** owners who moved in during 2019 or earlier (at least about six years) */
  own6plus: CountShare;
  /** owners who moved in during 2009 or earlier (at least about sixteen years) */
  own16plus: CountShare;
  /** owners who moved in during 1999 or earlier (at least about twenty-six years) */
  own26plus: CountShare;
  /** renters who moved in during 2023 or later, with the count */
  rentSince2023: CountShare;
  /** renters who moved in during 2019 or earlier (at least about six years) */
  rent6plus: CountShare;
  /** the share of owners in the home six years or more divided by the share of renters in the home six years or more */
  ownerOverRenter6plus: Ratio;
  /** B25003 homeownership rate, from the homeownership rate report */
  ownRate: Share;
  /** loan on the median home at the pinned down payment, dollars */
  loan: number;
  /** monthly principal and interest on that loan at the pinned rate, dollars */
  pi: number;
  /** principal repaid in a stay as long as the median owner's, dollars (the margin follows the year of the stay) */
  principalPaid: Ratio;
  /** that principal as a share of the loan, percent */
  principalPaidPct: Ratio;
  /** interest paid in the same stay, dollars */
  interestPaid: Ratio;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

function slice(bins: number[], moes: number[], idx: readonly number[]) {
  return { n: sum(idx.map((i) => bins[i])), moe: rss(idx.map((i) => moes[i])) };
}

function countShare(bins: number[], moes: number[], idx: readonly number[], den: number, denMoe: number): CountShare {
  const s = slice(bins, moes, idx);
  return { n: s.n, moe: s.moe, share: share(s.n, s.moe, den, denMoe) };
}

/** Balance left on a fixed-rate loan after `years` of payments. */
export function balanceAfter(loan: number, annualRatePct: number, termYears: number, years: number): number {
  const r = annualRatePct / 100 / 12;
  const n = termYears * 12;
  const k = Math.max(0, Math.min(n, Math.round(years * 12)));
  return (loan * (Math.pow(1 + r, n) - Math.pow(1 + r, k))) / (Math.pow(1 + r, n) - 1);
}

export function stayOutcome(loan: number, pi: number, years: number) {
  const principal = loan - balanceAfter(loan, AFFORDABILITY_PINNED.rate, AFFORDABILITY_PINNED.termYears, years);
  const interest = pi * 12 * Math.max(0, years) - principal;
  return { principal, interest };
}

function compute(
  row: StayRow,
  name: string,
  inputs: { value: number; valueMoe: number; income: number; incomeMoe: number },
  afford: { loan: number; pi: number },
  ownRate: Share,
): Omit<StayResult, "rank"> {
  const periods: PeriodStat[] = MOVE_PERIODS.map((p, i) => ({
    key: p.key,
    label: p.label,
    owners: row.ownBins[i],
    ownersMoe: row.ownBinsMoe[i],
    ownShare: share(row.ownBins[i], row.ownBinsMoe[i], row.own, row.ownMoe),
    renters: row.rentBins[i],
    rentersMoe: row.rentBinsMoe[i],
    rentShare: share(row.rentBins[i], row.rentBinsMoe[i], row.rent, row.rentMoe),
  }));
  const ownSince2020 = countShare(row.ownBins, row.ownBinsMoe, THRESHOLDS.since2020, row.own, row.ownMoe);
  const own6plus = countShare(row.ownBins, row.ownBinsMoe, THRESHOLDS.by2019, row.own, row.ownMoe);
  const own16plus = countShare(row.ownBins, row.ownBinsMoe, THRESHOLDS.by2009, row.own, row.ownMoe);
  const own26plus = countShare(row.ownBins, row.ownBinsMoe, THRESHOLDS.by1999, row.own, row.ownMoe);
  const rentSince2023 = countShare(row.rentBins, row.rentBinsMoe, [0], row.rent, row.rentMoe);
  const rent6plus = countShare(row.rentBins, row.rentBinsMoe, THRESHOLDS.by2019, row.rent, row.rentMoe);

  const years = REPORT.acsYear - row.ownMedYear;
  const moeYears = row.ownMedYearMoe;
  const mid = stayOutcome(afford.loan, afford.pi, years);
  const lo = stayOutcome(afford.loan, afford.pi, years - moeYears);
  const hi = stayOutcome(afford.loan, afford.pi, years + moeYears);
  const principalMoe = (hi.principal - lo.principal) / 2;
  const interestMoe = (hi.interest - lo.interest) / 2;

  return {
    ...row,
    name,
    ...inputs,
    periods,
    ownYears: { value: years, moe: moeYears },
    ownSince2020,
    own6plus,
    own16plus,
    own26plus,
    rentSince2023,
    rent6plus,
    ownerOverRenter6plus: ratio(own6plus.share.pct, own6plus.share.moe, rent6plus.share.pct, rent6plus.share.moe),
    ownRate,
    loan: afford.loan,
    pi: afford.pi,
    principalPaid: { value: mid.principal, moe: principalMoe },
    principalPaidPct: { value: (mid.principal / afford.loan) * 100, moe: (principalMoe / afford.loan) * 100 },
    interestPaid: { value: mid.interest, moe: interestMoe },
  };
}

/** All 50 states and DC, ranked from the longest to the shortest median stay of owner householders (ties broken by the share of owners in the home since 2009 or earlier). */
export const STATE_RESULTS: StayResult[] = STAY_ROWS.map((row) => {
  const base = STATE_ROWS.find((s) => s.fips === row.fips);
  if (!base) throw new Error(`Missing housing input for FIPS ${row.fips}`);
  if (base.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  const aff = AFFORDABILITY_RESULTS.find((s) => s.abbr === row.abbr);
  if (!aff) throw new Error(`Missing mortgage affordability result for ${row.abbr}`);
  const tenure = TENURE_RESULTS.find((t) => t.abbr === row.abbr);
  if (!tenure) throw new Error(`Missing homeownership result for ${row.abbr}`);
  return compute(row, base.name, base, aff, tenure.rate);
})
  .sort(
    (a, b) =>
      b.ownYears.value - a.ownYears.value ||
      b.own16plus.share.pct - a.own16plus.share.pct ||
      a.name.localeCompare(b.name),
  )
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<StayResult, "rank"> = compute(US_STAY_ROW, "United States", US_ROW, AFFORDABILITY_US, TENURE_US.rate);

export function getStateResult(abbr: string): StayResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

// ---- Ties to the source tables and to the companion reports ---------------------------------------------------------

/** Years each period covers, from the earliest to the latest year a householder could have moved in. The top period runs to the survey year. */
const PERIOD_YEARS: [number, number][] = [
  [2023, 2025],
  [2020, 2022],
  [2010, 2019],
  [2000, 2009],
  [1990, 1999],
  [1900, 1989],
];

(function checkTies() {
  const rows = [...STAY_ROWS, US_STAY_ROW];
  if (rows.length !== 52) throw new Error(`length-of-homeownership-by-state: expected 50 states, DC, and the U.S., found ${rows.length} rows`);
  for (const r of rows) {
    if (r.ownBins.length !== 6 || r.ownBinsMoe.length !== 6 || r.rentBins.length !== 6 || r.rentBinsMoe.length !== 6) {
      throw new Error(`${r.abbr}: expected six move-in periods for owners and renters`);
    }
    if (sum(r.ownBins) !== r.own) throw new Error(`${r.abbr}: the owner periods do not add up to B25038_002`);
    if (sum(r.rentBins) !== r.rent) throw new Error(`${r.abbr}: the renter periods do not add up to B25038_009`);
    if (r.own + r.rent !== r.hh) throw new Error(`${r.abbr}: owner and renter units do not add up to B25038_001`);
    const tenure = r.abbr === "US" ? TENURE_US : TENURE_RESULTS.find((t) => t.abbr === r.abbr);
    if (!tenure) throw new Error(`${r.abbr}: no row in the homeownership report`);
    if (tenure.hh !== r.hh || tenure.hhMoe !== r.hhMoe) throw new Error(`${r.abbr}: occupied units differ from the homeownership report (B25003_001)`);
    if (tenure.own !== r.own || tenure.ownMoe !== r.ownMoe) throw new Error(`${r.abbr}: owner-occupied units differ from the homeownership report (B25003_002)`);
    if (tenure.rent !== r.rent || tenure.rentMoe !== r.rentMoe) throw new Error(`${r.abbr}: renter-occupied units differ from the homeownership report (B25003_003)`);
    if (r.ownMedYearMoe <= 0) throw new Error(`${r.abbr}: the owner median year has no margin of error`);
    // The median year must sit in (or, after rounding, next to) the period where the owners, counted from the most recent move, reach half.
    let cum = 0;
    let at = 0;
    for (let i = 0; i < 6; i++) {
      if (cum + r.ownBins[i] >= r.own / 2) {
        at = i;
        break;
      }
      cum += r.ownBins[i];
    }
    const [from, to] = PERIOD_YEARS[at];
    if (r.ownMedYear < from - 1 || r.ownMedYear > to + 1) {
      throw new Error(`${r.abbr}: the median year ${r.ownMedYear} is not in the period (${from} to ${to}) that holds the middle of B25038`);
    }
  }
  for (let i = 0; i < 6; i++) {
    if (sum(STAY_ROWS.map((r) => r.ownBins[i])) !== US_STAY_ROW.ownBins[i]) {
      throw new Error(`length-of-homeownership-by-state: the state rows do not add up to the U.S. row for owner period ${i}`);
    }
    if (sum(STAY_ROWS.map((r) => r.rentBins[i])) !== US_STAY_ROW.rentBins[i]) {
      throw new Error(`length-of-homeownership-by-state: the state rows do not add up to the U.S. row for renter period ${i}`);
    }
  }
  for (const k of ["hh", "own", "rent"] as const) {
    if (sum(STAY_ROWS.map((r) => r[k])) !== US_STAY_ROW[k]) {
      throw new Error(`length-of-homeownership-by-state: the state rows do not add up to the U.S. row for ${k}`);
    }
  }
})();

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_longest_median_owner_stay",
  "state",
  "abbr",
  "fips",
  "occupied_housing_units",
  "occupied_housing_units_moe90",
  "owner_occupied_units",
  "owner_occupied_units_moe90",
  "renter_occupied_units",
  "renter_occupied_units_moe90",
  "owner_median_year_moved_in",
  "owner_median_year_moved_in_moe90_years",
  "owner_median_years_in_home",
  "owner_median_years_in_home_moe90_years",
  "owners_moved_in_2023_or_later_pct",
  "owners_moved_in_2023_or_later_moe90_pts",
  "owners_moved_in_2020_to_2022_pct",
  "owners_moved_in_2020_to_2022_moe90_pts",
  "owners_moved_in_2010_to_2019_pct",
  "owners_moved_in_2010_to_2019_moe90_pts",
  "owners_moved_in_2000_to_2009_pct",
  "owners_moved_in_2000_to_2009_moe90_pts",
  "owners_moved_in_1990_to_1999_pct",
  "owners_moved_in_1990_to_1999_moe90_pts",
  "owners_moved_in_1989_or_earlier_pct",
  "owners_moved_in_1989_or_earlier_moe90_pts",
  "owners_moved_in_2020_or_later_pct",
  "owners_moved_in_2020_or_later_moe90_pts",
  "owners_moved_in_2019_or_earlier_pct",
  "owners_moved_in_2019_or_earlier_moe90_pts",
  "owners_moved_in_2009_or_earlier_units",
  "owners_moved_in_2009_or_earlier_moe90_units",
  "owners_moved_in_2009_or_earlier_pct",
  "owners_moved_in_2009_or_earlier_moe90_pts",
  "owners_moved_in_1999_or_earlier_pct",
  "owners_moved_in_1999_or_earlier_moe90_pts",
  "renters_moved_in_2023_or_later_pct",
  "renters_moved_in_2023_or_later_moe90_pts",
  "renters_moved_in_2020_to_2022_pct",
  "renters_moved_in_2020_to_2022_moe90_pts",
  "renters_moved_in_2010_to_2019_pct",
  "renters_moved_in_2010_to_2019_moe90_pts",
  "renters_moved_in_2000_to_2009_pct",
  "renters_moved_in_2000_to_2009_moe90_pts",
  "renters_moved_in_1990_to_1999_pct",
  "renters_moved_in_1990_to_1999_moe90_pts",
  "renters_moved_in_1989_or_earlier_pct",
  "renters_moved_in_1989_or_earlier_moe90_pts",
  "renters_moved_in_2019_or_earlier_pct",
  "renters_moved_in_2019_or_earlier_moe90_pts",
  "owners_over_renters_in_home_6_plus_years_ratio",
  "owners_over_renters_in_home_6_plus_years_moe90_ratio",
  "homeownership_rate_pct",
  "homeownership_rate_moe90_pts",
  "median_home_value_usd",
  "median_home_value_moe90_usd",
  "mortgage_rate_pct",
  "monthly_principal_interest_on_median_home_usd",
  "principal_repaid_in_median_owner_stay_usd",
  "principal_repaid_in_median_owner_stay_moe90_usd",
  "principal_repaid_in_median_owner_stay_pct_of_loan",
  "principal_repaid_in_median_owner_stay_pct_of_loan_moe90_pts",
  "interest_paid_in_median_owner_stay_usd",
  "interest_paid_in_median_owner_stay_moe90_usd",
] as const;

function csvLine(r: StayResult | (Omit<StayResult, "rank"> & { rank?: number })): string {
  const p = r.periods;
  const cells: (string | number)[] = [
    r.rank ?? "",
    r.name,
    r.abbr,
    r.fips,
    r.hh,
    r.hhMoe,
    r.own,
    r.ownMoe,
    r.rent,
    r.rentMoe,
    r.ownMedYear,
    r.ownMedYearMoe,
    r.ownYears.value,
    r.ownYears.moe,
  ];
  for (const x of p) cells.push(round(x.ownShare.pct, 2), round(x.ownShare.moe, 2));
  cells.push(
    round(r.ownSince2020.share.pct, 2),
    round(r.ownSince2020.share.moe, 2),
    round(r.own6plus.share.pct, 2),
    round(r.own6plus.share.moe, 2),
    r.own16plus.n,
    round(r.own16plus.moe),
    round(r.own16plus.share.pct, 2),
    round(r.own16plus.share.moe, 2),
    round(r.own26plus.share.pct, 2),
    round(r.own26plus.share.moe, 2),
  );
  for (const x of p) cells.push(round(x.rentShare.pct, 2), round(x.rentShare.moe, 2));
  cells.push(
    round(r.rent6plus.share.pct, 2),
    round(r.rent6plus.share.moe, 2),
    round(r.ownerOverRenter6plus.value, 2),
    round(r.ownerOverRenter6plus.moe, 2),
    round(r.ownRate.pct, 2),
    round(r.ownRate.moe, 2),
    r.value,
    r.valueMoe,
    AFFORDABILITY_PINNED.rate,
    round(r.pi),
    round(r.principalPaid.value),
    round(r.principalPaid.moe),
    round(r.principalPaidPct.value, 2),
    round(r.principalPaidPct.moe, 2),
    round(r.interestPaid.value),
    round(r.interestPaid.moe),
  );
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
