/**
 * Data and calculations for the "Education and Earnings by State" report.
 * The report page, the sortable table, and the CSV download all read from this file, so the
 * numbers in the text, the table, and the dataset cannot drift apart.
 *
 * Inputs (ACS 2025 1-year) were read on 2026-12-01 from the Census Bureau's table-based ACS Summary
 * File (www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData, files
 * acsdt1y2025-b15003, -b20004, and -b23006). The Census API requires a key and was not used. Row labels
 * were checked against the Census variable list (api.census.gov/data/2025/acs/acs1/groups/<table>.html).
 *
 * What is stored: for every place, from B15003 (educational attainment, population 25 and over) the
 * population (_001) and five attainment groups: less than high school (_002 to _014), high school
 * graduate including a GED (_015 and _016), some college or an associate's degree (_017 to _019),
 * bachelor's degree (_020), and graduate or professional degree (master's, professional school, and
 * doctorate, _021 to _023). From B20004 the median earnings in the past 12 months, in 2025 dollars, of
 * all people 25 and over with earnings (_001) and of each of the five groups (_002 to _006). From
 * B23006 (educational attainment by employment status, population 25 to 64) for four groups (less than
 * high school, high school graduate, some college or an associate's degree, and bachelor's degree or
 * higher) the population (_002, _009, _016, _023), the employed civilians (_006, _013, _020, _027), and
 * the unemployed civilians (_007, _014, _021, _028). Each count and each median carries its published
 * margin of error; the margin of a sum is the square root of the sum of the squared published margins, and
 * the margin of a share or a ratio follows the ACS General Handbook, chapter 8. The unemployment rate is
 * the unemployed divided by the civilian labor force (employed plus unemployed); the employment rate
 * is the employed divided by the whole population of the group, whether or not they are in the labor force.
 *
 * Checks: all 50 states, DC, and the U.S. row were present (Puerto Rico was dropped, as in the companion
 * reports). In all 52 rows the 22 attainment lines of B15003 add up to the population, and in B23006 the
 * labor force plus those not in it equal each group, the armed forces plus the civilian labor force equal
 * the labor force, the employed plus the unemployed equal the civilian labor force, and the four groups
 * add up to the total. The 51 state and DC rows add up exactly to the U.S. row for every line of B15003
 * and for the B23006 lines used here. No cell is missing or a Census placeholder, and every one of the
 * 51 places has a published median for all five groups.
 *
 * Median household income (B19013) is NOT stored again here: it comes from the mortgage affordability
 * report's STATE_ROWS, so all the reports use the same income figures. The guard below fails the build if
 * that report moves to a different ACS year before this one does.
 *
 * Earnings are medians of everyone 25 and over with earnings, including part-time and part-year workers,
 * so they are lower than a full-time salary. The comparison between degrees is a difference between
 * groups, not what a degree causes: the groups differ in age, field, and who chooses to go.
 *
 * The loan payment and the career total are what-ifs, not measurements: a $40,000 balance at the
 * 2026-27 federal undergraduate rate on the standard 10-year plan, and the earnings difference held for
 * 40 years with no discounting, raises, or tax.
 */

import { REPORT as AFFORDABILITY_REPORT, STATE_ROWS, US_ROW, monthlyPrincipalInterest, pct1, usd0 } from "./mortgage-affordability-by-state";
import { ratio, rss, share, type Ratio, type Share } from "./retirement-income-by-state";
import { correlation, count0, millions } from "./car-ownership-by-state";

export { correlation, count0, millions, pct1, usd0 };
export type { Ratio, Share };

export const REPORT = {
  slug: "education-earnings-by-state",
  path: "/reports/education-earnings-by-state",
  csvPath: "/reports/education-earnings-by-state/data.csv",
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  /** ACS survey year of every figure */
  acsYear: 2025,
  /** Version label of the CSV download. It is part of the download file name. */
  csvVersion: 1,
  /** Years of working life the earnings difference is held for in the what-if. Not discounted, not taxed. */
  careerYears: 40,
  /** What-if student loan balance, dollars (the balance the student loan repayment guide uses) */
  loanBalance: 40_000,
  /** Standard repayment plan, years */
  loanTermYears: 10,
  /** Fixed rate on new undergraduate Direct Loans first disbursed July 1, 2026 to June 30, 2027, percent */
  loanRatePct: 6.52,
} as const;

if (AFFORDABILITY_REPORT.acsYear !== REPORT.acsYear) {
  throw new Error(
    `education-earnings-by-state uses ACS ${REPORT.acsYear} but mortgage-affordability-by-state now uses ACS ` +
      `${AFFORDABILITY_REPORT.acsYear}. Refresh the rows in src/lib/reports/education-earnings-by-state.ts ` +
      `(tables B15003, B20004, B23006) in the same change.`,
  );
}

/** Monthly payment on the what-if loan: standard fixed-rate formula. */
export const LOAN_MONTHLY_PAYMENT = monthlyPrincipalInterest(REPORT.loanBalance, REPORT.loanRatePct, REPORT.loanTermYears);
/** All payments on the what-if loan over its term, dollars. */
export const LOAN_TOTAL_PAID = LOAN_MONTHLY_PAYMENT * REPORT.loanTermYears * 12;
/** Interest part of those payments, dollars. */
export const LOAN_INTEREST = LOAN_TOTAL_PAID - REPORT.loanBalance;

export const REPORT_SOURCES = {
  acsAttainment: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B15003 (educational attainment for the population 25 years and over)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B15003",
  },
  acsEarnings: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B20004 (median earnings by sex by educational attainment, population 25 years and over)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B20004",
  },
  acsEmployment: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B23006 (educational attainment by employment status, population 25 to 64 years)",
    href: "https://data.census.gov/table/ACSDT1Y2025.B23006",
  },
  acsIncome: {
    label: "U.S. Census Bureau, ACS 2025 1-year, table B19013 (median household income), used for the median-income column",
    href: "https://data.census.gov/table/ACSDT1Y2025.B19013",
  },
  acsFile: {
    label: "Census Bureau, 2025 ACS 1-year Summary File, table-based format (released Oct. 29, 2026)",
    href: "https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/",
  },
  acsDefinitions: {
    label: "Census Bureau, 2025 ACS Subject Definitions (Educational Attainment, Earnings, Employment Status)",
    href: "https://www2.census.gov/programs-surveys/acs/tech_docs/subject_definitions/2025_ACSSubjectDefinitions.pdf",
  },
  fsaRates: {
    label: "Federal Student Aid, Partner Announcement GENERAL-26-33 (June 4, 2026): interest rates for Direct Loans first disbursed July 1, 2026 to June 30, 2027",
    href: "https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-04/interest-rates-federal-direct-loans-first-disbursed-between-july-1-2026-and-june-30-2027",
  },
} as const;

/** The five attainment groups, in the order of EducationRow.att, .attMoe, .earn, and .earnMoe. */
export const LEVEL_LABELS = [
  "Less than high school",
  "High school graduate",
  "Some college or associate's degree",
  "Bachelor's degree",
  "Graduate or professional degree",
] as const;

/** The four groups of B23006, in the order of EducationRow.pop2564, .emp, and .unemp. */
export const WORK_GROUP_LABELS = [
  "Less than high school",
  "High school graduate",
  "Some college or associate's degree",
  "Bachelor's degree or higher",
] as const;

export interface EducationRow {
  fips: string;
  abbr: string;
  /** B15003_001: population 25 years and over */
  pop25: number;
  pop25Moe: number;
  /** B15003: people 25 and over in each of the five groups of LEVEL_LABELS */
  att: number[];
  attMoe: number[];
  /** B20004_001: median earnings of all people 25 and over with earnings, dollars */
  earnAll: number;
  earnAllMoe: number;
  /** B20004_002 to _006: median earnings of the people in each of the five groups, dollars */
  earn: number[];
  earnMoe: number[];
  /** B23006: population 25 to 64 in each of the four groups of WORK_GROUP_LABELS */
  pop2564: number[];
  pop2564Moe: number[];
  /** B23006: employed civilians in each group */
  emp: number[];
  empMoe: number[];
  /** B23006: unemployed civilians in each group */
  unemp: number[];
  unempMoe: number[];
}

export const US_EDUCATION_ROW: EducationRow =
{ fips: "00", abbr: "US", pop25: 238379028, pop25Moe: 87954, att: [22321002, 61096726, 65920977, 53224312, 35816011], attMoe: [120484, 203359, 173528, 196679, 159391], earnAll: 55391, earnAllMoe: 115, earn: [34670, 41466, 50003, 71709, 91554], earnMoe: [275, 81, 139, 142, 174], pop2564: [15159559, 42210794, 47828120, 68405537], pop2564Moe: [125196, 180199, 150597, 277368], emp: [8886150, 29534656, 36840272, 58373778], empMoe: [84857, 143162, 128558, 251449], unemp: [708391, 1665953, 1530796, 1595005], unempMoe: [19249, 33780, 25371, 20812] };

const EDUCATION_ROWS: EducationRow[] = [
  { fips: "01", abbr: "AL", pop25: 3577289, pop25Moe: 8061, att: [373199, 1035339, 1057387, 670405, 440959], attMoe: [12652, 21368, 19080, 17374, 13196], earnAll: 49182, earnAllMoe: 959, earn: [31872, 37616, 45430, 62369, 75333], earnMoe: [1293, 1506, 947, 1713, 2167], pop2564: [257737, 696209, 779976, 827732], pop2564Moe: [11156, 20369, 16050, 17637], emp: [129079, 458144, 586794, 686600], empMoe: [7584, 16580, 13174, 15998], unemp: [10449, 28305, 22316, 15548], unempMoe: [2690, 4380, 3356, 2874] },
  { fips: "02", abbr: "AK", pop25: 498265, pop25Moe: 2653, att: [29487, 137392, 167213, 97746, 66427], attMoe: [3144, 6812, 7427, 5204, 5047], earnAll: 57780, earnAllMoe: 2769, earn: [38768, 41100, 54480, 76713, 87331], earnMoe: [3141, 1123, 3319, 2342, 6958], pop2564: [22012, 106089, 126083, 127235], pop2564Moe: [2823, 5494, 6180, 5936], emp: [11539, 70366, 93176, 103047], empMoe: [2330, 4809, 5791, 5300], unemp: [1320, 5875, 4187, 1352], unempMoe: [552, 1187, 1030, 651] },
  { fips: "04", abbr: "AZ", pop25: 5294343, pop25Moe: 4055, att: [503086, 1287597, 1689101, 1104661, 709898], attMoe: [17237, 23801, 27552, 18346, 16616], earnAll: 53788, earnAllMoe: 877, earn: [35068, 42006, 50321, 70092, 86833], earnMoe: [2214, 614, 621, 1470, 2549], pop2564: [353863, 899832, 1162794, 1305920], pop2564Moe: [14372, 15973, 22862, 20026], emp: [201282, 627158, 872050, 1089199], empMoe: [10786, 14883, 20695, 18493], unemp: [12352, 35727, 41811, 26483], unempMoe: [2756, 4311, 4506, 3520] },
  { fips: "05", abbr: "AR", pop25: 2130344, pop25Moe: 7057, att: [197999, 689965, 628574, 372085, 241721], attMoe: [9164, 13807, 14639, 10648, 10063], earnAll: 46773, earnAllMoe: 554, earn: [32028, 39416, 42011, 61954, 70448], earnMoe: [1506, 1490, 684, 1838, 2437], pop2564: [131837, 475909, 465975, 462533], pop2564Moe: [7660, 10375, 12730, 12503], emp: [71957, 318629, 344226, 393211], empMoe: [5837, 9600, 12309, 11428], unemp: [4892, 12929, 11442, 6452], unempMoe: [1838, 2348, 2218, 1300] },
  { fips: "06", abbr: "CA", pop25: 27515466, pop25Moe: 7046, att: [3798524, 5625404, 7415765, 6456242, 4219531], attMoe: [42903, 56137, 56804, 42698, 42076], earnAll: 60209, earnAllMoe: 172, earn: [35293, 42473, 51680, 81307, 111140], earnMoe: [362, 490, 241, 358, 776], pop2564: [2610143, 4258050, 5418152, 8322542], pop2564Moe: [36019, 44871, 41378, 47514], emp: [1606730, 2959028, 4086801, 6950574], empMoe: [30283, 36310, 36999, 43094], unemp: [133548, 208988, 224252, 284808], unempMoe: [9395, 10323, 9834, 10843] },
  { fips: "08", abbr: "CO", pop25: 4248410, pop25Moe: 6119, att: [270433, 833910, 1141495, 1219961, 782611], attMoe: [12225, 18806, 21732, 17479, 17741], earnAll: 64210, earnAllMoe: 1239, earn: [41652, 47309, 52326, 79205, 93610], earnMoe: [1771, 1333, 677, 2631, 2920], pop2564: [205957, 615254, 838128, 1561191], pop2564Moe: [10885, 16376, 17209, 20408], emp: [130543, 433040, 656541, 1340626], empMoe: [9343, 12883, 15424, 21046], unemp: [7043, 22537, 26466, 36054], unempMoe: [2328, 3569, 3407, 3247] },
  { fips: "09", abbr: "CT", pop25: 2624785, pop25Moe: 3383, att: [201268, 664006, 615315, 623960, 520236], attMoe: [10694, 18305, 15734, 15476, 12349], earnAll: 64794, earnAllMoe: 1703, earn: [34232, 46816, 53574, 81785, 99811], earnMoe: [3638, 1328, 2167, 1406, 1911], pop2564: [127069, 446205, 431154, 865804], pop2564Moe: [8801, 15022, 14125, 15678], emp: [66710, 331228, 339934, 746524], empMoe: [6577, 12389, 13277, 15486], unemp: [12534, 19707, 17302, 23986], unempMoe: [2910, 3062, 3367, 3451] },
  { fips: "10", abbr: "DE", pop25: 758635, pop25Moe: 2138, att: [51724, 211172, 199854, 163442, 132443], attMoe: [5274, 9587, 9882, 7633, 7268], earnAll: 60122, earnAllMoe: 1448, earn: [36101, 45394, 55444, 75493, 90543], earnMoe: [6291, 2615, 4044, 4836, 4535], pop2564: [36293, 137103, 134585, 208806], pop2564Moe: [4853, 7063, 7189, 7288], emp: [21952, 101640, 105168, 176541], empMoe: [3847, 6223, 6775, 7037], unemp: [245, 6217, 3385, 4440], unempMoe: [211, 2289, 1529, 1447] },
  { fips: "11", abbr: "DC", pop25: 500772, pop25Moe: 583, att: [36183, 76016, 63341, 131659, 193573], attMoe: [5357, 7575, 6054, 6949, 8530], earnAll: 91193, earnAllMoe: 2330, earn: [34863, 49845, 49755, 93573, 122500], earnMoe: [5219, 14192, 4939, 7203, 2790], pop2564: [26671, 56386, 44609, 278723], pop2564Moe: [4970, 6073, 5389, 6760], emp: [12230, 27950, 29362, 250010], empMoe: [2887, 5013, 4268, 6655], unemp: [1435, 6770, 5537, 7839], unempMoe: [953, 2617, 2324, 1622] },
  { fips: "12", abbr: "FL", pop25: 17099964, pop25Moe: 9524, att: [1492559, 4446879, 4888312, 3834049, 2438165], attMoe: [30443, 47100, 51830, 41267, 34787], earnAll: 50586, earnAllMoe: 184, earn: [32797, 39451, 47106, 62154, 81028], earnMoe: [1419, 629, 425, 443, 754], pop2564: [961779, 2968238, 3335642, 4483173], pop2564Moe: [26527, 36832, 39010, 43717], emp: [588229, 2140085, 2585842, 3750412], empMoe: [21095, 30167, 36967, 39297], unemp: [43182, 96305, 88399, 88876], unempMoe: [5647, 8296, 8101, 6854] },
  { fips: "13", abbr: "GA", pop25: 7721773, pop25Moe: 13061, att: [715707, 2085106, 2119901, 1658998, 1142061], attMoe: [19380, 31241, 30356, 26258, 24914], earnAll: 52410, earnAllMoe: 366, earn: [34657, 40514, 46687, 70770, 85598], earnMoe: [1265, 476, 759, 726, 1631], pop2564: [498269, 1499779, 1605877, 2229530], pop2564Moe: [15531, 24240, 23271, 27343], emp: [283582, 1038427, 1220393, 1899255], empMoe: [10370, 24109, 23565, 24698], unemp: [17826, 50213, 57302, 50423], unempMoe: [3164, 5052, 6520, 4781] },
  { fips: "15", abbr: "HI", pop25: 1036101, pop25Moe: 2478, att: [64377, 261924, 306697, 253415, 149688], attMoe: [5081, 8878, 9615, 8143, 6785], earnAll: 56563, earnAllMoe: 1089, earn: [33245, 46170, 52199, 63624, 91367], earnMoe: [3351, 1408, 868, 4435, 2413], pop2564: [37821, 176266, 211519, 285587], pop2564Moe: [4421, 6773, 7148, 8448], emp: [21359, 122873, 157751, 233979], empMoe: [3413, 5620, 6421, 7626], unemp: [1228, 5280, 4285, 3724], unempMoe: [672, 1253, 1168, 748] },
  { fips: "16", abbr: "ID", pop25: 1356326, pop25Moe: 3808, att: [99741, 357839, 449000, 296310, 153436], attMoe: [6547, 11255, 11297, 10011, 7234], earnAll: 52080, earnAllMoe: 462, earn: [38421, 43433, 46923, 65236, 82452], earnMoe: [2499, 1860, 1424, 3291, 4575], pop2564: [74344, 253236, 309665, 336540], pop2564Moe: [5988, 9770, 7558, 8723], emp: [49768, 186768, 237163, 281027], empMoe: [4383, 8218, 7314, 8329], unemp: [648, 6034, 5456, 3891], unempMoe: [321, 1312, 1407, 1052] },
  { fips: "17", abbr: "IL", pop25: 8926823, pop25Moe: 5802, att: [741888, 2222895, 2471147, 2058151, 1432742], attMoe: [18919, 35054, 33505, 29759, 23166], earnAll: 58108, earnAllMoe: 973, earn: [35125, 41650, 50082, 76137, 90940], earnMoe: [940, 376, 575, 759, 779], pop2564: [498237, 1506979, 1798186, 2742171], pop2564Moe: [16014, 31615, 27146, 30312], emp: [298834, 1035147, 1390509, 2380704], empMoe: [11831, 23230, 24066, 29933], unemp: [26892, 75907, 70335, 67740], unempMoe: [4042, 7191, 5189, 5155] },
  { fips: "18", abbr: "IN", pop25: 4716302, pop25Moe: 6659, att: [416027, 1516041, 1334566, 923253, 526415], attMoe: [13998, 20243, 20768, 16920, 13849], earnAll: 51350, earnAllMoe: 299, earn: [36837, 41899, 48083, 65175, 80560], earnMoe: [1484, 527, 1073, 1519, 1651], pop2564: [296220, 1006128, 993744, 1130230], pop2564Moe: [10633, 17808, 17891, 19126], emp: [175226, 714861, 789187, 994158], empMoe: [9022, 15757, 17028, 17141], unemp: [11547, 39776, 22701, 17091], unempMoe: [2654, 4416, 2786, 2707] },
  { fips: "19", abbr: "IA", pop25: 2201628, pop25Moe: 5811, att: [138090, 636721, 709483, 471914, 245420], attMoe: [7795, 12162, 13763, 11481, 8698], earnAll: 52269, earnAllMoe: 402, earn: [40751, 41431, 50277, 63983, 76978], earnMoe: [1548, 792, 540, 2213, 1918], pop2564: [96194, 392649, 517767, 547334], pop2564Moe: [6081, 9414, 11613, 12893], emp: [61287, 292124, 426781, 486733], empMoe: [4720, 8379, 10597, 11705], unemp: [5450, 13460, 11358, 6920], unempMoe: [1775, 2261, 1893, 1237] },
  { fips: "20", abbr: "KS", pop25: 2004543, pop25Moe: 5304, att: [146907, 504211, 618349, 458288, 276788], attMoe: [8584, 12710, 13617, 11130, 9967], earnAll: 51459, earnAllMoe: 455, earn: [35967, 40840, 46704, 65443, 75154], earnMoe: [1567, 623, 941, 1730, 2234], pop2564: [108109, 337577, 442560, 553221], pop2564Moe: [7704, 11406, 11413, 12556], emp: [70791, 240242, 350835, 481674], empMoe: [6250, 9520, 11689, 11759], unemp: [4887, 10677, 12668, 6012], unempMoe: [1313, 2180, 2425, 1268] },
  { fips: "21", abbr: "KY", pop25: 3170414, pop25Moe: 6502, att: [312393, 1037457, 910289, 526238, 384037], attMoe: [11327, 16937, 16418, 13008, 12033], earnAll: 49846, earnAllMoe: 845, earn: [29845, 39367, 45805, 65089, 72179], earnMoe: [1697, 1480, 798, 1925, 1501], pop2564: [194232, 710304, 686247, 708347], pop2564Moe: [8515, 14678, 12811, 16189], emp: [83932, 456552, 509713, 601240], empMoe: [6225, 13474, 11228, 15532], unemp: [8155, 26978, 19879, 13293], unempMoe: [2028, 3863, 2805, 2659] },
  { fips: "22", abbr: "LA", pop25: 3149565, pop25Moe: 7734, att: [369155, 1015626, 873110, 564914, 326760], attMoe: [13081, 20544, 19277, 12728, 12003], earnAll: 48993, earnAllMoe: 1307, earn: [31500, 39659, 42877, 60704, 72437], earnMoe: [1193, 1874, 1508, 1038, 3034], pop2564: [251724, 701218, 649517, 668766], pop2564Moe: [11658, 17378, 16965, 17116], emp: [125100, 465342, 494058, 570811], empMoe: [7619, 15164, 15437, 15709], unemp: [10548, 22584, 20086, 12421], unempMoe: [2286, 3348, 3645, 2602] },
  { fips: "23", abbr: "ME", pop25: 1062593, pop25Moe: 2791, att: [52917, 296786, 302775, 253013, 157102], attMoe: [4054, 8493, 9856, 9037, 7133], earnAll: 54186, earnAllMoe: 1486, earn: [33559, 44413, 51208, 62723, 77697], earnMoe: [7174, 1744, 951, 2392, 3993], pop2564: [29895, 188240, 213502, 281560], pop2564Moe: [3301, 7308, 7451, 7571], emp: [16456, 130834, 168868, 243919], empMoe: [2529, 6949, 7034, 7462], unemp: [375, 5844, 5413, 4335], unempMoe: [320, 1454, 1387, 1144] },
  { fips: "24", abbr: "MD", pop25: 4382449, pop25Moe: 5759, att: [353442, 1031071, 1005298, 1036383, 956255], attMoe: [15596, 20277, 21638, 19616, 18758], earnAll: 68633, earnAllMoe: 1303, earn: [38833, 46522, 56598, 82068, 106167], earnMoe: [3566, 1419, 1743, 996, 2695], pop2564: [249193, 704600, 741221, 1532623], pop2564Moe: [13090, 15754, 16928, 18747], emp: [161497, 507861, 583605, 1336255], empMoe: [11149, 13870, 15431, 19666], unemp: [10164, 35052, 23160, 35340], unempMoe: [2660, 4680, 3642, 3218] },
  { fips: "25", abbr: "MA", pop25: 5121941, pop25Moe: 5227, att: [397582, 1134485, 1068239, 1331569, 1190066], attMoe: [15303, 22994, 19666, 23620, 20032], earnAll: 70351, earnAllMoe: 421, earn: [41240, 49781, 53249, 81916, 100982], earnMoe: [1271, 1744, 1890, 894, 527], pop2564: [257370, 763268, 732809, 1946178], pop2564Moe: [14950, 18513, 17273, 25178], emp: [141297, 563884, 573538, 1690118], empMoe: [11448, 15355, 15871, 25077], unemp: [12421, 34221, 28962, 57982], unempMoe: [2776, 4141, 3416, 4646] },
  { fips: "26", abbr: "MI", pop25: 7145274, pop25Moe: 6556, att: [521545, 1942843, 2261212, 1447445, 972229], attMoe: [14540, 22559, 27881, 18238, 17315], earnAll: 52095, earnAllMoe: 259, earn: [32885, 40403, 47005, 69425, 86122], earnMoe: [1246, 370, 582, 1895, 1481], pop2564: [360343, 1267297, 1598935, 1840959], pop2564Moe: [13231, 20224, 22159, 21319], emp: [178817, 846505, 1217045, 1580933], empMoe: [7925, 17921, 21793, 19977], unemp: [21568, 55085, 56903, 38828], unempMoe: [3482, 4843, 5157, 3600] },
  { fips: "27", abbr: "MN", pop25: 4028392, pop25Moe: 5416, att: [214736, 943576, 1226537, 1058095, 585448], attMoe: [9520, 15020, 18079, 14555, 13248], earnAll: 61125, earnAllMoe: 328, earn: [38678, 45042, 54540, 74444, 89714], earnMoe: [2240, 850, 1161, 1368, 2152], pop2564: [150417, 592637, 892337, 1277963], pop2564Moe: [8816, 11612, 15644, 16469], emp: [96544, 433573, 735596, 1131682], empMoe: [8036, 10977, 14227, 14303], unemp: [6039, 21749, 28200, 24793], unempMoe: [1514, 3246, 3876, 3621] },
  { fips: "28", abbr: "MS", pop25: 2017605, pop25Moe: 6945, att: [236545, 583744, 653998, 332148, 211170], attMoe: [9682, 14332, 14653, 8442, 9817], earnAll: 42741, earnAllMoe: 884, earn: [30767, 36134, 40958, 52279, 66370], earnMoe: [1736, 1131, 616, 2102, 2560], pop2564: [147899, 407526, 488900, 396500], pop2564Moe: [7208, 11540, 11863, 10938], emp: [74605, 260463, 366646, 325286], empMoe: [5855, 10032, 11523, 10205], unemp: [7211, 15328, 16922, 7362], unempMoe: [1739, 3154, 3294, 1932] },
  { fips: "29", abbr: "MO", pop25: 4333038, pop25Moe: 7820, att: [330044, 1269486, 1273853, 878791, 580864], attMoe: [10280, 19106, 20015, 15650, 13745], earnAll: 51534, earnAllMoe: 344, earn: [35814, 41495, 48323, 63816, 78442], earnMoe: [1124, 533, 1267, 2575, 2928], pop2564: [219685, 844317, 917402, 1119324], pop2564Moe: [9379, 17822, 18336, 17622], emp: [116104, 593588, 724807, 967878], empMoe: [6713, 14595, 16866, 17000], unemp: [8624, 23927, 20712, 16699], unempMoe: [1787, 3161, 3751, 2347] },
  { fips: "30", abbr: "MT", pop25: 816162, pop25Moe: 3143, att: [44206, 220706, 255566, 189858, 105826], attMoe: [4302, 7216, 8160, 8096, 5975], earnAll: 50459, earnAllMoe: 781, earn: [31904, 39320, 46139, 60425, 74727], earnMoe: [3103, 2690, 1863, 1902, 3252], pop2564: [32442, 140999, 175652, 210404], pop2564Moe: [3772, 6435, 6774, 8210], emp: [18626, 100313, 133925, 180607], empMoe: [3199, 5696, 6466, 7546], unemp: [940, 2736, 3967, 2690], unempMoe: [484, 633, 1199, 717] },
  { fips: "31", abbr: "NE", pop25: 1343620, pop25Moe: 4049, att: [90880, 342226, 423924, 303930, 182660], attMoe: [5977, 10025, 10744, 8432, 7432], earnAll: 53901, earnAllMoe: 1230, earn: [37839, 41721, 51036, 65913, 78472], earnMoe: [2877, 803, 786, 1846, 2408], pop2564: [69794, 216183, 307684, 379016], pop2564Moe: [4601, 7890, 9225, 7778], emp: [45158, 164487, 259778, 334549], empMoe: [4010, 7411, 8374, 7326], unemp: [6233, 5065, 3863, 3580], unempMoe: [1884, 1289, 1250, 948] },
  { fips: "32", abbr: "NV", pop25: 2335075, pop25Moe: 3205, att: [246372, 670822, 739726, 434213, 243942], attMoe: [11911, 18513, 18271, 14845, 9974], earnAll: 50951, earnAllMoe: 555, earn: [40628, 42173, 48585, 62986, 86337], earnMoe: [1106, 938, 2237, 2888, 4857], pop2564: [179356, 506548, 538014, 509527], pop2564Moe: [9531, 14606, 16056, 14056], emp: [118507, 370156, 406555, 420703], empMoe: [8954, 14228, 13882, 12769], unemp: [10023, 22499, 20958, 13961], unempMoe: [2875, 3687, 3855, 2443] },
  { fips: "33", abbr: "NH", pop25: 1050196, pop25Moe: 3592, att: [53041, 281255, 279578, 251646, 184676], attMoe: [4560, 8751, 9353, 7829, 7916], earnAll: 65081, earnAllMoe: 1634, earn: [44209, 51714, 54697, 75511, 91558], earnMoe: [7139, 1269, 2766, 2455, 1622], pop2564: [32980, 187286, 189567, 314165], pop2564Moe: [3997, 7885, 7065, 8395], emp: [21406, 139939, 152447, 278397], empMoe: [2809, 6635, 6477, 8238], unemp: [1425, 3843, 3206, 4807], unempMoe: [872, 1563, 1185, 1419] },
  { fips: "34", abbr: "NJ", pop25: 6729554, pop25Moe: 4185, att: [576205, 1660983, 1460999, 1766165, 1265202], attMoe: [17333, 24557, 28006, 20938, 22068], earnAll: 65096, earnAllMoe: 763, earn: [36301, 42857, 52430, 81055, 102129], earnMoe: [1114, 1521, 1165, 782, 691], pop2564: [373769, 1131551, 1070299, 2382682], pop2564Moe: [12330, 19044, 20052, 23077], emp: [241786, 811185, 856551, 2062135], empMoe: [11651, 17220, 19942, 20922], unemp: [17960, 55366, 41579, 61729], unempMoe: [2972, 5537, 4617, 5554] },
  { fips: "35", abbr: "NM", pop25: 1482277, pop25Moe: 4584, att: [169335, 389416, 458537, 257037, 207952], attMoe: [9654, 14193, 14178, 10024, 8427], earnAll: 47799, earnAllMoe: 1814, earn: [32153, 38003, 42493, 61598, 83833], earnMoe: [1689, 2948, 1808, 2030, 3054], pop2564: [115391, 279206, 321242, 314021], pop2564Moe: [8636, 11289, 10732, 11163], emp: [67216, 181016, 227569, 260243], empMoe: [7635, 8598, 10514, 10229], unemp: [4097, 11580, 9785, 6386], unempMoe: [1208, 2203, 2033, 1557] },
  { fips: "36", abbr: "NY", pop25: 14276217, pop25Moe: 6178, att: [1597291, 3402385, 3278961, 3325432, 2672148], attMoe: [31467, 37428, 35007, 36222, 31016], earnAll: 60427, earnAllMoe: 254, earn: [32067, 41218, 50219, 80262, 96389], earnMoe: [519, 363, 321, 550, 1102], pop2564: [1032982, 2299455, 2376882, 4701150], pop2564Moe: [25866, 35234, 31896, 35713], emp: [589635, 1565050, 1809997, 4043998], empMoe: [21418, 28120, 29175, 37249], unemp: [54502, 101191, 100271, 137464], unempMoe: [5772, 6781, 7238, 8552] },
  { fips: "37", abbr: "NC", pop25: 7789017, pop25Moe: 12088, att: [680350, 1867276, 2277127, 1812670, 1151594], attMoe: [19510, 30938, 31507, 29069, 20202], earnAll: 52099, earnAllMoe: 285, earn: [33415, 40291, 46415, 66534, 84089], earnMoe: [1220, 463, 608, 1012, 2658], pop2564: [461840, 1258874, 1654202, 2281691], pop2564Moe: [14054, 26526, 28953, 29267], emp: [258579, 878349, 1248977, 1925682], empMoe: [10333, 22250, 26781, 28130], unemp: [19474, 47740, 40716, 43963], unempMoe: [3382, 5936, 4852, 4298] },
  { fips: "38", abbr: "ND", pop25: 537186, pop25Moe: 4296, att: [30935, 135398, 186677, 127936, 56240], attMoe: [3167, 7029, 7368, 5706, 4268], earnAll: 55738, earnAllMoe: 1401, earn: [34029, 45990, 51970, 66394, 80820], earnMoe: [4743, 2638, 884, 2300, 4750], pop2564: [19649, 91749, 136271, 144758], pop2564Moe: [2912, 5850, 6280, 6371], emp: [11972, 74330, 110850, 128459], empMoe: [2062, 5700, 5091, 6055], unemp: [642, 1099, 1337, 1338], unempMoe: [574, 609, 720, 648] },
  { fips: "39", abbr: "OH", pop25: 8312926, pop25Moe: 9489, att: [605914, 2647466, 2357395, 1618458, 1083693], attMoe: [17402, 27283, 28582, 20535, 19427], earnAll: 52143, earnAllMoe: 260, earn: [32584, 40957, 48798, 68856, 85293], earnMoe: [1471, 348, 873, 1372, 1711], pop2564: [400559, 1727512, 1704167, 2075362], pop2564Moe: [14650, 22824, 22210, 23484], emp: [206761, 1221817, 1346635, 1813419], empMoe: [11472, 16663, 21064, 22484], unemp: [21205, 60482, 43712, 32436], unempMoe: [3712, 5993, 4334, 4208] },
  { fips: "40", abbr: "OK", pop25: 2750121, pop25Moe: 3649, att: [261147, 852667, 848083, 499580, 288644], attMoe: [8474, 12727, 14130, 9976, 8255], earnAll: 47364, earnAllMoe: 509, earn: [32274, 38511, 45245, 61436, 76573], earnMoe: [1448, 1261, 772, 814, 3238], pop2564: [191938, 612983, 622263, 582049], pop2564Moe: [7151, 10826, 12055, 10372], emp: [104320, 415778, 461641, 489575], empMoe: [4700, 9738, 9579, 9765], unemp: [8810, 19145, 14259, 10801], unempMoe: [1472, 2244, 1498, 1807] },
  { fips: "41", abbr: "OR", pop25: 3099790, pop25Moe: 4701, att: [242019, 719406, 1003228, 686895, 448242], attMoe: [11394, 17040, 18681, 15160, 12493], earnAll: 56194, earnAllMoe: 809, earn: [35782, 43221, 51746, 71747, 90926], earnMoe: [1633, 1485, 840, 1168, 1364], pop2564: [183345, 505330, 693180, 823115], pop2564Moe: [9613, 13650, 14344, 14607], emp: [111099, 352198, 524757, 699464], empMoe: [7377, 11866, 13451, 14382], unemp: [11450, 20612, 25485, 21625], unempMoe: [2519, 3118, 3936, 3298] },
  { fips: "42", abbr: "PA", pop25: 9321368, pop25Moe: 5443, att: [707373, 2930887, 2222488, 2040247, 1420373], attMoe: [18862, 30078, 28704, 27635, 24630], earnAll: 55933, earnAllMoe: 374, earn: [35351, 41417, 50545, 71449, 86672], earnMoe: [1623, 382, 404, 639, 1229], pop2564: [452784, 1829772, 1583104, 2651138], pop2564Moe: [15526, 25484, 19798, 29024], emp: [247866, 1286329, 1254460, 2327111], empMoe: [11556, 24973, 20582, 26466], unemp: [24122, 68993, 51340, 53687], unempMoe: [4137, 5947, 5559, 4436] },
  { fips: "44", abbr: "RI", pop25: 808163, pop25Moe: 3051, att: [82062, 210583, 192844, 188143, 134531], attMoe: [7189, 9929, 9268, 7865, 7851], earnAll: 60269, earnAllMoe: 2233, earn: [41833, 46569, 51577, 73939, 87317], earnMoe: [1865, 2740, 1864, 3690, 5551], pop2564: [54556, 141347, 139754, 236785], pop2564Moe: [5411, 7439, 7465, 7996], emp: [29386, 98555, 107248, 210781], empMoe: [4348, 6119, 7667, 8699], unemp: [3135, 6714, 4603, 4100], unempMoe: [1448, 2325, 1559, 1247] },
  { fips: "45", abbr: "SC", pop25: 3929664, pop25Moe: 8177, att: [359432, 1043165, 1172977, 847286, 506804], attMoe: [14537, 21051, 20965, 19448, 15471], earnAll: 50498, earnAllMoe: 393, earn: [30648, 39294, 45521, 62016, 75877], earnMoe: [1270, 1052, 1170, 862, 1576], pop2564: [237262, 690372, 836959, 991733], pop2564Moe: [13369, 18362, 17891, 18994], emp: [127873, 476293, 632128, 827309], empMoe: [9377, 15931, 17288, 18703], unemp: [14460, 29052, 21413, 18523], unempMoe: [3093, 3529, 3362, 3250] },
  { fips: "46", abbr: "SD", pop25: 630222, pop25Moe: 3897, att: [39451, 180592, 202122, 140063, 67994], attMoe: [3818, 6706, 8320, 5918, 4389], earnAll: 51888, earnAllMoe: 771, earn: [33589, 41529, 50551, 61498, 74103], earnMoe: [4469, 1100, 1075, 1317, 3446], pop2564: [29088, 114671, 148655, 154945], pop2564Moe: [3125, 5497, 6409, 5853], emp: [16714, 85215, 123562, 136417], empMoe: [2638, 4623, 5858, 5734], unemp: [1240, 2626, 2227, 2523], unempMoe: [743, 1111, 769, 1188] },
  { fips: "47", abbr: "TN", pop25: 5074198, pop25Moe: 8502, att: [454531, 1523805, 1432045, 1037090, 626727], attMoe: [15574, 24576, 24570, 22885, 16886], earnAll: 51144, earnAllMoe: 339, earn: [32491, 40397, 46589, 66572, 80532], earnMoe: [1534, 477, 914, 1159, 1160], pop2564: [293585, 1069261, 1053556, 1296036], pop2564Moe: [13747, 19098, 20096, 23367], emp: [147249, 748159, 812514, 1114948], empMoe: [9763, 19653, 20117, 20687], unemp: [11074, 36101, 24086, 18531], unempMoe: [1934, 4159, 3109, 3215] },
  { fips: "48", abbr: "TX", pop25: 21021859, pop25Moe: 13566, att: [2569828, 5117656, 5862871, 4666309, 2805195], attMoe: [41814, 57548, 60340, 44631, 38974], earnAll: 52197, earnAllMoe: 177, earn: [31753, 39829, 48742, 69421, 91197], earnMoe: [396, 607, 641, 1223, 689], pop2564: [1814042, 3916869, 4525774, 6038746], pop2564Moe: [35625, 53649, 51647, 49822], emp: [1139475, 2744626, 3479911, 5083336], empMoe: [29942, 43913, 43917, 46858], unemp: [73955, 164202, 154889, 157446], unempMoe: [7228, 10999, 8756, 10063] },
  { fips: "49", abbr: "UT", pop25: 2190247, pop25Moe: 5383, att: [143075, 477668, 712741, 540382, 316381], attMoe: [8562, 13102, 15708, 12609, 9791], earnAll: 58546, earnAllMoe: 1461, earn: [41190, 46340, 50278, 70402, 97332], earnMoe: [1183, 1146, 740, 1406, 2942], pop2564: [116084, 372215, 545428, 697144], pop2564Moe: [7735, 10743, 9624, 12114], emp: [79185, 281631, 420603, 590513], empMoe: [7187, 9776, 9759, 10659], unemp: [4130, 10062, 14385, 13608], unempMoe: [1482, 2029, 2234, 2226] },
  { fips: "50", abbr: "VT", pop25: 479042, pop25Moe: 2390, att: [21908, 127562, 116224, 117213, 96135], attMoe: [2346, 5873, 5706, 4854, 5335], earnAll: 56777, earnAllMoe: 1944, earn: [31363, 46406, 51932, 62153, 74563], earnMoe: [3926, 1395, 1352, 4815, 3993], pop2564: [13616, 83516, 76130, 150474], pop2564Moe: [1751, 5250, 4021, 5906], emp: [7185, 62200, 61802, 133580], empMoe: [1370, 4582, 3951, 5623], unemp: [365, 2629, 905, 2501], unempMoe: [273, 1030, 483, 861] },
  { fips: "51", abbr: "VA", pop25: 6205413, pop25Moe: 10811, att: [460098, 1393718, 1577264, 1525604, 1248729], attMoe: [14406, 24147, 23651, 22702, 19297], earnAll: 62050, earnAllMoe: 368, earn: [35834, 41997, 51661, 78511, 102282], earnMoe: [1149, 535, 520, 2091, 1271], pop2564: [287165, 967708, 1155594, 2149764], pop2564Moe: [12651, 20034, 21683, 24672], emp: [174642, 672463, 877497, 1826853], empMoe: [10107, 18491, 19659, 22767], unemp: [7877, 31378, 31659, 44507], unempMoe: [2388, 4009, 4031, 4472] },
  { fips: "53", abbr: "WA", pop25: 5692600, pop25Moe: 5497, att: [417838, 1245563, 1670381, 1405445, 953373], attMoe: [15467, 24908, 26991, 21402, 18951], earnAll: 65778, earnAllMoe: 637, earn: [38924, 47539, 56259, 85226, 108357], earnMoe: [2125, 1320, 993, 1607, 3346], pop2564: [308253, 903987, 1190233, 1828776], pop2564Moe: [13658, 21177, 19258, 21670], emp: [192075, 638271, 895044, 1529417], empMoe: [10205, 17026, 16254, 19563], unemp: [18361, 39715, 40827, 56837], unempMoe: [3612, 4259, 4672, 4478] },
  { fips: "54", abbr: "WV", pop25: 1268675, pop25Moe: 4277, att: [122832, 507959, 324642, 187160, 126082], attMoe: [6830, 11973, 10192, 8077, 5864], earnAll: 47410, earnAllMoe: 1618, earn: [28479, 38973, 44432, 60677, 78395], earnMoe: [3389, 1833, 2510, 1638, 4465], pop2564: [73655, 328802, 236511, 230919], pop2564Moe: [5317, 8636, 8187, 8387], emp: [28338, 203577, 169977, 192720], empMoe: [3395, 8334, 7522, 7622], unemp: [4940, 12120, 4949, 3922], unempMoe: [1532, 2407, 1348, 1184] },
  { fips: "55", abbr: "WI", pop25: 4200864, pop25Moe: 6823, att: [258121, 1190353, 1272004, 947202, 533184], attMoe: [9889, 17092, 18852, 16473, 12384], earnAll: 55596, earnAllMoe: 458, earn: [37147, 43480, 51418, 70037, 81682], earnMoe: [2114, 946, 375, 1075, 1030], pop2564: [167760, 748049, 909992, 1124423], pop2564Moe: [7985, 13581, 15623, 17330], emp: [98249, 552812, 742891, 988527], empMoe: [6651, 12404, 14176, 16426], unemp: [6320, 23618, 17488, 14435], unempMoe: [1774, 2468, 2425, 2135] },
  { fips: "56", abbr: "WY", pop25: 411532, pop25Moe: 3461, att: [21200, 109718, 141762, 85213, 53639], attMoe: [3220, 6025, 7156, 5314, 4104], earnAll: 53617, earnAllMoe: 3173, earn: [34294, 46868, 47461, 60936, 77447], earnMoe: [11082, 4244, 3226, 1956, 8109], pop2564: [14351, 75253, 99721, 96222], pop2564Moe: [2604, 4923, 6078, 5498], emp: [7398, 53595, 76564, 82639], empMoe: [1877, 4342, 5125, 5262], unemp: [1068, 1910, 3448, 913], unempMoe: [690, 717, 1383, 514] },
];

export interface EducationResult extends EducationRow {
  name: string;
  /** 1 = the largest dollar premium of a bachelor's degree over a high school diploma */
  rank: number;
  /** B19013 median household income */
  income: number;
  /** people 25 and over in each of the five groups, as a share of the population 25 and over */
  attShares: Share[];
  /** bachelor's degree or higher, as a share of the population 25 and over */
  baPlus: Share;
  /** median earnings of bachelor's degree holders minus median earnings of high school graduates, dollars a year */
  premium: Ratio;
  /** median earnings of bachelor's degree holders divided by that of high school graduates */
  premiumRatio: Ratio;
  /** median earnings with a graduate or professional degree minus those with a bachelor's degree, dollars a year */
  gradPremium: Ratio;
  /** the bachelor's premium held for the report's career years, no discounting, dollars */
  careerPremium: Ratio;
  /** unemployed divided by the civilian labor force, in each of the four B23006 groups */
  unempRate: Share[];
  /** employed civilians divided by the population 25 to 64, in each of the four B23006 groups */
  empRate: Share[];
  /** what-if loan payments (a year) as a share of the median earnings of bachelor's degree holders */
  loanShare: Share;
  /** years of the bachelor's premium that equal all payments on the what-if loan */
  loanYears: Ratio;
}

function compute(row: EducationRow, name: string, income: number): Omit<EducationResult, "rank"> {
  // Positions in LEVEL_LABELS: 1 = high school graduate, 3 = bachelor's degree, 4 = graduate or professional degree
  const hs = 1;
  const ba = 3;
  const gr = 4;
  const premiumValue = row.earn[ba] - row.earn[hs];
  const premiumMoe = rss([row.earnMoe[ba], row.earnMoe[hs]]);
  const loanYearly = LOAN_MONTHLY_PAYMENT * 12;
  const loanPct = (loanYearly / row.earn[ba]) * 100;
  const low = Math.max(1, premiumValue - premiumMoe);
  const high = premiumValue + premiumMoe;
  return {
    ...row,
    name,
    income,
    attShares: row.att.map((n, i) => share(n, row.attMoe[i], row.pop25, row.pop25Moe)),
    baPlus: share(row.att[ba] + row.att[gr], rss([row.attMoe[ba], row.attMoe[gr]]), row.pop25, row.pop25Moe),
    premium: { value: premiumValue, moe: premiumMoe },
    premiumRatio: ratio(row.earn[ba], row.earnMoe[ba], row.earn[hs], row.earnMoe[hs]),
    gradPremium: { value: row.earn[gr] - row.earn[ba], moe: rss([row.earnMoe[gr], row.earnMoe[ba]]) },
    careerPremium: { value: premiumValue * REPORT.careerYears, moe: premiumMoe * REPORT.careerYears },
    unempRate: row.unemp.map((u, i) => {
      const lf = row.emp[i] + u;
      return share(u, row.unempMoe[i], lf, rss([row.empMoe[i], row.unempMoe[i]]));
    }),
    empRate: row.emp.map((e, i) => share(e, row.empMoe[i], row.pop2564[i], row.pop2564Moe[i])),
    loanShare: { pct: loanPct, moe: (loanPct * row.earnMoe[ba]) / row.earn[ba] },
    loanYears: {
      value: LOAN_TOTAL_PAID / premiumValue,
      moe: (LOAN_TOTAL_PAID / low - LOAN_TOTAL_PAID / high) / 2,
    },
  };
}

/** All 50 states and DC, ranked from the largest to the smallest dollar premium of a bachelor's degree over a high school diploma. */
export const STATE_RESULTS: EducationResult[] = EDUCATION_ROWS.map((row) => {
  const base = STATE_ROWS.find((s) => s.fips === row.fips);
  if (!base) throw new Error(`Missing income input for FIPS ${row.fips}`);
  if (base.abbr !== row.abbr) throw new Error(`State mismatch for FIPS ${row.fips}`);
  return compute(row, base.name, base.income);
})
  .sort((a, b) => b.premium.value - a.premium.value)
  .map((r, i) => ({ ...r, rank: i + 1 }));

export const US_RESULT: Omit<EducationResult, "rank"> = compute(US_EDUCATION_ROW, "United States", US_ROW.income);

export function getStateResult(abbr: string): EducationResult | undefined {
  return STATE_RESULTS.find((r) => r.abbr === abbr);
}

const round = (n: number, digits = 0) => {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};

export const CSV_HEADER = [
  "rank_1_largest_bachelors_premium_over_high_school",
  "state",
  "abbr",
  "fips",
  "population_25plus",
  "bachelors_degree_or_higher_pct",
  "bachelors_degree_or_higher_moe90_pts",
  "less_than_high_school_pct",
  "high_school_graduate_pct",
  "some_college_or_associate_pct",
  "bachelors_degree_pct",
  "graduate_or_professional_degree_pct",
  "median_earnings_all_25plus_usd",
  "median_earnings_all_25plus_moe90_usd",
  "median_earnings_less_than_high_school_usd",
  "median_earnings_less_than_high_school_moe90_usd",
  "median_earnings_high_school_graduate_usd",
  "median_earnings_high_school_graduate_moe90_usd",
  "median_earnings_some_college_or_associate_usd",
  "median_earnings_some_college_or_associate_moe90_usd",
  "median_earnings_bachelors_degree_usd",
  "median_earnings_bachelors_degree_moe90_usd",
  "median_earnings_graduate_or_professional_usd",
  "median_earnings_graduate_or_professional_moe90_usd",
  "bachelors_premium_over_high_school_usd",
  "bachelors_premium_over_high_school_moe90_usd",
  "bachelors_to_high_school_earnings_ratio",
  "bachelors_to_high_school_earnings_ratio_moe90",
  "graduate_premium_over_bachelors_usd",
  "graduate_premium_over_bachelors_moe90_usd",
  "bachelors_premium_over_assumed_career_usd",
  "bachelors_premium_over_assumed_career_moe90_usd",
  "unemployment_rate_less_than_high_school_pct",
  "unemployment_rate_less_than_high_school_moe90_pts",
  "unemployment_rate_high_school_graduate_pct",
  "unemployment_rate_high_school_graduate_moe90_pts",
  "unemployment_rate_some_college_or_associate_pct",
  "unemployment_rate_some_college_or_associate_moe90_pts",
  "unemployment_rate_bachelors_degree_or_higher_pct",
  "unemployment_rate_bachelors_degree_or_higher_moe90_pts",
  "employment_rate_less_than_high_school_pct",
  "employment_rate_less_than_high_school_moe90_pts",
  "employment_rate_high_school_graduate_pct",
  "employment_rate_high_school_graduate_moe90_pts",
  "employment_rate_some_college_or_associate_pct",
  "employment_rate_some_college_or_associate_moe90_pts",
  "employment_rate_bachelors_degree_or_higher_pct",
  "employment_rate_bachelors_degree_or_higher_moe90_pts",
  "assumed_loan_monthly_payment_usd",
  "assumed_loan_payments_pct_of_bachelors_median_earnings",
  "assumed_loan_payments_pct_of_bachelors_median_earnings_moe90_pts",
  "assumed_loan_total_payments_in_years_of_bachelors_premium",
  "assumed_loan_total_payments_in_years_of_bachelors_premium_moe90",
  "median_household_income_usd",
] as const;

function csvLine(r: EducationResult | (Omit<EducationResult, "rank"> & { rank?: number })): string {
  const cells: (string | number)[] = [
    r.rank ?? "",
    r.name,
    r.abbr,
    r.fips,
    r.pop25,
    round(r.baPlus.pct, 2),
    round(r.baPlus.moe, 2),
    ...r.attShares.map((s) => round(s.pct, 2)),
    r.earnAll,
    r.earnAllMoe,
    ...r.earn.flatMap((e, i) => [e, r.earnMoe[i]]),
    round(r.premium.value),
    round(r.premium.moe),
    round(r.premiumRatio.value, 3),
    round(r.premiumRatio.moe, 3),
    round(r.gradPremium.value),
    round(r.gradPremium.moe),
    round(r.careerPremium.value),
    round(r.careerPremium.moe),
    ...r.unempRate.flatMap((s) => [round(s.pct, 2), round(s.moe, 2)]),
    ...r.empRate.flatMap((s) => [round(s.pct, 2), round(s.moe, 2)]),
    round(LOAN_MONTHLY_PAYMENT, 2),
    round(r.loanShare.pct, 2),
    round(r.loanShare.moe, 2),
    round(r.loanYears.value, 2),
    round(r.loanYears.moe, 2),
    r.income,
  ];
  return cells
    .map((c) => (typeof c === "string" && /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : String(c)))
    .join(",");
}

export function buildCsv(): string {
  return [CSV_HEADER.join(","), ...STATE_RESULTS.map(csvLine), csvLine(US_RESULT)].join("\n") + "\n";
}
