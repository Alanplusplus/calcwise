/**
 * Data and calculations for the "Rent by Bedroom Count by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year) were read on 2026-12-05 from the Census Bureau's table-based ACS Summary
 * File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData, files
 * acsdt1y2025-b25031 and acsdt1y2025-b25042). The Census API requires a key and was not used. Row labels
 * were checked against the Census variable list (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, the median gross rent of all renter-occupied units that pay cash rent
 * (B25031_001) and by number of bedrooms (B25031_002 to _007: no bedroom, 1, 2, 3, 4, and 5 or more), and
 * the count of renter-occupied units by number of bedrooms (B25042_010 to _015) with their total (B25042_009),
 * each with its published margin of error. Gross rent is contract rent plus the tenant-paid cost of
 * electricity, gas, water, sewer, and fuel. The "no bedroom" row is the Census Bureau's name for a studio or
 * efficiency. Derived figures follow the same rules as the companion reports: the income needed for a rent
 * is twelve months of rent divided by the 30% line of the housing cost burden report, the hourly wage is that
 * income divided by the 2,080 paid hours of a full-time year (the hourly-to-salary calculator default),
 * differences take the square root of the sum of the squared margins, and a share or a ratio follows the ACS
 * General Handbook, chapter 8.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). The median gross rent of all units (B25031_001) and its margin equal the median gross rent of the
 * rent-vs-buy report (table B25064) in all 52 rows, and the U.S. value of $1,557 +/- $4 matches Census table
 * K202511 as cited there (the guard below fails the build if they ever differ). In all 52 rows the six
 * bedroom counts of B25042 add up to the renter total, and that total equals the renter-occupied count of
 * table B25003 stored in the homeownership report. The 51 state and DC rows add up exactly to the U.S. row for
 * every count. No cell is missing. One cell is a Census placeholder: the DC median for 4 bedrooms is published
 * as 3501 with the margin code -333333333, the file's way of printing "$3,500+" with no margin because the
 * median falls in the open-ended top interval. It is stored as published (margin null) and read as "$3,500 or
 * more", the same way the six-figure report reads its top-coded 250001.
 *
 * Median home value and income are not used here. The median renter household income (B25119) comes from the
 * rent-vs-buy report's STATE_INPUTS, so all the reports use the same renter-income figures. The guard below
 * fails the build if that report moves to a different ACS year before this one does.
 *
 * What the ACS counts: units that pay cash rent, grouped by how many bedrooms the unit has. It does not say
 * which building a unit is in, how old it is, or whether the lease is new, and a median of one size in one place
 * can rest on few units: the margins of error for 4 and 5-or-more bedrooms are wide in most small states, so the
 * page leads with studios through 3 bedrooms. The unit mix counts every renter-occupied unit, including the few
 * that pay no cash rent.
 */

import { REPORT as RENT_REPORT, STATE_INPUTS, US_INPUTS, pct1, usd0 } from "./rent-vs-buy-by-state";
import { REPORT as BURDEN_REPORT, REPORT_SOURCES as BURDEN_SOURCES } from "./housing-cost-burden-by-state";
import { STATE_RESULTS as TENURE_RESULTS, US_RESULT as TENURE_US } from "./homeownership-rate-by-state";
import { ratio, rss, share, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";
import { STANDARD_PAID_HOURS_PER_YEAR } from "../wage-data";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "rent-by-bedroom-by-state",
  path: "/reports/rent-by-bedroom-by-state",
  csvPath: "/reports/rent-by-bedroom-by-state/data.csv",
  datePublished: "2026-12-05",
  dateModified: "2026-12-05",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
  /** Share of income that rent is held to: the 30% line of the housing cost burden report (HUD) */
  rentSharePct: BURDEN_REPORT.burdenPct,
  /** Paid hours in a full-time year, the default of the hourly-to-salary calculator */
  hoursPerYear: STANDARD_PAID_HOURS_PER_YEAR,
  /** Highest published median rent that is read as "this much or more" (the Census Bureau prints it as $3,500+) */
  topCodedRent: 3500,
} as const;

if (RENT_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `rent-by-bedroom-by-state uses ACS ${REPORT.acsYear} but rent-vs-buy-by-state now uses ACS ` +
      `${RENT_REPORT.acsYear}. Refresh the rows in src/lib/reports/rent-by-bedroom-by-state.ts ` +
      `(tables B25031, B25042) in the same change.`,
  );
}

if (REPORT.rentSharePct !== 30 || REPORT.hoursPerYear !== 2080) {
  throw new Error(
    "The CSV column names of rent-by-bedroom-by-state say 30 percent. Rename the income-needed columns (and the data " +
      "dictionary) when the 30% line changes, and review the hourly wage text when the paid hours change.",
  );
}

export const REPORT_SOURCES = {
  acsRentByBedroom: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25031 (median gross rent by bedrooms)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25031",
  },
  acsBedroomsByTenure: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25042 (tenure by bedrooms), used for the mix of rental homes",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25042",
  },
  acsRent: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25064 (median gross rent), used as the tie-out for the all-sizes median",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25064",
  },
  acsRenterIncome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25119 (median household income by tenure), used for the renter income comparison",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25119",
  },
  acsFile: {
    label: "Census Bureau, 2025 ACS 1-year Summary File, table-based format (released Oct. 29, 2026)",
    href: "https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/",
  },
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (gross rent, bedrooms)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  /** The same HUD definition the housing cost burden report cites for the 30% line */
  hudBurden: BURDEN_SOURCES.hud,
} as const;

/** The six sizes Census publishes, in file order. Index 0 is a studio (the "no bedroom" row). */
export const BEDROOMS = [
  { key: "studio", label: "Studio", long: "Studio (no bedroom)", csv: "studio" },
  { key: "br1", label: "1 bedroom", long: "1 bedroom", csv: "1_bedroom" },
  { key: "br2", label: "2 bedrooms", long: "2 bedrooms", csv: "2_bedroom" },
  { key: "br3", label: "3 bedrooms", long: "3 bedrooms", csv: "3_bedroom" },
  { key: "br4", label: "4 bedrooms", long: "4 bedrooms", csv: "4_bedroom" },
  { key: "br5", label: "5+ bedrooms", long: "5 or more bedrooms", csv: "5_plus_bedroom" },
] as const;

export const STUDIO = 0;
export const ONE = 1;
export const TWO = 2;
export const THREE = 3;
export const FOUR = 4;
export const FIVE_PLUS = 5;

export interface BedroomRow {
  fips: string;
  abbr: string;
  /** B25031_001: median gross rent of all renter-occupied units paying cash rent, dollars a month */
  rentAll: number;
  rentAllMoe: number;
  /** B25031_002 to _007: median gross rent by bedrooms (studio, 1, 2, 3, 4, 5 or more), dollars a month */
  rent: number[];
  /** margins of error of rent; null when the median falls in the open-ended top interval ("$3,500+") */
  rentMoe: (number | null)[];
  /** B25042_009: renter-occupied units */
  renters: number;
  rentersMoe: number;
  /** B25042_010 to _015: renter-occupied units by bedrooms (studio, 1, 2, 3, 4, 5 or more) */
  units: number[];
  unitsMoe: number[];
}

export const US_BEDROOM_ROW: BedroomRow =
{ fips: "00", abbr: "US", rentAll: 1557, rentAllMoe: 4, rent: [1365, 1362, 1563, 1760, 2153, 2267], rentMoe: [11, 6, 5, 7, 18, 54], renters: 46551688, rentersMoe: 193219, units: [3385675, 11966129, 17557994, 10346847, 2711652, 583391], unitsMoe: [42214, 80609, 110638, 79203, 38307, 16264] };

const BEDROOM_ROWS: BedroomRow[] = [
  { fips: "01", abbr: "AL", rentAll: 1121, rentAllMoe: 15, rent: [963, 897, 1103, 1236, 1436, 1623], rentMoe: [109, 43, 23, 32, 109, 659], renters: 601847, rentersMoe: 13745, units: [22776, 106693, 224159, 197680, 43254, 7285], unitsMoe: [3288, 7014, 10793, 8119, 4363, 1825] },
  { fips: "02", abbr: "AK", rentAll: 1500, rentAllMoe: 44, rent: [1136, 1141, 1506, 1854, 2107, 1712], rentMoe: [203, 87, 73, 67, 269, 2175], renters: 93426, rentersMoe: 4378, units: [6051, 19854, 36272, 24071, 5580, 1598], unitsMoe: [1671, 2619, 3961, 2820, 1236, 936] },
  { fips: "04", abbr: "AZ", rentAll: 1698, rentAllMoe: 17, rent: [1294, 1441, 1699, 2031, 2401, 2791], rentMoe: [67, 33, 22, 35, 91, 130], renters: 1012686, rentersMoe: 18271, units: [80297, 238454, 349731, 252395, 81737, 10072], unitsMoe: [7459, 10575, 12149, 10115, 5740, 1961] },
  { fips: "05", abbr: "AR", rentAll: 1055, rentAllMoe: 20, rent: [839, 871, 1014, 1231, 1302, 1575], rentMoe: [84, 35, 29, 42, 115, 442], renters: 419056, rentersMoe: 9859, units: [14637, 76077, 157547, 143916, 22554, 4325], unitsMoe: [2458, 6575, 7260, 9262, 3371, 1567] },
  { fips: "06", abbr: "CA", rentAll: 2160, rentAllMoe: 9, rent: [1709, 1888, 2239, 2527, 2853, 3018], rentMoe: [31, 16, 14, 30, 54, 188], renters: 6159367, rentersMoe: 44094, units: [663354, 1566180, 2261128, 1190896, 400375, 77434], unitsMoe: [16564, 25060, 29585, 24466, 15560, 6516] },
  { fips: "08", abbr: "CO", rentAll: 1839, rentAllMoe: 16, rent: [1515, 1630, 1900, 2245, 2458, 2945], rentMoe: [56, 23, 32, 55, 117, 245], renters: 861251, rentersMoe: 15840, units: [68527, 241610, 322363, 149432, 62543, 16776], unitsMoe: [6063, 9855, 11116, 7670, 5408, 2623] },
  { fips: "09", abbr: "CT", rentAll: 1679, rentAllMoe: 26, rent: [1263, 1404, 1772, 1966, 2043, 2262], rentMoe: [122, 35, 36, 72, 277, 635], renters: 486030, rentersMoe: 10563, units: [34991, 150709, 186188, 90757, 18653, 4732], unitsMoe: [3503, 8320, 8864, 6450, 2874, 1290] },
  { fips: "10", abbr: "DE", rentAll: 1614, rentAllMoe: 53, rent: [1154, 1395, 1632, 1830, 2445, 1731], rentMoe: [199, 76, 57, 166, 255, 865], renters: 106854, rentersMoe: 7659, units: [4744, 26833, 42695, 23489, 8262, 831], unitsMoe: [1525, 3701, 5530, 3561, 2400, 402] },
  { fips: "11", abbr: "DC", rentAll: 2075, rentAllMoe: 51, rent: [1748, 2088, 2541, 2118, 3501, 2756], rentMoe: [70, 55, 187, 587, null, 2646], renters: 206244, rentersMoe: 6179, units: [38093, 88405, 54153, 18080, 6053, 1460], unitsMoe: [4640, 7062, 5004, 3306, 1680, 1053] },
  { fips: "12", abbr: "FL", rentAll: 1866, rentAllMoe: 11, rent: [1607, 1624, 1873, 2143, 2445, 2885], rentMoe: [36, 21, 16, 24, 61, 286], renters: 2981485, rentersMoe: 30575, units: [190616, 675907, 1204131, 697971, 190068, 22792], unitsMoe: [12259, 20139, 27918, 21118, 12417, 3760] },
  { fips: "13", abbr: "GA", rentAll: 1575, rentAllMoe: 15, rent: [1465, 1432, 1524, 1674, 2172, 2215], rentMoe: [84, 32, 25, 38, 91, 129], renters: 1444265, rentersMoe: 24015, units: [51044, 290809, 551846, 410475, 117106, 22985], unitsMoe: [6120, 13492, 16649, 13737, 7711, 3638] },
  { fips: "15", abbr: "HI", rentAll: 2009, rentAllMoe: 69, rent: [1368, 1641, 2010, 2862, 3321, 3168], rentMoe: [111, 75, 71, 158, 255, 913], renters: 186614, rentersMoe: 5906, units: [20141, 37529, 66470, 45194, 12890, 4390], unitsMoe: [2810, 3376, 4255, 3545, 2469, 1040] },
  { fips: "16", abbr: "ID", rentAll: 1462, rentAllMoe: 31, rent: [1080, 1095, 1438, 1700, 1908, 2195], rentMoe: [196, 77, 45, 66, 139, 259], renters: 220973, rentersMoe: 6953, units: [8521, 40980, 85302, 63654, 16670, 5846], unitsMoe: [1778, 4068, 5270, 4603, 2178, 1400] },
  { fips: "17", abbr: "IL", rentAll: 1419, rentAllMoe: 17, rent: [1275, 1253, 1416, 1644, 1801, 1777], rentMoe: [57, 29, 28, 41, 84, 203], renters: 1655530, rentersMoe: 22540, units: [139748, 451984, 649752, 319929, 75548, 18569], unitsMoe: [7843, 15138, 16304, 13265, 6133, 2751] },
  { fips: "18", abbr: "IN", rentAll: 1187, rentAllMoe: 12, rent: [1053, 1003, 1218, 1395, 1597, 1352], rentMoe: [56, 23, 18, 39, 96, 361], renters: 818290, rentersMoe: 14171, units: [39021, 218711, 324207, 184904, 42766, 8681], unitsMoe: [4987, 8295, 9978, 9160, 4582, 1825] },
  { fips: "19", abbr: "IA", rentAll: 1026, rentAllMoe: 18, rent: [837, 837, 1049, 1227, 1363, 1105], rentMoe: [60, 25, 24, 38, 116, 87], renters: 387776, rentersMoe: 9082, units: [21012, 101597, 157060, 75740, 25418, 6949], unitsMoe: [3108, 5650, 7207, 6006, 3197, 1455] },
  { fips: "20", abbr: "KS", rentAll: 1134, rentAllMoe: 15, rent: [944, 978, 1116, 1343, 1685, 1695], rentMoe: [97, 30, 20, 40, 115, 269], renters: 391639, rentersMoe: 9435, units: [21120, 99187, 156917, 81766, 23746, 8903], unitsMoe: [4015, 5455, 6864, 5546, 2539, 1913] },
  { fips: "21", abbr: "KY", rentAll: 1072, rentAllMoe: 16, rent: [952, 880, 1089, 1225, 1474, 1561], rentMoe: [63, 26, 23, 44, 159, 382], renters: 598691, rentersMoe: 13222, units: [25170, 129192, 249858, 156806, 30945, 6720], unitsMoe: [3366, 6357, 9741, 8890, 3522, 1782] },
  { fips: "22", abbr: "LA", rentAll: 1105, rentAllMoe: 15, rent: [895, 951, 1105, 1228, 1371, 1659], rentMoe: [61, 41, 18, 36, 79, 739], renters: 594118, rentersMoe: 14063, units: [36107, 124256, 211117, 185078, 33995, 3565], unitsMoe: [5630, 7893, 10800, 11613, 3905, 1298] },
  { fips: "23", abbr: "ME", rentAll: 1329, rentAllMoe: 43, rent: [1115, 1060, 1433, 1622, 1793, 1498], rentMoe: [145, 56, 68, 84, 297, 336], renters: 161595, rentersMoe: 6686, units: [8970, 50716, 62268, 32236, 5541, 1864], unitsMoe: [2343, 4218, 4326, 3748, 1192, 741] },
  { fips: "24", abbr: "MD", rentAll: 1822, rentAllMoe: 22, rent: [1587, 1561, 1834, 2152, 2632, 2640], rentMoe: [110, 44, 26, 55, 90, 233], renters: 793554, rentersMoe: 13555, units: [54790, 225268, 294414, 156325, 46379, 16378], unitsMoe: [5966, 9398, 11639, 9285, 4698, 2853] },
  { fips: "25", abbr: "MA", rentAll: 1962, rentAllMoe: 25, rent: [1618, 1612, 2121, 2196, 2446, 2356], rentMoe: [123, 45, 44, 56, 156, 608], renters: 1053310, rentersMoe: 16029, units: [83536, 329473, 387281, 191720, 48176, 13124], unitsMoe: [6768, 12445, 12851, 9406, 5232, 2235] },
  { fips: "26", abbr: "MI", rentAll: 1220, rentAllMoe: 11, rent: [1060, 994, 1280, 1435, 1558, 1618], rentMoe: [53, 21, 17, 34, 86, 225], renters: 1075747, rentersMoe: 16514, units: [52258, 291943, 427178, 239768, 50735, 13865], unitsMoe: [5728, 10597, 12163, 9765, 4936, 2593] },
  { fips: "27", abbr: "MN", rentAll: 1357, rentAllMoe: 17, rent: [1114, 1203, 1443, 1642, 1885, 1974], rentMoe: [53, 26, 24, 55, 125, 335], renters: 667944, rentersMoe: 11040, units: [55700, 234596, 248162, 84552, 34551, 10383], unitsMoe: [4979, 8918, 8372, 5029, 3588, 1841] },
  { fips: "28", abbr: "MS", rentAll: 1033, rentAllMoe: 26, rent: [687, 787, 1016, 1154, 1254, 1391], rentMoe: [79, 63, 47, 36, 92, 707], renters: 339628, rentersMoe: 11085, units: [8379, 55775, 115125, 133259, 23673, 3417], unitsMoe: [1789, 5998, 7632, 7421, 3435, 1712] },
  { fips: "29", abbr: "MO", rentAll: 1142, rentAllMoe: 15, rent: [921, 937, 1121, 1398, 1558, 1303], rentMoe: [67, 27, 18, 34, 85, 265], renters: 805660, rentersMoe: 14590, units: [36558, 185328, 333492, 201183, 39217, 9882], unitsMoe: [4516, 9563, 11806, 9300, 4113, 2002] },
  { fips: "30", abbr: "MT", rentAll: 1208, rentAllMoe: 43, rent: [894, 892, 1281, 1442, 1579, 2030], rentMoe: [127, 50, 68, 98, 325, 695], renters: 147108, rentersMoe: 5711, units: [9438, 29176, 56567, 37717, 10461, 3749], unitsMoe: [2062, 3146, 4357, 3469, 1870, 1071] },
  { fips: "31", abbr: "NE", rentAll: 1194, rentAllMoe: 20, rent: [994, 1061, 1194, 1456, 1520, 1615], rentMoe: [65, 38, 30, 71, 144, 138], renters: 282038, rentersMoe: 8055, units: [18335, 78977, 104569, 55346, 19321, 5490], unitsMoe: [3134, 5328, 6376, 4820, 2702, 1326] },
  { fips: "32", abbr: "NV", rentAll: 1692, rentAllMoe: 21, rent: [1198, 1397, 1644, 2086, 2351, 3016], rentMoe: [85, 30, 27, 38, 80, 267], renters: 484049, rentersMoe: 11584, units: [36705, 99314, 176772, 119973, 43092, 8193], unitsMoe: [4774, 6869, 7660, 8314, 4456, 1812] },
  { fips: "33", abbr: "NH", rentAll: 1742, rentAllMoe: 39, rent: [1392, 1344, 1867, 2037, 2351, 1690], rentMoe: [128, 81, 52, 114, 527, 416], renters: 161116, rentersMoe: 6908, units: [8768, 43225, 75374, 27619, 4131, 1999], unitsMoe: [2415, 3394, 5268, 3566, 1193, 829] },
  { fips: "34", abbr: "NJ", rentAll: 1885, rentAllMoe: 19, rent: [1529, 1644, 1990, 2202, 2472, 2675], rentMoe: [79, 28, 29, 42, 133, 167], renters: 1289291, rentersMoe: 17120, units: [98053, 417091, 479185, 233543, 47530, 13889], unitsMoe: [6320, 12230, 14604, 10456, 4484, 2625] },
  { fips: "35", abbr: "NM", rentAll: 1145, rentAllMoe: 30, rent: [844, 990, 1133, 1319, 1833, 2129], rentMoe: [75, 51, 37, 85, 120, 309], renters: 260504, rentersMoe: 8952, units: [16001, 56297, 100706, 68690, 17658, 1152], unitsMoe: [2596, 5676, 7171, 5231, 2505, 570] },
  { fips: "36", abbr: "NY", rentAll: 1704, rentAllMoe: 14, rent: [1572, 1595, 1729, 1882, 2122, 2076], rentMoe: [47, 26, 22, 41, 94, 200], renters: 3620018, rentersMoe: 26625, units: [388346, 1171205, 1267544, 625766, 129719, 37438], unitsMoe: [14741, 21083, 22917, 16515, 8352, 4242] },
  { fips: "37", abbr: "NC", rentAll: 1412, rentAllMoe: 15, rent: [1280, 1321, 1346, 1581, 2107, 2737], rentMoe: [50, 26, 21, 44, 69, 230], renters: 1499411, rentersMoe: 21884, units: [77468, 281844, 604032, 427248, 91573, 17246], unitsMoe: [6034, 12840, 17007, 14368, 5817, 3219] },
  { fips: "38", abbr: "ND", rentAll: 1071, rentAllMoe: 32, rent: [1088, 905, 1076, 1327, 1620, 871], rentMoe: [84, 49, 44, 99, 368, 731], renters: 134608, rentersMoe: 5333, units: [5828, 27330, 70407, 23507, 5859, 1677], unitsMoe: [1794, 3397, 5278, 2703, 1389, 840] },
  { fips: "39", abbr: "OH", rentAll: 1155, rentAllMoe: 9, rent: [940, 931, 1190, 1314, 1467, 1428], rentMoe: [49, 20, 12, 24, 63, 86], renters: 1614779, rentersMoe: 21975, units: [86135, 389302, 684154, 345622, 88546, 21020], unitsMoe: [6436, 12268, 15936, 11454, 7234, 3377] },
  { fips: "40", abbr: "OK", rentAll: 1107, rentAllMoe: 11, rent: [932, 923, 1085, 1287, 1683, 1579], rentMoe: [38, 20, 18, 25, 104, 243], renters: 558244, rentersMoe: 10113, units: [29157, 118625, 197518, 173647, 35297, 4000], unitsMoe: [3397, 5529, 8115, 7566, 3420, 992] },
  { fips: "41", abbr: "OR", rentAll: 1629, rentAllMoe: 18, rent: [1303, 1419, 1650, 2018, 2283, 1845], rentMoe: [54, 32, 23, 59, 196, 327], renters: 644001, rentersMoe: 14181, units: [60588, 153155, 256585, 136200, 30139, 7334], unitsMoe: [5908, 6887, 10458, 6865, 3837, 1694] },
  { fips: "42", abbr: "PA", rentAll: 1329, rentAllMoe: 13, rent: [1133, 1138, 1353, 1548, 1695, 1480], rentMoe: [49, 24, 22, 25, 66, 122], renters: 1666725, rentersMoe: 20986, units: [111919, 481046, 595345, 371824, 83014, 23577], unitsMoe: [8297, 16060, 18102, 16087, 6949, 3369] },
  { fips: "44", abbr: "RI", rentAll: 1531, rentAllMoe: 63, rent: [1073, 1111, 1701, 1789, 2362, 2685], rentMoe: [161, 82, 68, 111, 335, 1034], renters: 156541, rentersMoe: 6721, units: [11280, 51440, 56466, 30889, 4740, 1726], unitsMoe: [2667, 4793, 5617, 4384, 1530, 816] },
  { fips: "45", abbr: "SC", rentAll: 1395, rentAllMoe: 25, rent: [1392, 1308, 1338, 1480, 1863, 2268], rentMoe: [90, 53, 30, 60, 241, 426], renters: 646966, rentersMoe: 15958, units: [26745, 108698, 267700, 195205, 40249, 8369], unitsMoe: [3880, 7802, 11488, 10907, 4697, 2122] },
  { fips: "46", abbr: "SD", rentAll: 1089, rentAllMoe: 33, rent: [918, 847, 1148, 1377, 1244, 1593], rentMoe: [106, 73, 38, 151, 240, 348], renters: 130691, rentersMoe: 5292, units: [8921, 31477, 56924, 24230, 6479, 2660], unitsMoe: [2212, 3489, 4695, 3189, 1336, 825] },
  { fips: "47", abbr: "TN", rentAll: 1356, rentAllMoe: 17, rent: [1179, 1219, 1306, 1541, 1880, 1831], rentMoe: [89, 43, 28, 46, 128, 284], renters: 955330, rentersMoe: 17492, units: [34739, 193700, 382968, 272338, 58878, 12707], unitsMoe: [4326, 10711, 15809, 12046, 5140, 2583] },
  { fips: "48", abbr: "TX", rentAll: 1515, rentAllMoe: 11, rent: [1304, 1339, 1533, 1791, 2217, 2620], rentMoe: [28, 10, 16, 18, 37, 160], renters: 4333910, rentersMoe: 35839, units: [300872, 1266613, 1447642, 995534, 283948, 39301], unitsMoe: [14670, 25596, 27857, 22815, 13609, 5333] },
  { fips: "49", abbr: "UT", rentAll: 1646, rentAllMoe: 22, rent: [1349, 1376, 1579, 1875, 2257, 2399], rentMoe: [64, 42, 33, 45, 94, 191], renters: 378670, rentersMoe: 10759, units: [23493, 73760, 134299, 92928, 36215, 17975], unitsMoe: [3546, 5328, 6871, 6150, 3246, 3011] },
  { fips: "50", abbr: "VT", rentAll: 1338, rentAllMoe: 57, rent: [1206, 1174, 1452, 1440, 1950, 2752], rentMoe: [146, 69, 113, 147, 432, 2509], renters: 78080, rentersMoe: 3871, units: [3706, 25355, 30314, 14481, 3217, 1007], unitsMoe: [1260, 2611, 3108, 2172, 1156, 585] },
  { fips: "51", abbr: "VA", rentAll: 1734, rentAllMoe: 20, rent: [1641, 1619, 1673, 1886, 2383, 2779], rentMoe: [72, 34, 30, 44, 109, 546], renters: 1117312, rentersMoe: 17876, units: [56743, 255839, 451220, 259899, 76722, 16889], unitsMoe: [5014, 8917, 13494, 11051, 6255, 2654] },
  { fips: "53", abbr: "WA", rentAll: 1873, rentAllMoe: 16, rent: [1538, 1681, 1885, 2245, 2642, 2949], rentMoe: [58, 25, 21, 48, 114, 349], renters: 1182426, rentersMoe: 16485, units: [127485, 300959, 430639, 230446, 75610, 17287], unitsMoe: [8927, 11074, 13751, 8515, 5754, 2519] },
  { fips: "54", abbr: "WV", rentAll: 921, rentAllMoe: 22, rent: [740, 757, 909, 1127, 1214, 1433], rentMoe: [90, 48, 30, 61, 100, 475], renters: 188868, rentersMoe: 7991, units: [8117, 38294, 76681, 53131, 10216, 2429], unitsMoe: [1951, 3475, 5872, 4288, 1894, 1072] },
  { fips: "55", abbr: "WI", rentAll: 1219, rentAllMoe: 12, rent: [1103, 1006, 1236, 1436, 1484, 1439], rentMoe: [74, 25, 16, 37, 89, 227], renters: 819851, rentersMoe: 12412, units: [46507, 205900, 363303, 157035, 36858, 10248], unitsMoe: [4527, 7453, 11928, 7907, 3613, 2003] },
  { fips: "56", abbr: "WY", rentAll: 1087, rentAllMoe: 57, rent: [678, 835, 1035, 1346, 1524, 1674], rentMoe: [117, 57, 59, 110, 405, 888], renters: 77571, rentersMoe: 4671, units: [4165, 9441, 32264, 22753, 5745, 3203], unitsMoe: [1585, 1893, 4072, 3577, 1422, 1465] },
];

/** A median rent and its 90% margin of error; moe is null when the median is published as "$3,500+". */
export interface Money {
  value: number;
  moe: number | null;
}

export interface BedroomResult extends BedroomRow {
  name: string;
  /** 1 = the highest median rent for 2 bedrooms */
  rank: number;
  /** median gross rent by size, studio to 5 or more bedrooms; a top-coded median is read as $3,500 */
  rents: Money[];
  /** rent of 2 bedrooms minus rent of 1 bedroom, dollars a month */
  step12: Ratio;
  /** rent of 3 bedrooms minus rent of 2 bedrooms, dollars a month */
  step23: Ratio;
  /** rent of a studio minus rent of 1 bedroom: above zero when the studio costs more */
  studioPremium: Ratio;
  /** what a person saves a month by paying half of a 2-bedroom instead of a whole 1-bedroom: 1-bedroom rent minus half the 2-bedroom rent */
  splitSaving: Ratio;
  /** income needed to hold rent to the 30% line, studio to 3 bedrooms, dollars a year */
  need: Ratio[];
  /** the same income as an hourly wage for a full-time year, studio to 3 bedrooms */
  hourly: Ratio[];
  /** B25119 median household income of renter households, dollars a year */
  renterIncome: number;
  renterIncomeMoe: number;
  /** income needed for each size (studio to 3 bedrooms) divided by the median renter household income */
  needVsIncome: Ratio[];
  /** share of renter-occupied units by bedrooms, studio to 5 or more */
  mix: Share[];
  /** share of renter-occupied units with 4 or more bedrooms */
  mix4Plus: Share;
  /** share of renter-occupied units with 2 bedrooms or fewer */
  mix2OrFewer: Share;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

function money(value: number, moe: number | null): Money {
  return moe === null ? { value: Math.min(value, REPORT.topCodedRent), moe: null } : { value, moe };
}

/** A median that has a published margin. Throws for a top-coded median, which has none. */
function known(m: Money, what: string): Ratio {
  if (m.moe === null) throw new Error(`${what} is top-coded and has no margin of error`);
  return { value: m.value, moe: m.moe };
}

function diff(a: Money, b: Money, what: string): Ratio {
  const x = known(a, what);
  const y = known(b, what);
  return { value: x.value - y.value, moe: rss([x.moe, y.moe]) };
}

const scale = (r: Ratio, k: number): Ratio => ({ value: r.value * k, moe: r.moe * k });

function compute(
  row: BedroomRow,
  name: string,
  income: { renterIncome: number; renterIncomeMoe: number },
): Omit<BedroomResult, "rank"> {
  const rents = row.rent.map((v, i) => money(v, row.rentMoe[i]));
  const yearsPerRent = 12 / (REPORT.rentSharePct / 100);
  const four = [STUDIO, ONE, TWO, THREE];
  const need = four.map((i) => scale(known(rents[i], BEDROOMS[i].label), yearsPerRent));
  const hourly = need.map((n) => scale(n, 1 / REPORT.hoursPerYear));
  const one = known(rents[ONE], BEDROOMS[ONE].label);
  const two = known(rents[TWO], BEDROOMS[TWO].label);
  const mix = row.units.map((u, i) => share(u, row.unitsMoe[i], row.renters, row.rentersMoe));
  const group = (idx: number[]) =>
    share(
      sum(idx.map((i) => row.units[i])),
      rss(idx.map((i) => row.unitsMoe[i])),
      row.renters,
      row.rentersMoe,
    );
  return {
    ...row,
    name,
    ...income,
    rents,
    step12: diff(rents[TWO], rents[ONE], "2-bedroom minus 1-bedroom rent"),
    step23: diff(rents[THREE], rents[TWO], "3-bedroom minus 2-bedroom rent"),
    studioPremium: diff(rents[STUDIO], rents[ONE], "studio minus 1-bedroom rent"),
    splitSaving: { value: one.value - two.value / 2, moe: rss([one.moe, two.moe / 2]) },
    need,
    hourly,
    needVsIncome: need.map((n) => ratio(n.value, n.moe, income.renterIncome, income.renterIncomeMoe)),
    mix,
    mix4Plus: group([FOUR, FIVE_PLUS]),
    mix2OrFewer: group([STUDIO, ONE, TWO]),
  };
}

/** All 50 states and DC, ranked from the highest to the lowest median rent for 2 bedrooms. */
export const STATE_RESULTS: BedroomResult[] = BEDROOM_ROWS.map((row) => {
  const inputs = STATE_INPUTS.find((s) => s.fips === row.fips);
  if (!inputs) throw new Error(`Missing rent and income inputs for FIPS ${row.fips}`);
  if (inputs.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  return compute(row, inputs.name, inputs);
})
  .sort((a, b) => b.rents[TWO].value - a.rents[TWO].value)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<BedroomResult, "rank"> = compute(US_BEDROOM_ROW, "United States", US_INPUTS);

export function getStateResult(abbr: string): BedroomResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

/** True when the published median is "$3,500+": the value is a floor and no margin of error exists. */
export const isTopCoded = (m: Money) => m.moe === null;

/** The margin of error of a median rent. Throws for a top-coded median, which has none. */
export const marginOf = (m: Money): number => known(m, "this median").moe;

/** "$1,563", or "$3,500+" for a top-coded median. */
export const rentText = (m: Money) => (isTopCoded(m) ? `${usd0(m.value)}+` : usd0(m.value));

// ---- Ties to the source tables and to the companion reports ---------------------------------------------------------

(function checkTies() {
  const rows = [...BEDROOM_ROWS, US_BEDROOM_ROW];
  if (rows.length !== 52) throw new Error(`rent-by-bedroom-by-state: expected 50 states, DC, and the U.S., found ${rows.length} rows`);
  for (const r of rows) {
    if (r.rent.length !== 6 || r.rentMoe.length !== 6 || r.units.length !== 6 || r.unitsMoe.length !== 6) {
      throw new Error(`${r.abbr}: expected six bedroom sizes`);
    }
    if (sum(r.units) !== r.renters) throw new Error(`${r.abbr}: the bedroom counts do not add up to the renter total`);
    const tenure = r.abbr === "US" ? TENURE_US : TENURE_RESULTS.find((t) => t.abbr === r.abbr);
    if (!tenure) throw new Error(`${r.abbr}: no row in the homeownership report`);
    if (tenure.rent !== r.renters) throw new Error(`${r.abbr}: renter-occupied count differs from table B25003 in the homeownership report`);
    const inputs = r.abbr === "US" ? US_INPUTS : STATE_INPUTS.find((s) => s.abbr === r.abbr);
    if (!inputs) throw new Error(`${r.abbr}: no row in the rent-vs-buy report`);
    if (inputs.rent !== r.rentAll || inputs.rentMoe !== r.rentAllMoe) {
      throw new Error(`${r.abbr}: median gross rent (B25031_001) differs from the rent-vs-buy report (B25064)`);
    }
    const topCoded = r.rentMoe.filter((m) => m === null).length;
    if (topCoded > 1 || (topCoded === 1 && r.abbr !== "DC")) {
      throw new Error(`${r.abbr}: unexpected top-coded rent medians; review how the page describes them`);
    }
    if (r.rent.some((v) => !(v > 0))) throw new Error(`${r.abbr}: a median rent is missing`);
  }
  const dc = BEDROOM_ROWS.find((r) => r.abbr === "DC");
  if (!dc || dc.rentMoe[FOUR] !== null) {
    throw new Error("DC's 4-bedroom median is no longer top-coded. Update the notes that describe it.");
  }
  if (sum(BEDROOM_ROWS.map((r) => r.renters)) !== US_BEDROOM_ROW.renters) {
    throw new Error("rent-by-bedroom-by-state: the state rows do not add up to the U.S. row for renters");
  }
  for (let i = 0; i < 6; i++) {
    if (sum(BEDROOM_ROWS.map((r) => r.units[i])) !== US_BEDROOM_ROW.units[i]) {
      throw new Error(`rent-by-bedroom-by-state: the state rows do not add up to the U.S. row for ${BEDROOMS[i].label}`);
    }
  }
})();

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_highest_2_bedroom_rent",
  "state",
  "abbr",
  "fips",
  "median_gross_rent_all_usd",
  "median_gross_rent_all_moe90_usd",
  "median_gross_rent_studio_usd",
  "median_gross_rent_studio_moe90_usd",
  "median_gross_rent_1_bedroom_usd",
  "median_gross_rent_1_bedroom_moe90_usd",
  "median_gross_rent_2_bedroom_usd",
  "median_gross_rent_2_bedroom_moe90_usd",
  "median_gross_rent_3_bedroom_usd",
  "median_gross_rent_3_bedroom_moe90_usd",
  "median_gross_rent_4_bedroom_usd",
  "median_gross_rent_4_bedroom_moe90_usd",
  "median_gross_rent_5_plus_bedroom_usd",
  "median_gross_rent_5_plus_bedroom_moe90_usd",
  "rent_step_1_to_2_bedroom_usd",
  "rent_step_1_to_2_bedroom_moe90_usd",
  "rent_step_2_to_3_bedroom_usd",
  "rent_step_2_to_3_bedroom_moe90_usd",
  "studio_rent_minus_1_bedroom_rent_usd",
  "studio_rent_minus_1_bedroom_rent_moe90_usd",
  "roommate_split_saving_per_person_usd",
  "roommate_split_saving_per_person_moe90_usd",
  "income_needed_for_1_bedroom_at_30_percent_usd",
  "income_needed_for_1_bedroom_at_30_percent_moe90_usd",
  "income_needed_for_2_bedroom_at_30_percent_usd",
  "income_needed_for_2_bedroom_at_30_percent_moe90_usd",
  "income_needed_for_3_bedroom_at_30_percent_usd",
  "income_needed_for_3_bedroom_at_30_percent_moe90_usd",
  "hourly_wage_needed_for_1_bedroom_usd",
  "hourly_wage_needed_for_1_bedroom_moe90_usd",
  "hourly_wage_needed_for_2_bedroom_usd",
  "hourly_wage_needed_for_2_bedroom_moe90_usd",
  "median_renter_household_income_usd",
  "median_renter_household_income_moe90_usd",
  "income_needed_for_1_bedroom_over_median_renter_income_ratio",
  "income_needed_for_1_bedroom_over_median_renter_income_ratio_moe90",
  "income_needed_for_2_bedroom_over_median_renter_income_ratio",
  "income_needed_for_2_bedroom_over_median_renter_income_ratio_moe90",
  "renter_occupied_units",
  "renter_units_studio_pct",
  "renter_units_studio_pct_moe90_pts",
  "renter_units_1_bedroom_pct",
  "renter_units_1_bedroom_pct_moe90_pts",
  "renter_units_2_bedrooms_pct",
  "renter_units_2_bedrooms_pct_moe90_pts",
  "renter_units_3_bedrooms_pct",
  "renter_units_3_bedrooms_pct_moe90_pts",
  "renter_units_4_plus_bedrooms_pct",
  "renter_units_4_plus_bedrooms_pct_moe90_pts",
] as const;

/** A rent that has no margin (the top-coded DC median) is written with an empty margin cell. */
const moeCell = (moe: number | null) => (moe === null ? "" : round(moe));

function csvLine(r: BedroomResult | (Omit<BedroomResult, "rank"> & { rank?: number })): string {
  const cells: (string | number)[] = [r.rank ?? "", r.name, r.abbr, r.fips, r.rentAll, r.rentAllMoe];
  for (const m of r.rents) cells.push(round(m.value), moeCell(m.moe));
  const pair = (x: Ratio, digits = 0) => cells.push(round(x.value, digits), round(x.moe, digits));
  pair(r.step12);
  pair(r.step23);
  pair(r.studioPremium);
  pair(r.splitSaving);
  pair(r.need[ONE]);
  pair(r.need[TWO]);
  pair(r.need[THREE]);
  pair(r.hourly[ONE], 2);
  pair(r.hourly[TWO], 2);
  cells.push(r.renterIncome, r.renterIncomeMoe);
  pair(r.needVsIncome[ONE], 3);
  pair(r.needVsIncome[TWO], 3);
  cells.push(r.renters);
  const pctPair = (s: Share) => cells.push(round(s.pct, 2), round(s.moe, 2));
  pctPair(r.mix[STUDIO]);
  pctPair(r.mix[ONE]);
  pctPair(r.mix[TWO]);
  pctPair(r.mix[THREE]);
  pctPair(r.mix4Plus);
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
