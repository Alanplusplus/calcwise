/**
 * Data and calculations for the "Homeownership Rate by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year) were read on 2026-12-05 from the Census Bureau's table-based ACS Summary
 * File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData, files
 * acsdt1y2025-b25003 and acsdt1y2025-b25007). The Census API requires a key and was not used. Row
 * labels were checked against the Census variable list (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, the occupied housing units (B25003_001), the owner-occupied units
 * (B25003_002) and the renter-occupied units (B25003_003), and the nine age-of-householder cells of table
 * B25007 for owners (B25007_003 to _011) and for renters (B25007_013 to _021), each with its published margin
 * of error. A householder is the person in whose name the home is owned or rented, so a count of occupied
 * units is a count of households. The five age groups on the page add up the published cells: under 35
 * (15 to 24 and 25 to 34), 35 to 44, 45 to 54, 55 to 64 (55 to 59 and 60 to 64), and 65 and over (65 to 74,
 * 75 to 84, 85 and over). A rate is owners divided by owners plus renters; the margin of a sum is the
 * square root of the sum of the squared margins, and the margin of a share or a difference follows the ACS
 * General Handbook, chapter 8.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). In all 52 rows owners plus renters equal the household total, the nine owner cells add up to
 * B25003_002 and the nine renter cells to B25003_003, and the same counts appear in table B25007's own
 * totals. The 51 state and DC rows add up exactly to the U.S. row for every cell. The owner and renter counts
 * equal the ones the housing cost burden report stores from tables B25070 and B25091 (the guard below fails
 * the build if they ever differ). No cell is missing or a Census placeholder.
 *
 * Median home value (B25077) and median household income (B19013) are NOT stored again here: they come
 * from the mortgage affordability report's STATE_ROWS, so all the reports use the same figures. The guard
 * below fails the build if that report moves to a different ACS year before this one does.
 *
 * What the ACS counts: occupied housing units, by whether the household owns (with or without a mortgage) or
 * rents (with or without cash rent), and the age of the person in whose name it is held. It does not count
 * second homes, vacant homes, or people who live in group quarters such as dormitories and nursing homes,
 * and it cannot say whether an older householder bought young and stayed or bought late. The two down
 * payment figures are what-ifs: a round share of one place's median home value.
 */

import { REPORT as AFFORDABILITY_REPORT, STATE_ROWS, US_ROW, pct1, usd0 } from "./mortgage-affordability-by-state";
import { STATE_RESULTS as BURDEN_RESULTS, US_RESULT as BURDEN_US } from "./housing-cost-burden-by-state";
import { ratio, rss, share, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "homeownership-rate-by-state",
  path: "/reports/homeownership-rate-by-state",
  csvPath: "/reports/homeownership-rate-by-state/data.csv",
  datePublished: "2026-12-05",
  dateModified: "2026-12-05",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
  /** Smallest down payment on an FHA-insured loan (borrower with a credit score of 580 or higher), percent of price. A what-if. */
  downPaymentLowPct: 3.5,
  /** Down payment that avoids private mortgage insurance on a conventional loan, percent of price. A what-if. */
  downPaymentHighPct: 20,
} as const;

if (AFFORDABILITY_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `homeownership-rate-by-state uses ACS ${REPORT.acsYear} but mortgage-affordability-by-state now uses ACS ` +
      `${AFFORDABILITY_REPORT.acsYear}. Refresh the rows in src/lib/reports/homeownership-rate-by-state.ts ` +
      `(tables B25003, B25007) in the same change.`,
  );
}

export const REPORT_SOURCES = {
  acsTenure: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25003 (tenure)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25003",
  },
  acsTenureAge: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25007 (tenure by age of householder)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25007",
  },
  acsHome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25077 (median value), used for the down payment what-if",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25077",
  },
  acsIncome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19013 (median household income), used for the down payment what-if",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19013",
  },
  acsFile: {
    label: "Census Bureau, 2025 ACS 1-year Summary File, table-based format (released Oct. 29, 2026)",
    href: "https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/",
  },
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (tenure, householder, age)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  fhaDownPayment: {
    label: "FDIC, 203(b) Mortgage Insurance Program summary (FHA 3.5% down, 580+ credit score)",
    href: "https://www.fdic.gov/resources/bankers/affordable-mortgage-lending-center/guide/part-1-docs/203b-mortgage-insurance-program.pdf",
  },
} as const;

/** The five age groups of the page, as positions in the nine published B25007 age cells. */
export const AGE_GROUPS = [
  { key: "under35", label: "Under 35", csv: "under_35", cells: [0, 1] },
  { key: "35to44", label: "35 to 44", csv: "35_to_44", cells: [2] },
  { key: "45to54", label: "45 to 54", csv: "45_to_54", cells: [3] },
  { key: "55to64", label: "55 to 64", csv: "55_to_64", cells: [4, 5] },
  { key: "65plus", label: "65 and over", csv: "65_plus", cells: [6, 7, 8] },
] as const;

/** The nine age cells Census publishes for householders, in file order. */
export const AGE_CELL_LABELS = [
  "15 to 24",
  "25 to 34",
  "35 to 44",
  "45 to 54",
  "55 to 59",
  "60 to 64",
  "65 to 74",
  "75 to 84",
  "85 and over",
] as const;

export interface TenureRow {
  fips: string;
  abbr: string;
  /** B25003_001: occupied housing units, which is the number of households */
  hh: number;
  hhMoe: number;
  /** B25003_002: owner-occupied housing units */
  own: number;
  ownMoe: number;
  /** B25003_003: renter-occupied housing units */
  rent: number;
  rentMoe: number;
  /** B25007_003 to _011: owner-occupied units by age of householder, in AGE_CELL_LABELS order */
  ownAge: number[];
  ownAgeMoe: number[];
  /** B25007_013 to _021: renter-occupied units by age of householder, in AGE_CELL_LABELS order */
  rentAge: number[];
  rentAgeMoe: number[];
}

export const US_TENURE_ROW: TenureRow =
{ fips: "00", abbr: "US", hh: 134063422, hhMoe: 130863, own: 87511734, ownMoe: 290818, rent: 46551688, rentMoe: 193219, ownAge: [821849, 7896773, 14317611, 15272323, 8263485, 9605511, 17653619, 10623630, 3056933], ownAgeMoe: [25244, 77235, 79093, 67019, 50587, 53088, 61938, 48834, 25205], rentAge: [4309194, 12210955, 9239969, 6621282, 2803867, 2899651, 4667862, 2635923, 1162985], rentAgeMoe: [46418, 74224, 71113, 62382, 37052, 39122, 42309, 29789, 22132] };

const TENURE_ROWS: TenureRow[] = [
  { fips: "01", abbr: "AL", hh: 2070835, hhMoe: 13313, own: 1468988, ownMoe: 13637, rent: 601847, rentMoe: 13745, ownAge: [21368, 149852, 219858, 239498, 139123, 162764, 300232, 183390, 52903], ownAgeMoe: [2908, 7408, 7350, 7514, 6337, 6148, 6236, 4763, 3818], rentAge: [64950, 140008, 118027, 93001, 37180, 37198, 64995, 35898, 10590], rentAgeMoe: [5220, 7987, 7262, 6088, 4074, 3616, 4619, 3772, 1827] },
  { fips: "02", abbr: "AK", hh: 278920, hhMoe: 3561, own: 185494, ownMoe: 3875, rent: 93426, rentMoe: 4378, ownAge: [1076, 20002, 38521, 29554, 17438, 20101, 37390, 18030, 3382], ownAgeMoe: [570, 2564, 2536, 2438, 2025, 2203, 1837, 1398, 852], rentAge: [12692, 26826, 22160, 11413, 3614, 4968, 7896, 3056, 801], rentAgeMoe: [2201, 2662, 3047, 2027, 1096, 1291, 1338, 839, 379] },
  { fips: "04", abbr: "AZ", hh: 3040935, hhMoe: 13096, own: 2028249, ownMoe: 16762, rent: 1012686, rentMoe: 18271, ownAge: [20648, 176328, 308771, 319254, 181603, 209719, 433962, 306591, 71373], ownAgeMoe: [3837, 8824, 8719, 9311, 7192, 8361, 8230, 7028, 4241], rentAge: [127770, 282147, 184744, 144876, 57041, 54569, 85987, 54822, 20730], rentAgeMoe: [8088, 10131, 10023, 7673, 5967, 4454, 6724, 4481, 2929] },
  { fips: "05", abbr: "AR", hh: 1277805, hhMoe: 8667, own: 858749, ownMoe: 10972, rent: 419056, rentMoe: 9859, ownAge: [12535, 86699, 131991, 144782, 74544, 97594, 177672, 104440, 28492], ownAgeMoe: [2245, 5593, 5535, 5786, 3927, 5204, 4632, 3968, 2900], rentAge: [51667, 110172, 81092, 57926, 22986, 24628, 38314, 24834, 7437], rentAgeMoe: [4182, 7178, 6666, 4628, 3158, 3360, 3471, 2738, 1401] },
  { fips: "06", abbr: "CA", hh: 13898622, hhMoe: 27332, own: 7739255, ownMoe: 41400, rent: 6159367, rentMoe: 44094, ownAge: [41808, 507712, 1253906, 1408515, 769983, 882791, 1572073, 996402, 306065], ownAgeMoe: [4667, 11668, 18018, 19288, 14852, 15133, 16828, 15532, 9018], rentAge: [368385, 1526278, 1388263, 1024138, 417747, 392368, 588693, 327332, 126163], rentAgeMoe: [14688, 22056, 17497, 18692, 13064, 13065, 15052, 9241, 6357] },
  { fips: "08", abbr: "CO", hh: 2483142, hhMoe: 10139, own: 1621891, ownMoe: 15125, rent: 861251, rentMoe: 15840, ownAge: [18834, 173463, 311469, 291814, 144910, 161594, 303664, 173452, 42691], ownAgeMoe: [3314, 6775, 8495, 7598, 5662, 6494, 5541, 5113, 3050], rentAge: [109818, 292053, 165811, 99942, 34206, 42370, 63259, 34422, 19370], rentAgeMoe: [6881, 10336, 8661, 6610, 4199, 4057, 4324, 3469, 2552] },
  { fips: "09", abbr: "CT", hh: 1456915, hhMoe: 7398, own: 970885, ownMoe: 9905, rent: 486030, rentMoe: 10563, ownAge: [3900, 73688, 156747, 175059, 96321, 110879, 197597, 119068, 37626], ownAgeMoe: [1534, 4962, 5649, 6536, 4587, 4685, 4836, 5090, 3120], rentAge: [28046, 108311, 100128, 62910, 33226, 40723, 56826, 39980, 15880], rentAgeMoe: [3532, 5454, 6609, 5137, 3667, 4526, 4898, 3368, 2159] },
  { fips: "10", abbr: "DE", hh: 422123, hhMoe: 4587, own: 315269, ownMoe: 6875, rent: 106854, rentMoe: 7659, ownAge: [2145, 24862, 45291, 46836, 30912, 35762, 74479, 43600, 11382], ownAgeMoe: [961, 2763, 3848, 3044, 2901, 3216, 2918, 2460, 1644], rentAge: [8496, 24805, 24916, 14985, 7353, 5878, 12220, 5313, 2888], rentAgeMoe: [3024, 3451, 3713, 2946, 2239, 1680, 2084, 1444, 1071] },
  { fips: "11", abbr: "DC", hh: 333195, hhMoe: 4240, own: 126951, ownMoe: 4991, rent: 206244, rentMoe: 6179, ownAge: [1040, 10438, 33325, 23607, 10994, 9480, 19073, 14777, 4217], ownAgeMoe: [939, 1921, 2948, 2079, 1953, 1641, 2240, 1815, 1372], rentAge: [15082, 83966, 35937, 19674, 8950, 12313, 19424, 8409, 2489], rentAgeMoe: [2300, 3796, 3255, 2985, 2504, 2605, 2203, 1556, 858] },
  { fips: "12", abbr: "FL", hh: 9326796, hhMoe: 31150, own: 6345311, ownMoe: 42598, rent: 2981485, rentMoe: 30575, ownAge: [45112, 446472, 873627, 1003003, 583326, 741148, 1400439, 973877, 278307], ownAgeMoe: [4850, 15941, 19014, 17535, 15441, 15135, 15132, 15045, 9804], rentAge: [230509, 735131, 613754, 469634, 200763, 182796, 294425, 177365, 77108], rentAgeMoe: [11575, 19772, 17042, 14922, 9507, 9969, 11623, 8647, 4983] },
  { fips: "13", abbr: "GA", hh: 4269857, hhMoe: 14138, own: 2825592, ownMoe: 27198, rent: 1444265, rentMoe: 24015, ownAge: [25816, 256402, 464879, 544481, 289908, 316656, 531882, 314231, 81337], ownAgeMoe: [3321, 12021, 13737, 11649, 8835, 8979, 10393, 7440, 4681], rentAge: [123376, 401691, 306003, 221282, 83095, 82458, 132176, 70559, 23625], rentAgeMoe: [8648, 13914, 11976, 11041, 6081, 6143, 7772, 5545, 2864] },
  { fips: "15", abbr: "HI", hh: 500883, hhMoe: 5945, own: 314269, ownMoe: 7066, rent: 186614, rentMoe: 5906, ownAge: [1238, 18338, 41316, 49392, 28902, 34784, 70786, 51212, 18301], ownAgeMoe: [485, 2472, 3160, 3294, 2599, 2853, 2636, 2623, 2243], rentAge: [13959, 40895, 37339, 28453, 13105, 11468, 25464, 11645, 4286], rentAgeMoe: [1964, 3310, 3802, 3433, 1910, 1883, 2522, 1679, 991] },
  { fips: "16", abbr: "ID", hh: 765200, hhMoe: 5511, own: 544227, ownMoe: 8165, rent: 220973, rentMoe: 6953, ownAge: [5547, 58212, 92399, 88290, 48012, 58013, 110387, 67897, 15470], ownAgeMoe: [1213, 3914, 3934, 3574, 3119, 3504, 3576, 2902, 1952], rentAge: [33135, 60712, 40441, 31956, 8980, 12044, 18236, 9731, 5738], rentAgeMoe: [3346, 3975, 3633, 3780, 1484, 2124, 2359, 1620, 1135] },
  { fips: "17", abbr: "IL", hh: 5134283, hhMoe: 13761, own: 3478753, ownMoe: 24036, rent: 1655530, rentMoe: 22540, ownAge: [31490, 326429, 585966, 629529, 332820, 373349, 673848, 402538, 122784], ownAgeMoe: [3714, 9897, 11953, 10539, 9369, 8164, 8883, 9076, 5125], rentAge: [149541, 465437, 313219, 217849, 94760, 109519, 165832, 89948, 49425], rentAgeMoe: [7352, 11975, 12033, 10183, 6223, 6872, 7884, 5999, 3874] },
  { fips: "18", abbr: "IN", hh: 2816686, hhMoe: 9835, own: 1998396, ownMoe: 16788, rent: 818290, rentMoe: 14171, ownAge: [30758, 227607, 339790, 347461, 175873, 210929, 383530, 218749, 63699], ownAgeMoe: [3424, 7983, 8205, 8266, 6790, 6693, 6542, 5716, 3855], rentAge: [113246, 204524, 147901, 103610, 46235, 50549, 86368, 43537, 22320], rentAgeMoe: [6437, 8509, 7678, 6403, 4288, 4600, 5158, 3327, 2609] },
  { fips: "19", abbr: "IA", hh: 1355504, hhMoe: 6652, own: 967728, ownMoe: 10381, rent: 387776, rentMoe: 9082, ownAge: [19036, 111938, 163860, 156759, 84174, 98536, 189764, 107865, 35796], ownAgeMoe: [2813, 4654, 4807, 3836, 3505, 3677, 4259, 3960, 3126], rentAge: [64726, 92805, 62212, 45755, 19920, 23374, 37313, 24484, 17187], rentAgeMoe: [3816, 5683, 4258, 3892, 2856, 2747, 3372, 2253, 2385] },
  { fips: "20", abbr: "KS", hh: 1205638, hhMoe: 6563, own: 813999, ownMoe: 9852, rent: 391639, rentMoe: 9435, ownAge: [13801, 86175, 142962, 133451, 71472, 82600, 161121, 95651, 26766], ownAgeMoe: [2305, 4860, 5382, 4641, 3954, 3799, 3766, 3670, 2240], rentAge: [59529, 92110, 70308, 51016, 22250, 21986, 39522, 21629, 13289], rentAgeMoe: [4286, 4297, 5591, 4084, 2712, 2887, 3239, 2268, 1932] },
  { fips: "21", abbr: "KY", hh: 1885581, hhMoe: 9687, own: 1286890, ownMoe: 14947, rent: 598691, rentMoe: 13222, ownAge: [14636, 126693, 209354, 220773, 120080, 141696, 259576, 152772, 41310], ownAgeMoe: [2177, 6661, 6832, 6304, 5577, 5818, 4876, 5219, 3094], rentAge: [75444, 146750, 102861, 85382, 39421, 41402, 62586, 32580, 12265], rentAgeMoe: [5623, 6656, 7391, 6009, 4199, 4228, 4317, 2884, 1820] },
  { fips: "22", abbr: "LA", hh: 1855847, hhMoe: 11110, own: 1261729, ownMoe: 15061, rent: 594118, rentMoe: 14063, ownAge: [15270, 113823, 208921, 215269, 110723, 140569, 259384, 152330, 45440], ownAgeMoe: [2885, 5385, 8278, 7309, 5097, 6772, 6719, 5369, 4127], rentAge: [64179, 147018, 118044, 78468, 37523, 42822, 67712, 28595, 9757], rentAgeMoe: [5199, 7675, 8015, 5891, 4156, 4209, 4579, 3341, 1857] },
  { fips: "23", abbr: "ME", hh: 620759, hhMoe: 6210, own: 459164, ownMoe: 6227, rent: 161595, rentMoe: 6686, ownAge: [3603, 38252, 69832, 72055, 41931, 55739, 104206, 58277, 15269], ownAgeMoe: [1177, 3242, 3848, 3317, 2947, 3196, 3265, 2306, 1633], rentAge: [15119, 42747, 24772, 20295, 8876, 8205, 19400, 14729, 7452], rentAgeMoe: [2511, 3554, 3307, 2871, 1871, 1388, 2367, 1835, 1501] },
  { fips: "24", abbr: "MD", hh: 2428843, hhMoe: 9986, own: 1635289, ownMoe: 15769, rent: 793554, rentMoe: 13555, ownAge: [8912, 133881, 288980, 300662, 160204, 187460, 314944, 186112, 54134], ownAgeMoe: [2047, 7451, 8570, 7985, 6815, 8262, 6268, 5953, 2971], rentAge: [59953, 193864, 162176, 116022, 48253, 55436, 87310, 49112, 21428], rentAgeMoe: [5030, 7702, 9223, 5802, 5122, 5476, 6070, 4972, 2697] },
  { fips: "25", abbr: "MA", hh: 2827794, hhMoe: 12938, own: 1774484, ownMoe: 14797, rent: 1053310, rentMoe: 16029, ownAge: [5084, 130781, 292813, 312385, 177482, 217307, 358377, 218043, 62212], ownAgeMoe: [1501, 6953, 8306, 7750, 6229, 6682, 7099, 6206, 4058], rentAge: [70722, 272414, 194054, 138000, 67330, 75271, 125201, 78154, 32164], rentAgeMoe: [4870, 9317, 9048, 7979, 5208, 5974, 7010, 5846, 3871] },
  { fips: "26", abbr: "MI", hh: 4150990, hhMoe: 12914, own: 3075243, ownMoe: 18580, rent: 1075747, rentMoe: 16514, ownAge: [32253, 317465, 487946, 508392, 295892, 333051, 626021, 369092, 105131], ownAgeMoe: [3188, 7911, 8309, 8180, 8083, 7206, 7317, 8355, 4356], rentAge: [118363, 267031, 182812, 142689, 67192, 67354, 129345, 68632, 32329], rentAgeMoe: [6044, 8136, 8234, 6755, 5335, 4889, 6361, 4550, 3031] },
  { fips: "27", abbr: "MN", hh: 2391870, hhMoe: 8635, own: 1723926, ownMoe: 12370, rent: 667944, rentMoe: 11040, ownAge: [21546, 190617, 318411, 299493, 154050, 187733, 319727, 181589, 50760], ownAgeMoe: [2657, 6772, 6021, 5850, 4543, 4827, 5141, 4757, 2993], rentAge: [89672, 174810, 116332, 77518, 35626, 34068, 65120, 44115, 30683], rentAgeMoe: [5372, 6817, 5754, 5783, 3760, 3373, 4514, 3793, 3035] },
  { fips: "28", abbr: "MS", hh: 1197317, hhMoe: 8286, own: 857689, ownMoe: 10683, rent: 339628, rentMoe: 11085, ownAge: [12748, 77177, 129375, 152023, 80358, 90597, 180860, 101445, 33106], ownAgeMoe: [2701, 4811, 5575, 6098, 4887, 5004, 4576, 3661, 2871], rentAge: [29558, 87412, 64522, 53968, 20837, 24197, 37669, 15353, 6112], rentAgeMoe: [3955, 6070, 5474, 5533, 2496, 2745, 3326, 2765, 1555] },
  { fips: "29", abbr: "MO", hh: 2604619, hhMoe: 11993, own: 1798959, ownMoe: 16531, rent: 805660, rentMoe: 14590, ownAge: [24143, 194590, 300649, 294501, 160729, 193254, 360362, 208142, 62589], ownAgeMoe: [3199, 7120, 7105, 6231, 5552, 5845, 6453, 5774, 4050], rentAge: [101224, 202030, 143539, 103000, 42916, 52177, 86968, 51593, 22213], rentAgeMoe: [5313, 8018, 7262, 6144, 4059, 5017, 5791, 4328, 3005] },
  { fips: "30", abbr: "MT", hh: 481275, hhMoe: 4632, own: 334167, ownMoe: 5760, rent: 147108, rentMoe: 5711, ownAge: [4415, 30115, 54353, 51586, 26111, 37163, 73447, 44921, 12056], ownAgeMoe: [1460, 2795, 2722, 2424, 2608, 2383, 2737, 2500, 1606], rentAge: [23336, 37329, 26432, 15334, 6899, 8868, 15748, 9538, 3624], rentAgeMoe: [2753, 3380, 2859, 1913, 1610, 1459, 1878, 1949, 865] },
  { fips: "31", abbr: "NE", hh: 827249, hhMoe: 4929, own: 545211, ownMoe: 8330, rent: 282038, rentMoe: 8055, ownAge: [9580, 60824, 96980, 95363, 43091, 54409, 107689, 58351, 18924], ownAgeMoe: [2006, 3918, 4522, 3563, 3254, 2912, 2750, 2562, 1906], rentAge: [47269, 73898, 50983, 32868, 14079, 13675, 25577, 15352, 8337], rentAgeMoe: [3746, 5064, 3956, 3243, 1811, 1920, 2823, 1848, 1474] },
  { fips: "32", abbr: "NV", hh: 1245703, hhMoe: 8030, own: 761654, ownMoe: 12923, rent: 484049, rentMoe: 11584, ownAge: [5674, 71086, 118697, 134071, 73025, 79739, 159212, 95806, 24344], ownAgeMoe: [1920, 6053, 6656, 7031, 4287, 4358, 5572, 4040, 2572], rentAge: [33052, 118223, 108736, 81381, 30425, 33781, 48021, 23370, 7060], rentAgeMoe: [3892, 6865, 6402, 5901, 3448, 3543, 4033, 2997, 1543] },
  { fips: "33", abbr: "NH", hh: 574089, hhMoe: 5217, own: 412973, ownMoe: 6835, rent: 161116, rentMoe: 6908, ownAge: [1225, 33989, 58698, 68552, 38977, 52070, 96557, 51082, 11823], ownAgeMoe: [639, 2738, 3593, 3891, 3007, 3379, 2906, 2338, 1855], rentAge: [9779, 36211, 33609, 19767, 12670, 12341, 16810, 13514, 6415], rentAgeMoe: [1678, 3483, 3751, 2922, 2128, 2127, 2311, 1958, 1405] },
  { fips: "34", abbr: "NJ", hh: 3565008, hhMoe: 10954, own: 2275717, ownMoe: 18446, rent: 1289291, rentMoe: 17120, ownAge: [12732, 164222, 382503, 422872, 231587, 264576, 445863, 266129, 85233], ownAgeMoe: [2965, 6951, 9723, 10007, 7792, 8100, 7378, 7700, 4701], rentAge: [50657, 296470, 270772, 205689, 89956, 100620, 156593, 81477, 37057], rentAgeMoe: [5609, 8701, 9552, 9253, 6370, 5956, 5940, 5577, 3885] },
  { fips: "35", abbr: "NM", hh: 863010, hhMoe: 7332, own: 602506, ownMoe: 9186, rent: 260504, rentMoe: 8952, ownAge: [9013, 51702, 92694, 95528, 49972, 68415, 133510, 77916, 23756], ownAgeMoe: [2002, 4479, 5427, 5026, 4137, 4152, 3685, 3542, 2750], rentAge: [30928, 61155, 49311, 31217, 16259, 17638, 30482, 18301, 5213], rentAgeMoe: [4017, 5168, 4890, 4093, 2711, 2642, 3494, 2592, 1254] },
  { fips: "36", abbr: "NY", hh: 7867612, hhMoe: 17339, own: 4247594, ownMoe: 24877, rent: 3620018, rentMoe: 26625, ownAge: [32137, 320329, 656784, 729358, 419037, 499675, 884143, 523677, 182454], ownAgeMoe: [3716, 10025, 12684, 10774, 10385, 10344, 11140, 10555, 7372], rentAge: [195140, 883545, 686598, 529498, 257734, 272433, 432222, 253335, 109513], rentAgeMoe: [9094, 17538, 17117, 13474, 11032, 9323, 11103, 8604, 7491] },
  { fips: "37", abbr: "NC", hh: 4539531, hhMoe: 17005, own: 3040120, ownMoe: 25841, rent: 1499411, rentMoe: 21884, ownAge: [33399, 283027, 482492, 546871, 287688, 325236, 608944, 372471, 99992], ownAgeMoe: [4183, 8781, 10625, 10604, 9201, 8219, 9656, 8482, 4796], rentAge: [166192, 404928, 296079, 206535, 83353, 83816, 147703, 77076, 33729], rentAgeMoe: [9361, 13662, 11772, 9744, 6596, 6115, 7518, 4849, 3175] },
  { fips: "38", abbr: "ND", hh: 352013, hhMoe: 3073, own: 217405, ownMoe: 5422, rent: 134608, rentMoe: 5333, ownAge: [4485, 26328, 44132, 34515, 18299, 20213, 42162, 21448, 5823], ownAgeMoe: [1070, 2515, 2776, 2256, 1847, 1786, 2039, 2013, 1114], rentAge: [28007, 35039, 21310, 14774, 7589, 5950, 11228, 5973, 4738], rentAgeMoe: [2707, 3560, 3279, 2736, 2072, 1377, 1808, 1367, 1000] },
  { fips: "39", abbr: "OH", hh: 4957873, hhMoe: 12038, own: 3343094, ownMoe: 23883, rent: 1614779, rentMoe: 21975, ownAge: [39397, 334678, 520277, 553779, 310368, 365283, 690907, 410081, 118324], ownAgeMoe: [3957, 10614, 10112, 10578, 8336, 10422, 8977, 6174, 5173], rentAge: [150898, 416162, 297652, 218266, 92916, 112601, 180223, 100752, 45309], rentAgeMoe: [6655, 12887, 11419, 9188, 5177, 6487, 8006, 4792, 3705] },
  { fips: "40", abbr: "OK", hh: 1616177, hhMoe: 6690, own: 1057933, ownMoe: 9821, rent: 558244, rentMoe: 10113, ownAge: [12816, 104729, 179561, 179532, 94624, 109976, 216424, 123164, 37107], ownAgeMoe: [1781, 4261, 4812, 4025, 3370, 3661, 4143, 3299, 2729], rentAge: [75106, 144336, 103877, 76768, 32189, 32131, 54222, 26745, 12870], rentAgeMoe: [4006, 5114, 4579, 4350, 3233, 2495, 3285, 2331, 1817] },
  { fips: "41", abbr: "OR", hh: 1745361, hhMoe: 9072, own: 1101360, ownMoe: 14222, rent: 644001, rentMoe: 14181, ownAge: [4378, 83989, 184817, 188534, 99030, 104655, 238718, 158261, 38978], ownAgeMoe: [1256, 4980, 5841, 6233, 4916, 5399, 6250, 4254, 3716], rentAge: [59507, 178265, 128875, 87745, 39021, 35785, 61371, 35608, 17824], rentAgeMoe: [4507, 7577, 6311, 6461, 4095, 3943, 4220, 3470, 2457] },
  { fips: "42", abbr: "PA", hh: 5405581, hhMoe: 14199, own: 3738856, ownMoe: 22114, rent: 1666725, rentMoe: 20986, ownAge: [31157, 334458, 589379, 624426, 366341, 406652, 798038, 451775, 136630], ownAgeMoe: [3860, 10260, 11469, 11004, 10072, 8637, 8451, 8355, 5713], rentAge: [144629, 424032, 302908, 208676, 95361, 113829, 191949, 124299, 61042], rentAgeMoe: [6862, 12398, 11921, 9830, 7378, 6946, 8073, 6178, 4835] },
  { fips: "44", abbr: "RI", hh: 450467, hhMoe: 4304, own: 293926, ownMoe: 6539, rent: 156541, rentMoe: 6721, ownAge: [1099, 26724, 43727, 49818, 26890, 35433, 63066, 35333, 11836], ownAgeMoe: [645, 3655, 3773, 3307, 2683, 2999, 2819, 2410, 1914], rentAge: [9653, 37664, 32651, 18565, 9660, 12234, 19276, 12379, 4459], rentAgeMoe: [2170, 3416, 4008, 3279, 2075, 2413, 2517, 2269, 1248] },
  { fips: "45", abbr: "SC", hh: 2296350, hhMoe: 12026, own: 1649384, ownMoe: 13290, rent: 646966, rentMoe: 15958, ownAge: [16652, 161710, 246224, 266737, 156976, 180474, 347275, 219557, 53779], ownAgeMoe: [2991, 7755, 7708, 7689, 5982, 6490, 7183, 6781, 4001], rentAge: [67688, 164642, 126088, 90697, 37374, 44254, 68364, 34606, 13253], rentAgeMoe: [5904, 9095, 7792, 6267, 4357, 4261, 4912, 3625, 2402] },
  { fips: "46", abbr: "SD", hh: 387580, hhMoe: 3932, own: 256889, ownMoe: 5301, rent: 130691, rentMoe: 5292, ownAge: [4249, 30145, 44605, 40776, 19413, 30634, 52125, 27422, 7520], ownAgeMoe: [1187, 2520, 2612, 2264, 2104, 2531, 2122, 2069, 1183], rentAge: [21837, 31009, 21858, 16904, 7592, 6781, 12605, 6369, 5736], rentAgeMoe: [2716, 3250, 2951, 2650, 1877, 1601, 1915, 1333, 1146] },
  { fips: "47", abbr: "TN", hh: 2954096, hhMoe: 11880, own: 1998766, ownMoe: 18922, rent: 955330, rentMoe: 17492, ownAge: [22143, 193071, 310949, 356187, 198019, 217042, 391784, 242620, 66951], ownAgeMoe: [3533, 9681, 9255, 8320, 8177, 7939, 7455, 6579, 4089], rentAge: [109277, 271373, 182474, 127023, 53191, 62782, 89179, 44823, 15208], rentAgeMoe: [6929, 9695, 9462, 7458, 5507, 5726, 5684, 3961, 2321] },
  { fips: "48", abbr: "TX", hh: 11607274, hhMoe: 26154, own: 7273364, ownMoe: 38723, rent: 4333910, rentMoe: 35839, ownAge: [66733, 742786, 1352808, 1427869, 697909, 760147, 1317445, 713016, 194651], ownAgeMoe: [7095, 16776, 17934, 21313, 16409, 15182, 15327, 10814, 7968], rentAge: [449379, 1287851, 928346, 627074, 239397, 213280, 341550, 175383, 71650], rentAgeMoe: [14474, 24425, 23331, 18684, 9344, 12120, 10505, 9200, 5218] },
  { fips: "49", abbr: "UT", hh: 1208124, hhMoe: 6720, own: 829454, ownMoe: 9786, rent: 378670, rentMoe: 10759, ownAge: [12088, 108376, 165540, 168761, 68717, 69362, 137948, 74999, 23663], ownAgeMoe: [2262, 4894, 5352, 4548, 4053, 3514, 3090, 3273, 2989], rentAge: [67312, 126815, 72070, 44406, 14508, 14628, 21461, 11781, 5689], rentAgeMoe: [4232, 6642, 5259, 3975, 2413, 2874, 2287, 1836, 1412] },
  { fips: "50", abbr: "VT", hh: 285750, hhMoe: 2748, own: 207670, ownMoe: 4101, rent: 78080, rentMoe: 3871, ownAge: [1358, 18071, 33296, 33553, 19838, 23095, 44215, 26819, 7425], ownAgeMoe: [659, 1992, 2787, 2278, 1688, 2216, 1922, 1807, 1044], rentAge: [9112, 17925, 13406, 8557, 5669, 4836, 9199, 5642, 3734], rentAgeMoe: [1964, 2241, 1938, 1545, 1142, 1501, 1613, 1275, 1217] },
  { fips: "51", abbr: "VA", hh: 3480219, hhMoe: 10199, own: 2362907, ownMoe: 18701, rent: 1117312, rentMoe: 17876, ownAge: [21226, 204231, 394105, 422588, 228872, 267077, 466853, 278992, 78963], ownAgeMoe: [3144, 8844, 9937, 9677, 7429, 8055, 7378, 6623, 5033], rentAge: [99778, 317481, 237677, 157444, 63481, 60978, 93732, 58034, 28707], rentAgeMoe: [6070, 9979, 11515, 9066, 4857, 4903, 5322, 3535, 2846] },
  { fips: "53", abbr: "WA", hh: 3180129, hhMoe: 10710, own: 1997703, ownMoe: 16415, rent: 1182426, rentMoe: 16485, ownAge: [11937, 187293, 368451, 353750, 184157, 200966, 400878, 232369, 57902], ownAgeMoe: [2122, 7968, 8736, 8028, 6925, 7479, 7831, 6200, 4240], rentAge: [114621, 360496, 237419, 158059, 58439, 57502, 100819, 62647, 32424], rentAgeMoe: [6849, 9049, 8773, 6696, 4847, 4622, 5801, 3765, 3369] },
  { fips: "54", abbr: "WV", hh: 747801, hhMoe: 6569, own: 558933, ownMoe: 8009, rent: 188868, rentMoe: 7991, ownAge: [6059, 55982, 74979, 94644, 51559, 59249, 115606, 77073, 23782], ownAgeMoe: [1546, 3502, 4065, 3476, 3313, 3565, 3398, 2921, 2634], rentAge: [26725, 38773, 33104, 24977, 10163, 13364, 25670, 12347, 3745], rentAgeMoe: [2715, 3787, 3702, 3189, 1506, 2053, 3099, 2294, 1145] },
  { fips: "55", abbr: "WI", hh: 2567583, hhMoe: 9080, own: 1747732, ownMoe: 13592, rent: 819851, rentMoe: 12412, ownAge: [20293, 172661, 282749, 294269, 159206, 198695, 361103, 200171, 58585], ownAgeMoe: [2446, 5636, 6331, 5340, 4613, 5043, 5360, 4634, 2943], rentAge: [105297, 207121, 142008, 95426, 42972, 50906, 88613, 57272, 30236], rentAgeMoe: [5232, 7173, 7495, 5610, 3862, 4693, 4792, 4200, 3019] },
  { fips: "56", abbr: "WY", hh: 256608, hhMoe: 3485, own: 179037, ownMoe: 4689, rent: 77571, rentMoe: 4671, ownAge: [3257, 18351, 27852, 31546, 12015, 21170, 38351, 20605, 5890], ownAgeMoe: [1395, 2211, 2975, 2711, 1784, 2263, 2092, 2069, 1185], rentAge: [14854, 18265, 14359, 9870, 3585, 4497, 6984, 3473, 1684], rentAgeMoe: [2351, 2544, 2650, 1944, 1185, 1315, 1519, 1442, 776] },
];

export interface AgeStat {
  key: (typeof AGE_GROUPS)[number]["key"];
  label: string;
  owners: number;
  ownersMoe: number;
  renters: number;
  rentersMoe: number;
  /** households headed by someone in this age group */
  households: number;
  householdsMoe: number;
  /** owners as a share of the households in this age group */
  rate: Share;
  /** households in this age group as a share of all households */
  hhShare: Share;
}

export interface TenureResult extends TenureRow {
  name: string;
  /** 1 = the highest homeownership rate */
  rank: number;
  /** B25077 median home value, dollars */
  value: number;
  valueMoe: number;
  /** B19013 median household income, dollars a year */
  income: number;
  incomeMoe: number;
  /** owner-occupied units as a share of all occupied units */
  rate: Share;
  /** renter-occupied units as a share of all occupied units */
  renterShare: Share;
  /** the five age groups, youngest first */
  ages: AgeStat[];
  /** rate of the 65-and-over group minus rate of the under-35 group, in percentage points (margin in points) */
  gap: Share;
  /** owner households headed by someone 65 or over, as a share of all owner households */
  owners65Share: Share;
  /** down payment on the median home at the low what-if share, dollars */
  downLow: Ratio;
  /** down payment on the median home at the high what-if share, dollars */
  downHigh: Ratio;
  /** the high down payment in years of median household income */
  downHighYears: Ratio;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

function ageStats(row: TenureRow): AgeStat[] {
  return AGE_GROUPS.map((g) => {
    const owners = sum(g.cells.map((i) => row.ownAge[i]));
    const ownersMoe = rss(g.cells.map((i) => row.ownAgeMoe[i]));
    const renters = sum(g.cells.map((i) => row.rentAge[i]));
    const rentersMoe = rss(g.cells.map((i) => row.rentAgeMoe[i]));
    const households = owners + renters;
    const householdsMoe = rss([ownersMoe, rentersMoe]);
    return {
      key: g.key,
      label: g.label,
      owners,
      ownersMoe,
      renters,
      rentersMoe,
      households,
      householdsMoe,
      rate: share(owners, ownersMoe, households, householdsMoe),
      hhShare: share(households, householdsMoe, row.hh, row.hhMoe),
    };
  });
}

function compute(
  row: TenureRow,
  name: string,
  inputs: { value: number; valueMoe: number; income: number; incomeMoe: number },
): Omit<TenureResult, "rank"> {
  const ages = ageStats(row);
  const young = ages[0];
  const old = ages[ages.length - 1];
  const low = REPORT.downPaymentLowPct / 100;
  const high = REPORT.downPaymentHighPct / 100;
  return {
    ...row,
    name,
    ...inputs,
    rate: share(row.own, row.ownMoe, row.hh, row.hhMoe),
    renterShare: share(row.rent, row.rentMoe, row.hh, row.hhMoe),
    ages,
    gap: { pct: old.rate.pct - young.rate.pct, moe: rss([old.rate.moe, young.rate.moe]) },
    owners65Share: share(old.owners, old.ownersMoe, row.own, row.ownMoe),
    downLow: { value: inputs.value * low, moe: inputs.valueMoe * low },
    downHigh: { value: inputs.value * high, moe: inputs.valueMoe * high },
    downHighYears: ratio(inputs.value * high, inputs.valueMoe * high, inputs.income, inputs.incomeMoe),
  };
}

/** All 50 states and DC, ranked from the highest to the lowest homeownership rate. */
export const STATE_RESULTS: TenureResult[] = TENURE_ROWS.map((row) => {
  const base = STATE_ROWS.find((s) => s.fips === row.fips);
  if (!base) throw new Error(`Missing housing input for FIPS ${row.fips}`);
  if (base.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  return compute(row, base.name, base);
})
  .sort((a, b) => b.rate.pct - a.rate.pct)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<TenureResult, "rank"> = compute(US_TENURE_ROW, "United States", US_ROW);

export function getStateResult(abbr: string): TenureResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

// ---- Ties to the source tables and to the companion reports ---------------------------------------------------------

(function checkTies() {
  const rows = [...TENURE_ROWS, US_TENURE_ROW];
  if (rows.length !== 52) throw new Error(`homeownership-rate-by-state: expected 50 states, DC, and the U.S., found ${rows.length} rows`);
  for (const r of rows) {
    if (r.hh !== r.own + r.rent) throw new Error(`${r.abbr}: owners plus renters do not equal households`);
    if (sum(r.ownAge) !== r.own) throw new Error(`${r.abbr}: the owner age cells do not add up to B25003_002`);
    if (sum(r.rentAge) !== r.rent) throw new Error(`${r.abbr}: the renter age cells do not add up to B25003_003`);
    if (r.ownAge.length !== 9 || r.rentAge.length !== 9 || r.ownAgeMoe.length !== 9 || r.rentAgeMoe.length !== 9) {
      throw new Error(`${r.abbr}: expected nine age cells`);
    }
    const burden = r.abbr === "US" ? BURDEN_US : BURDEN_RESULTS.find((b) => b.abbr === r.abbr);
    if (!burden) throw new Error(`${r.abbr}: no row in the housing cost burden report`);
    if (burden.ownerTotal !== r.own || burden.renterTotal !== r.rent) {
      throw new Error(`${r.abbr}: owner and renter counts differ from the housing cost burden report`);
    }
  }
  for (const field of ["hh", "own", "rent"] as const) {
    if (sum(TENURE_ROWS.map((r) => r[field])) !== US_TENURE_ROW[field]) {
      throw new Error(`homeownership-rate-by-state: the state rows do not add up to the U.S. row for ${field}`);
    }
  }
  for (let i = 0; i < 9; i++) {
    if (
      sum(TENURE_ROWS.map((r) => r.ownAge[i])) !== US_TENURE_ROW.ownAge[i] ||
      sum(TENURE_ROWS.map((r) => r.rentAge[i])) !== US_TENURE_ROW.rentAge[i]
    ) {
      throw new Error(`homeownership-rate-by-state: the state rows do not add up to the U.S. row for age cell ${i}`);
    }
  }
})();

if (REPORT.downPaymentLowPct !== 3.5 || REPORT.downPaymentHighPct !== 20) {
  throw new Error(
    "The CSV column names of homeownership-rate-by-state say 3.5 percent and 20 percent down. Rename the down payment " +
      "columns (and the data dictionary) when REPORT.downPaymentLowPct or REPORT.downPaymentHighPct changes.",
  );
}

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_highest_homeownership_rate",
  "state",
  "abbr",
  "fips",
  "households",
  "owner_occupied_households",
  "renter_occupied_households",
  "homeownership_rate_pct",
  "homeownership_rate_moe90_pts",
  "homeownership_rate_householders_under_35_pct",
  "homeownership_rate_householders_under_35_moe90_pts",
  "homeownership_rate_householders_35_to_44_pct",
  "homeownership_rate_householders_35_to_44_moe90_pts",
  "homeownership_rate_householders_45_to_54_pct",
  "homeownership_rate_householders_45_to_54_moe90_pts",
  "homeownership_rate_householders_55_to_64_pct",
  "homeownership_rate_householders_55_to_64_moe90_pts",
  "homeownership_rate_householders_65_plus_pct",
  "homeownership_rate_householders_65_plus_moe90_pts",
  "households_headed_under_35",
  "households_headed_35_to_44",
  "households_headed_45_to_54",
  "households_headed_55_to_64",
  "households_headed_65_plus",
  "homeownership_rate_gap_65_plus_minus_under_35_pts",
  "homeownership_rate_gap_65_plus_minus_under_35_moe90_pts",
  "owner_households_headed_65_plus_pct_of_owners",
  "owner_households_headed_65_plus_pct_of_owners_moe90_pts",
  "median_home_value_usd",
  "median_home_value_moe90_usd",
  "median_household_income_usd",
  "median_household_income_moe90_usd",
  "down_payment_at_3_5_percent_of_median_home_usd",
  "down_payment_at_3_5_percent_of_median_home_moe90_usd",
  "down_payment_at_20_percent_of_median_home_usd",
  "down_payment_at_20_percent_of_median_home_moe90_usd",
  "down_payment_at_20_percent_in_years_of_median_household_income",
  "down_payment_at_20_percent_in_years_of_median_household_income_moe90_years",
] as const;

function csvLine(r: TenureResult | (Omit<TenureResult, "rank"> & { rank?: number })): string {
  const cells: (string | number)[] = [
    r.rank ?? "",
    r.name,
    r.abbr,
    r.fips,
    r.hh,
    r.own,
    r.rent,
    round(r.rate.pct, 2),
    round(r.rate.moe, 2),
  ];
  for (const a of r.ages) cells.push(round(a.rate.pct, 2), round(a.rate.moe, 2));
  for (const a of r.ages) cells.push(a.households);
  cells.push(
    round(r.gap.pct, 2),
    round(r.gap.moe, 2),
    round(r.owners65Share.pct, 2),
    round(r.owners65Share.moe, 2),
    r.value,
    r.valueMoe,
    r.income,
    r.incomeMoe,
    round(r.downLow.value),
    round(r.downLow.moe),
    round(r.downHigh.value),
    round(r.downHigh.moe),
    round(r.downHighYears.value, 3),
    round(r.downHighYears.moe, 3),
  );
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
