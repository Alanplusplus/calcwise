/**
 * Data and calculations for the "Dual-Income Families by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year, tables B19122 and B19121) were read on 2026-12-12 from the Census Bureau's
 * table-based ACS Summary File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/
 * data/1YRData, files acsdt1y2025-b19122 and acsdt1y2025-b19121). The Census API requires a key and was
 * not used. Row labels were checked against the Census variable list
 * (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, the number of families (B19122_001) and the families with no earners,
 * one earner, two earners, and three or more earners (B19122_002 to _005), and the median family income of
 * all families (B19121_001) and of families in each of those four groups (B19121_002 to _005), each with its
 * published margin of error. A family is a householder and everyone living with them who is related by birth,
 * marriage, or adoption, so a person living alone or with only unrelated roommates is not a family and is not
 * in either table; the households of the other reports include those people. An earner is a family member
 * with any wage, salary, or self-employment income in the past 12 months. Median family income is
 * in 2025 inflation-adjusted dollars.
 *
 * Top coding: the Census Bureau top-codes a median at $250,001, which means "$250,000 or more", and
 * publishes no margin of error for it (-333333333 in the file). One cell is top-coded: the median income of
 * two-earner families in DC. It is stored as published (250001) with a margin of 0 and listed in `top`, so
 * every figure built from it (the second earner's gain, the ratio to one-earner income, the payment share) is
 * a bound, not an estimate, and the page says so. The top-coded value is a lower bound for the income, so
 * DC's first place on the two-earner ranking is safe: the next place is $177,700. It also makes DC's
 * three-or-more-earner median ($222,052) look lower than its two-earner median, which is an artifact of the
 * cap, not a finding, and the guard below does not require the medians to rise with earners where a cell is
 * capped.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). In all 52 rows the four earner groups add up to the family total, the 51 state and DC rows add up
 * exactly to the U.S. row for the family total and each group, and the families are fewer than the households
 * of the homeownership rate report (the guard below fails the build if not). In every row the median income of
 * one-earner families is above that of families with no earners and below that of two-earner families. No
 * cell is missing, negative, or a Census placeholder except the margin of the one top-coded median.
 *
 * What the ACS counts: money income before taxes of the family members, from wages, self-employment,
 * interest, dividends, rent, Social Security, retirement, public assistance and other regular sources, over the
 * past 12 months. It excludes capital gains, tax refunds, and benefits such as SNAP and Medicaid. The number
 * of earners is a count of who had earnings, not of who works full time. A median family income is the
 * middle family, so half earn more and half less. The groups are not matched: families with two earners are
 * different families (older, more often married couples, more often with a second adult able to work) from
 * families with one, so the difference between the two medians is what separates the groups, not what a
 * second job would add to any one family. The payment on the median home is a what-if at the mortgage
 * affordability report's pinned terms, not what families pay.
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
import { ratio, rss, share, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "dual-income-families-by-state",
  path: "/reports/dual-income-families-by-state",
  csvPath: "/reports/dual-income-families-by-state/data.csv",
  datePublished: "2026-12-12",
  dateModified: "2026-12-12",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
  /** The value the Census Bureau stores for a median at or above $250,000 */
  topCodeValue: 250_001,
} as const;

if (AFFORDABILITY_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `dual-income-families-by-state uses ACS ${REPORT.acsYear} but mortgage-affordability-by-state now uses ACS ` +
      `${AFFORDABILITY_REPORT.acsYear}. Refresh the rows in src/lib/reports/dual-income-families-by-state.ts ` +
      `(tables B19122, B19121) in the same change.`,
  );
}

/** The mortgage affordability report's pinned terms, which the home-payment columns use. */
export const AFFORDABILITY_PINNED = {
  rate: AFFORDABILITY_REPORT.mortgageRate,
  rateDate: AFFORDABILITY_REPORT.mortgageRateDate,
  downPaymentPct: AFFORDABILITY_REPORT.downPaymentPct,
  termYears: AFFORDABILITY_REPORT.termYears,
  guidelinePct: AFFORDABILITY_REPORT.guidelinePct,
} as const;

export const REPORT_SOURCES = {
  acsEarners: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19122 (number of earners in family)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19122",
  },
  acsMedian: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19121 (median family income by number of earners)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19121",
  },
  acsTenure: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B25003 (tenure), used to check that families are fewer than households",
    href: "https://data.census.gov/table/ACSDT1Y2025.B25003",
  },
  acsHome: AFFORDABILITY_SOURCES.acsHome,
  acsTax: AFFORDABILITY_SOURCES.acsTax,
  acsIncome: AFFORDABILITY_SOURCES.acsIncome,
  acsFile: AFFORDABILITY_SOURCES.acsFile,
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (Family; Earners; Income in the Past 12 Months)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  pmms: AFFORDABILITY_SOURCES.pmms,
} as const;

/** The four earner groups of B19122 and B19121, fewest earners first. */
export const EARNER_GROUPS = [
  { key: "none", label: "No earners", csv: "no_earners" },
  { key: "one", label: "One earner", csv: "one_earner" },
  { key: "two", label: "Two earners", csv: "two_earners" },
  { key: "three", label: "Three or more earners", csv: "three_plus_earners" },
] as const;

/** Positions of the earner groups in every per-group array. */
export const EARN = { none: 0, one: 1, two: 2, three: 3 } as const;

export interface EarnerRow {
  fips: string;
  abbr: string;
  /** B19122_001: families */
  fam: number;
  famMoe: number;
  /** B19122_002 to _005: families by number of earners, in EARNER_GROUPS order */
  earners: number[];
  earnersMoe: number[];
  /** B19121_001: median family income of all families, dollars a year */
  medAll: number;
  medAllMoe: number;
  /** B19121_002 to _005: median family income by number of earners, dollars a year, in EARNER_GROUPS order (250001 = $250,000 or more) */
  med: number[];
  /** published margins of error of the four medians; 0 where the median is top-coded */
  medMoe: number[];
  /** positions in EARNER_GROUPS of medians that are top-coded at $250,001 (no margin of error published) */
  top: number[];
}

export const US_EARNER_ROW: EarnerRow =
{ fips: "00", abbr: "US", fam: 85711975, famMoe: 125816, earners: [13388117, 26141917, 35351302, 10830639], earnersMoe: [55877, 98456, 116649, 69722], medAll: 105101, medAllMoe: 283, med: [58908, 73060, 132638, 164313], medMoe: [420, 449, 402, 635], top: [] };;

const EARNER_ROWS: EarnerRow[] = [
  { fips: "01", abbr: "AL", fam: 1327693, famMoe: 14897, earners: [248377, 433281, 520284, 125751], earnersMoe: [7662, 12790, 12325, 6116], medAll: 88559, medAllMoe: 1827, med: [49220, 64039, 115738, 145591], medMoe: [1888, 2223, 2510, 5138], top: [] },
  { fips: "02", abbr: "AK", fam: 179412, famMoe: 4449, earners: [21096, 55924, 82297, 20095], earnersMoe: [1961, 3810, 4479, 2732], medAll: 117023, medAllMoe: 4856, med: [73800, 80856, 144199, 178697], medMoe: [11811, 7345, 5700, 25118], top: [] },
  { fips: "04", abbr: "AZ", fam: 1930625, famMoe: 21139, earners: [374403, 608290, 719063, 228869], earnersMoe: [10252, 17429, 15117, 8849], medAll: 100681, medAllMoe: 1146, med: [65037, 75555, 126451, 160107], medMoe: [1911, 2249, 2944, 6287], top: [] },
  { fips: "05", abbr: "AR", fam: 841622, famMoe: 12918, earners: [154800, 269328, 336564, 80930], earnersMoe: [6126, 9261, 10666, 5412], medAll: 81450, medAllMoe: 1641, med: [47204, 59253, 106286, 132241], medMoe: [2221, 2770, 2871, 4893], top: [] },
  { fips: "06", abbr: "CA", fam: 9341827, famMoe: 35482, earners: [1266321, 2910185, 3764711, 1400610], earnersMoe: [19831, 29967, 32215, 24983], medAll: 118910, medAllMoe: 905, med: [60170, 81663, 150598, 171172], medMoe: [1691, 767, 1173, 1800], top: [] },
  { fips: "08", abbr: "CO", fam: 1517403, famMoe: 14897, earners: [213796, 421091, 705381, 177135], earnersMoe: [6856, 12235, 13842, 8703], medAll: 125494, medAllMoe: 1899, med: [76291, 85946, 153963, 183617], medMoe: [2488, 2690, 2966, 7104], top: [] },
  { fips: "09", abbr: "CT", fam: 930034, famMoe: 10976, earners: [125800, 266885, 404928, 132421], earnersMoe: [5377, 8395, 9323, 6011], medAll: 129875, medAllMoe: 2476, med: [73137, 89029, 158546, 198641], medMoe: [3764, 3226, 3849, 7311], top: [] },
  { fips: "10", abbr: "DE", fam: 280282, famMoe: 5919, earners: [48764, 87023, 107171, 37324], earnersMoe: [3216, 6312, 5442, 3664], medAll: 115045, medAllMoe: 4620, med: [74154, 80816, 142303, 177384], medMoe: [4514, 6191, 8162, 11858], top: [] },
  { fips: "11", abbr: "DC", fam: 132502, famMoe: 6712, earners: [18413, 39842, 66235, 8012], earnersMoe: [3629, 3990, 4887, 1741], medAll: 169085, medAllMoe: 11993, med: [19985, 93268, 250001, 222052], medMoe: [7484, 21876, 0, 18693], top: [2] },
  { fips: "12", abbr: "FL", fam: 5996614, famMoe: 39057, earners: [1164867, 1841222, 2303833, 686692], earnersMoe: [18083, 27424, 29914, 19139], medAll: 98654, medAllMoe: 849, med: [64547, 72098, 121370, 150292], medMoe: [1386, 1242, 1295, 2357], top: [] },
  { fips: "13", abbr: "GA", fam: 2818286, famMoe: 18875, earners: [411573, 901677, 1161417, 343619], earnersMoe: [10038, 16944, 16822, 11888], medAll: 100304, medAllMoe: 961, med: [52631, 69333, 127476, 159345], medMoe: [1801, 1789, 1713, 3455], top: [] },
  { fips: "15", abbr: "HI", fam: 338159, famMoe: 7305, earners: [49221, 99966, 129106, 59866], earnersMoe: [2955, 5372, 6260, 4821], medAll: 122507, medAllMoe: 2303, med: [77146, 89642, 142314, 204769], medMoe: [5450, 4960, 6025, 7787], top: [] },
  { fips: "16", abbr: "ID", fam: 526979, famMoe: 7989, earners: [90843, 147274, 223251, 65611], earnersMoe: [3595, 7253, 7654, 4391], medAll: 100356, medAllMoe: 2203, med: [63300, 76002, 115431, 152533], medMoe: [3350, 2534, 2917, 7767], top: [] },
  { fips: "17", abbr: "IL", fam: 3144894, famMoe: 23491, earners: [462234, 932845, 1301901, 447914], earnersMoe: [9618, 19304, 18520, 12751], medAll: 110453, medAllMoe: 936, med: [62045, 74884, 138262, 165200], medMoe: [1710, 1680, 1606, 3264], top: [] },
  { fips: "18", abbr: "IN", fam: 1780603, famMoe: 17124, earners: [276505, 561812, 725502, 216784], earnersMoe: [8470, 12125, 13694, 8537], medAll: 93398, medAllMoe: 1392, med: [53201, 65658, 117807, 151023], medMoe: [1738, 1569, 1809, 3399], top: [] },
  { fips: "19", abbr: "IA", fam: 824900, famMoe: 10120, earners: [128519, 228686, 370082, 97613], earnersMoe: [4202, 7584, 9065, 5126], medAll: 100318, medAllMoe: 1172, med: [62854, 68803, 121190, 149768], medMoe: [2039, 3068, 1641, 3914], top: [] },
  { fips: "20", abbr: "KS", fam: 765025, famMoe: 9890, earners: [109696, 219157, 345673, 90499], earnersMoe: [4725, 7217, 8851, 5423], medAll: 99437, medAllMoe: 1963, med: [62813, 69680, 117347, 153225], medMoe: [3225, 2583, 2460, 7270], top: [] },
  { fips: "21", abbr: "KY", fam: 1197576, famMoe: 12341, earners: [232141, 376774, 471765, 116896], earnersMoe: [6944, 10075, 10607, 6308], medAll: 85276, medAllMoe: 1099, med: [45421, 62930, 114880, 149682], medMoe: [1526, 1876, 2462, 6719], top: [] },
  { fips: "22", abbr: "LA", fam: 1171591, famMoe: 15772, earners: [203704, 411917, 446541, 109429], earnersMoe: [7993, 13309, 13548, 6480], medAll: 83393, medAllMoe: 2399, med: [41985, 56932, 119393, 152133], medMoe: [3151, 2241, 3157, 8006], top: [] },
  { fips: "23", abbr: "ME", fam: 375199, famMoe: 7187, earners: [72494, 104654, 156137, 41914], earnersMoe: [3561, 5361, 5727, 3717], medAll: 104929, medAllMoe: 2524, med: [62891, 74527, 133256, 168519], medMoe: [3991, 4470, 3368, 6093], top: [] },
  { fips: "24", abbr: "MD", fam: 1571279, famMoe: 16062, earners: [203104, 450584, 687665, 229926], earnersMoe: [8608, 12550, 14806, 10093], medAll: 136174, medAllMoe: 2345, med: [68656, 89482, 170177, 197494], medMoe: [2832, 3978, 2798, 7591], top: [] },
  { fips: "25", abbr: "MA", fam: 1733532, famMoe: 17016, earners: [231311, 468825, 763198, 270198], earnersMoe: [8593, 13463, 16389, 9058], medAll: 138434, medAllMoe: 2031, med: [64017, 89179, 177700, 199069], medMoe: [2585, 3204, 3496, 5448], top: [] },
  { fips: "26", abbr: "MI", fam: 2596129, famMoe: 16511, earners: [466420, 788398, 1027886, 313425], earnersMoe: [8528, 14715, 12356, 10380], medAll: 97672, medAllMoe: 1092, med: [58975, 69577, 125662, 161440], medMoe: [1461, 1311, 1740, 3114], top: [] },
  { fips: "27", abbr: "MN", fam: 1486172, famMoe: 11349, earners: [217122, 388191, 681382, 199477], earnersMoe: [6074, 8585, 11314, 8520], medAll: 119910, medAllMoe: 1227, med: [71530, 77140, 143567, 176014], medMoe: [1862, 1944, 1852, 3815], top: [] },
  { fips: "28", abbr: "MS", fam: 780543, famMoe: 13488, earners: [139029, 264689, 296414, 80411], earnersMoe: [6246, 10518, 9920, 5699], medAll: 76450, medAllMoe: 1799, med: [40057, 52930, 102048, 136858], medMoe: [2751, 1921, 1864, 4994], top: [] },
  { fips: "29", abbr: "MO", fam: 1609349, famMoe: 16672, earners: [265069, 487419, 676652, 180209], earnersMoe: [7874, 12635, 13314, 8138], medAll: 96278, medAllMoe: 1458, med: [56290, 65951, 121240, 158587], medMoe: [1265, 1374, 1793, 3687], top: [] },
  { fips: "30", abbr: "MT", fam: 294000, famMoe: 5690, earners: [53372, 86124, 122733, 31771], earnersMoe: [3178, 4274, 5334, 3179], medAll: 102291, medAllMoe: 2269, med: [68279, 77496, 123938, 143873], medMoe: [4028, 4547, 4942, 10286], top: [] },
  { fips: "31", abbr: "NE", fam: 515624, famMoe: 7622, earners: [68324, 135816, 243914, 67570], earnersMoe: [2849, 6360, 6642, 4283], medAll: 105058, medAllMoe: 2176, med: [59863, 66600, 125287, 160781], medMoe: [3933, 2277, 2913, 6190], top: [] },
  { fips: "32", abbr: "NV", fam: 790562, famMoe: 12954, earners: [117883, 255020, 308540, 109119], earnersMoe: [5239, 10812, 10788, 6572], medAll: 102251, medAllMoe: 2218, med: [66823, 71086, 121626, 160335], medMoe: [3731, 2819, 4292, 4710], top: [] },
  { fips: "33", abbr: "NH", fam: 370801, famMoe: 7255, earners: [54063, 97813, 162097, 56828], earnersMoe: [2903, 5405, 5703, 3740], medAll: 132735, medAllMoe: 3355, med: [72923, 91476, 151979, 215762], medMoe: [4675, 4065, 5349, 12457], top: [] },
  { fips: "34", abbr: "NJ", fam: 2425735, famMoe: 19151, earners: [284539, 688476, 1062813, 389907], earnersMoe: [9058, 16376, 18192, 12916], medAll: 132309, medAllMoe: 1429, med: [68509, 91044, 161835, 192100], medMoe: [2658, 1895, 2531, 4648], top: [] },
  { fips: "35", abbr: "NM", fam: 534318, famMoe: 10683, earners: [107441, 182985, 190495, 53397], earnersMoe: [5459, 8279, 7751, 5638], medAll: 87045, medAllMoe: 2290, med: [52129, 66533, 118316, 148277], medMoe: [3828, 3781, 4004, 7893], top: [] },
  { fips: "36", abbr: "NY", fam: 4771638, famMoe: 32046, earners: [705248, 1453369, 1951280, 661741], earnersMoe: [16571, 22430, 26515, 14319], medAll: 110874, medAllMoe: 945, med: [52615, 73354, 145274, 178473], medMoe: [1977, 1505, 1878, 3043], top: [] },
  { fips: "37", abbr: "NC", fam: 2922724, famMoe: 22788, earners: [496861, 909158, 1202253, 314452], earnersMoe: [10505, 15230, 19631, 13259], medAll: 97888, medAllMoe: 1243, med: [56952, 70126, 124727, 153423], medMoe: [1547, 1327, 2070, 2396], top: [] },
  { fips: "38", abbr: "ND", fam: 204835, famMoe: 5125, earners: [30035, 56915, 95096, 22789], earnersMoe: [2619, 4082, 4546, 2545], medAll: 108002, medAllMoe: 4420, med: [56328, 75968, 127940, 165055], medMoe: [7470, 7744, 4098, 10316], top: [] },
  { fips: "39", abbr: "OH", fam: 3006474, famMoe: 20133, earners: [486100, 924193, 1241846, 354335], earnersMoe: [11267, 19569, 15398, 9316], medAll: 97060, medAllMoe: 915, med: [54757, 67830, 123031, 157850], medMoe: [1259, 1319, 1429, 3456], top: [] },
  { fips: "40", abbr: "OK", fam: 1036972, famMoe: 10230, earners: [172624, 338823, 415046, 110479], earnersMoe: [4670, 9065, 7516, 5055], medAll: 87764, medAllMoe: 1313, med: [49107, 62536, 112592, 140872], medMoe: [1772, 1376, 2046, 3694], top: [] },
  { fips: "41", abbr: "OR", fam: 1057845, famMoe: 12512, earners: [193328, 322615, 421736, 120166], earnersMoe: [5388, 10114, 11647, 6747], medAll: 109122, medAllMoe: 2493, med: [66647, 77737, 138077, 170330], medMoe: [2366, 2985, 3158, 8711], top: [] },
  { fips: "42", abbr: "PA", fam: 3343049, famMoe: 23378, earners: [571264, 983867, 1374761, 413157], earnersMoe: [10817, 20260, 23573, 11884], medAll: 104948, medAllMoe: 1083, med: [57203, 72792, 134682, 170199], medMoe: [1148, 1254, 1254, 2954], top: [] },
  { fips: "44", abbr: "RI", fam: 272930, famMoe: 6124, earners: [42215, 76752, 113450, 40513], earnersMoe: [3165, 5570, 6044, 4062], medAll: 116516, medAllMoe: 4498, med: [64080, 79829, 145584, 177974], medMoe: [9262, 3572, 6292, 8765], top: [] },
  { fips: "45", abbr: "SC", fam: 1499966, famMoe: 17300, earners: [283929, 482813, 586484, 146740], earnersMoe: [9037, 12694, 13499, 7081], medAll: 91783, medAllMoe: 1190, med: [59795, 65934, 119227, 146858], medMoe: [2025, 2078, 2190, 6274], top: [] },
  { fips: "46", abbr: "SD", fam: 236864, famMoe: 4961, earners: [36068, 64146, 112389, 24261], earnersMoe: [2720, 4474, 5159, 2569], medAll: 101402, medAllMoe: 2745, med: [54850, 67086, 121657, 149802], medMoe: [6834, 3861, 3808, 7778], top: [] },
  { fips: "47", abbr: "TN", fam: 1901872, famMoe: 18969, earners: [313272, 600768, 777544, 210288], earnersMoe: [10328, 14822, 17439, 9574], medAll: 93964, medAllMoe: 962, med: [50847, 68794, 118583, 152061], medMoe: [1898, 1817, 2061, 4375], top: [] },
  { fips: "48", abbr: "TX", fam: 7838943, famMoe: 40917, earners: [974833, 2528296, 3305744, 1030070], earnersMoe: [16766, 33664, 36252, 26898], medAll: 100546, medAllMoe: 574, med: [51228, 69874, 125974, 149478], medMoe: [1466, 1103, 1480, 2054], top: [] },
  { fips: "49", abbr: "UT", fam: 867612, famMoe: 10394, earners: [101801, 237376, 371746, 156689], earnersMoe: [4360, 7651, 9237, 7468], medAll: 114618, medAllMoe: 1831, med: [65742, 85650, 126028, 171324], medMoe: [3691, 2578, 2485, 4390], top: [] },
  { fips: "50", abbr: "VT", fam: 169614, famMoe: 4364, earners: [28337, 47693, 73614, 19970], earnersMoe: [2494, 3609, 3154, 2021], medAll: 113115, medAllMoe: 3468, med: [64738, 74424, 138738, 160513], medMoe: [4144, 8024, 4272, 13519], top: [] },
  { fips: "51", abbr: "VA", fam: 2261942, famMoe: 17264, earners: [332962, 660634, 991363, 276983], earnersMoe: [9616, 16376, 14846, 9298], medAll: 123623, medAllMoe: 2048, med: [70613, 83324, 151803, 188044], medMoe: [3190, 2495, 2776, 3768], top: [] },
  { fips: "53", abbr: "WA", fam: 2006810, famMoe: 16813, earners: [321370, 610785, 852683, 221972], earnersMoe: [8430, 14165, 14757, 9913], medAll: 123567, medAllMoe: 1434, med: [72488, 89713, 157757, 183780], medMoe: [2498, 2567, 2807, 3954], top: [] },
  { fips: "54", abbr: "WV", fam: 465404, famMoe: 8638, earners: [107599, 160914, 160300, 36591], earnersMoe: [4918, 7417, 6686, 3119], medAll: 78719, medAllMoe: 2298, med: [46086, 63329, 112050, 153325], medMoe: [2841, 3434, 3292, 11184], top: [] },
  { fips: "55", abbr: "WI", fam: 1554409, famMoe: 12793, earners: [278813, 423503, 665575, 186518], earnersMoe: [6196, 10749, 10482, 7103], medAll: 103004, medAllMoe: 1231, med: [63908, 72447, 128501, 155521], medMoe: [1393, 1600, 1407, 3109], top: [] },
  { fips: "56", abbr: "WY", fam: 162802, famMoe: 4776, earners: [30214, 47124, 72761, 12703], earnersMoe: [2545, 4344, 4978, 1753], medAll: 99463, medAllMoe: 3894, med: [76090, 83518, 112739, 147673], medMoe: [4073, 8501, 6044, 20410], top: [] },
];

export interface EarnerStat {
  key: (typeof EARNER_GROUPS)[number]["key"];
  label: string;
  families: number;
  familiesMoe: number;
  /** families in this group as a share of all families */
  share: Share;
  /** median family income of the group, dollars a year (a lower bound when topCoded) */
  median: Ratio;
  /** true when the Census Bureau top-coded the median at $250,001 ("$250,000 or more") and published no margin of error */
  topCoded: boolean;
}

export interface EarnerResult extends EarnerRow {
  name: string;
  /** 1 = the highest median family income of families with two earners */
  rank: number;
  /** B25077 median home value, dollars */
  value: number;
  valueMoe: number;
  /** B19013 median household income, dollars a year */
  income: number;
  incomeMoe: number;
  /** the four earner groups, fewest earners first */
  groups: EarnerStat[];
  /** families with two or more earners, with the count */
  twoPlus: { n: number; moe: number; share: Share };
  /** median of two-earner families minus median of one-earner families, dollars a year (a lower bound when the two-earner median is top-coded) */
  gain: Ratio;
  /** median of two-earner families divided by median of one-earner families (a lower bound when the two-earner median is top-coded) */
  twoOverOne: Ratio;
  /** true when the two-earner median is top-coded, so gain, twoOverOne, and twoShare are bounds */
  twoTopCoded: boolean;
  /** monthly payment on the median home (principal, interest, property tax) from the mortgage affordability report, dollars */
  payment: number;
  /** annual income at which that payment is the guideline share of income, from the mortgage affordability report */
  incomeNeeded: number;
  /** that payment as a share of the monthly median income of one-earner families (margin reflects the income only) */
  oneShare: Share;
  /** that payment as a share of the monthly median income of two-earner families (an upper bound when top-coded) */
  twoShare: Share;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

function stats(row: EarnerRow): EarnerStat[] {
  return EARNER_GROUPS.map((g, i) => ({
    key: g.key,
    label: g.label,
    families: row.earners[i],
    familiesMoe: row.earnersMoe[i],
    share: share(row.earners[i], row.earnersMoe[i], row.fam, row.famMoe),
    median: { value: row.med[i], moe: row.medMoe[i] },
    topCoded: row.top.includes(i),
  }));
}

function compute(
  row: EarnerRow,
  name: string,
  inputs: { value: number; valueMoe: number; income: number; incomeMoe: number },
  afford: { payment: number; incomeNeeded: number },
): Omit<EarnerResult, "rank"> {
  const groups = stats(row);
  const one = groups[EARN.one].median;
  const two = groups[EARN.two].median;
  const twoPlusN = row.earners[EARN.two] + row.earners[EARN.three];
  const twoPlusMoe = rss([row.earnersMoe[EARN.two], row.earnersMoe[EARN.three]]);
  const monthly = (annual: number) => annual / 12;
  const oneShare = (afford.payment / monthly(one.value)) * 100;
  const twoShare = (afford.payment / monthly(two.value)) * 100;
  return {
    ...row,
    name,
    ...inputs,
    groups,
    twoPlus: { n: twoPlusN, moe: twoPlusMoe, share: share(twoPlusN, twoPlusMoe, row.fam, row.famMoe) },
    gain: { value: two.value - one.value, moe: rss([two.moe, one.moe]) },
    twoOverOne: ratio(two.value, two.moe, one.value, one.moe),
    twoTopCoded: groups[EARN.two].topCoded,
    payment: afford.payment,
    incomeNeeded: afford.incomeNeeded,
    oneShare: { pct: oneShare, moe: oneShare * (one.moe / one.value) },
    twoShare: { pct: twoShare, moe: twoShare * (two.moe / two.value) },
  };
}

/** All 50 states and DC, ranked from the highest to the lowest median family income of two-earner families. */
export const STATE_RESULTS: EarnerResult[] = EARNER_ROWS.map((row) => {
  const base = STATE_ROWS.find((s) => s.fips === row.fips);
  if (!base) throw new Error(`Missing housing input for FIPS ${row.fips}`);
  if (base.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  const aff = AFFORDABILITY_RESULTS.find((s) => s.abbr === row.abbr);
  if (!aff) throw new Error(`Missing mortgage affordability result for ${row.abbr}`);
  return compute(row, base.name, base, aff);
})
  .sort((a, b) => b.groups[EARN.two].median.value - a.groups[EARN.two].median.value)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<EarnerResult, "rank"> = compute(US_EARNER_ROW, "United States", US_ROW, AFFORDABILITY_US);

export function getStateResult(abbr: string): EarnerResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

// ---- Ties to the source tables and to the companion reports ---------------------------------------------------------

(function checkTies() {
  const rows = [...EARNER_ROWS, US_EARNER_ROW];
  if (rows.length !== 52) throw new Error(`dual-income-families-by-state: expected 50 states, DC, and the U.S., found ${rows.length} rows`);
  for (const r of rows) {
    if (r.earners.length !== 4 || r.earnersMoe.length !== 4 || r.med.length !== 4 || r.medMoe.length !== 4) {
      throw new Error(`${r.abbr}: expected four earner groups`);
    }
    if (sum(r.earners) !== r.fam) throw new Error(`${r.abbr}: the earner groups do not add up to B19122_001`);
    const tenure = r.abbr === "US" ? TENURE_US : TENURE_RESULTS.find((t) => t.abbr === r.abbr);
    if (!tenure) throw new Error(`${r.abbr}: no row in the homeownership report`);
    if (r.fam >= tenure.hh) throw new Error(`${r.abbr}: families are not fewer than households`);
    for (let i = 0; i < 4; i++) {
      const capped = r.top.includes(i);
      if (capped !== (r.med[i] === REPORT.topCodeValue)) throw new Error(`${r.abbr}: top-coded flag and value disagree for earner group ${i}`);
      if (capped !== (r.medMoe[i] === 0)) throw new Error(`${r.abbr}: a median has a margin of error of 0 without being top-coded, or the other way round`);
    }
    if (r.top.length > 0 && r.abbr !== "DC") throw new Error(`${r.abbr}: unexpected top-coded median`);
    if (r.medAll >= REPORT.topCodeValue || r.medAllMoe <= 0) throw new Error(`${r.abbr}: the all-families median is top-coded or has no margin`);
    if (!(r.med[EARN.none] < r.med[EARN.one] && r.med[EARN.one] < r.med[EARN.two])) {
      throw new Error(`${r.abbr}: median family income does not rise from no earners to one earner to two earners`);
    }
  }
  if (sum(EARNER_ROWS.map((r) => r.fam)) !== US_EARNER_ROW.fam) {
    throw new Error("dual-income-families-by-state: the state rows do not add up to the U.S. row for families");
  }
  for (let i = 0; i < 4; i++) {
    if (sum(EARNER_ROWS.map((r) => r.earners[i])) !== US_EARNER_ROW.earners[i]) {
      throw new Error(`dual-income-families-by-state: the state rows do not add up to the U.S. row for earner group ${i}`);
    }
  }
  const dc = EARNER_ROWS.find((r) => r.abbr === "DC");
  const secondHighest = [...EARNER_ROWS].filter((r) => r.abbr !== "DC").sort((a, b) => b.med[EARN.two] - a.med[EARN.two])[0];
  if (!dc || !dc.top.includes(EARN.two) || dc.med[EARN.two] <= secondHighest.med[EARN.two]) {
    throw new Error("dual-income-families-by-state: DC's top-coded two-earner median must be above every other place's, or the ranking is no longer safe");
  }
  if (AFFORDABILITY_PINNED.guidelinePct !== 28) {
    throw new Error(
      "The CSV column names of dual-income-families-by-state say 28 percent. Rename the income-needed column (and the data dictionary) when the guideline changes.",
    );
  }
})();

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_highest_two_earner_family_median_income",
  "state",
  "abbr",
  "fips",
  "families",
  "families_moe90",
  "families_no_earners",
  "families_no_earners_moe90",
  "families_no_earners_pct",
  "families_no_earners_moe90_pts",
  "families_one_earner",
  "families_one_earner_moe90",
  "families_one_earner_pct",
  "families_one_earner_moe90_pts",
  "families_two_earners",
  "families_two_earners_moe90",
  "families_two_earners_pct",
  "families_two_earners_moe90_pts",
  "families_three_plus_earners",
  "families_three_plus_earners_moe90",
  "families_three_plus_earners_pct",
  "families_three_plus_earners_moe90_pts",
  "families_two_plus_earners_pct",
  "families_two_plus_earners_moe90_pts",
  "median_family_income_all_usd",
  "median_family_income_all_moe90_usd",
  "median_family_income_no_earners_usd",
  "median_family_income_no_earners_moe90_usd",
  "median_family_income_one_earner_usd",
  "median_family_income_one_earner_moe90_usd",
  "median_family_income_two_earners_usd",
  "median_family_income_two_earners_moe90_usd",
  "median_family_income_three_plus_earners_usd",
  "median_family_income_three_plus_earners_moe90_usd",
  "two_earner_minus_one_earner_median_usd",
  "two_earner_minus_one_earner_median_moe90_usd",
  "two_earner_over_one_earner_median_ratio",
  "two_earner_over_one_earner_median_moe90_ratio",
  "mortgage_rate_pct",
  "monthly_payment_on_median_home_usd",
  "income_needed_for_median_home_at_28pct_usd",
  "home_payment_pct_of_one_earner_median_income",
  "home_payment_pct_of_one_earner_median_income_moe90_pts",
  "home_payment_pct_of_two_earner_median_income",
  "home_payment_pct_of_two_earner_median_income_moe90_pts",
] as const;

function csvLine(r: EarnerResult | (Omit<EarnerResult, "rank"> & { rank?: number })): string {
  const cells: (string | number)[] = [r.rank ?? "", r.name, r.abbr, r.fips, r.fam, r.famMoe];
  for (const g of r.groups) cells.push(g.families, g.familiesMoe, round(g.share.pct, 2), round(g.share.moe, 2));
  cells.push(round(r.twoPlus.share.pct, 2), round(r.twoPlus.share.moe, 2), r.medAll, r.medAllMoe);
  for (const g of r.groups) cells.push(g.median.value, g.median.moe);
  cells.push(
    round(r.gain.value),
    round(r.gain.moe),
    round(r.twoOverOne.value, 2),
    round(r.twoOverOne.moe, 2),
    AFFORDABILITY_PINNED.rate,
    round(r.payment),
    round(r.incomeNeeded),
    round(r.oneShare.pct, 2),
    round(r.oneShare.moe, 2),
    round(r.twoShare.pct, 2),
    round(r.twoShare.moe, 2),
  );
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
