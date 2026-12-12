import type { MetadataRoute } from "next";
import { calculators, categories } from "@/lib/calculators";
import { guides } from "@/lib/guides";
import { PILOT_STATES } from "@/lib/reports/pilot-states";
import { LATEST_REPORT_DATE } from "@/lib/reports/press";
import { site } from "@/lib/site";
import { variantRegistry } from "@/lib/variants";
import type { CalculatorVariant } from "@/lib/variants/types";

function variantPages(base: string, calcSlug: string, variants: CalculatorVariant[]) {
  return variants.map((v) => ({
    url: `${base}/calculators/${calcSlug}/${v.slug}`,
    lastModified: new Date(v.lastUpdated),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
}

// ISO date strings sort lexicographically, so the newest one is the max.
function latestDate(dates: string[]): Date {
  return new Date(dates.reduce((a, b) => (a > b ? a : b)));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url;
  const publishedGuides = guides.filter((g) => g.published);
  // Hub pages change only when the pages they list change, so derive their
  // lastModified from those pages instead of stamping every build with "now".
  const guidesUpdated = latestDate(publishedGuides.map((g) => g.lastUpdated));
  const homeUpdated = latestDate([
    ...calculators.map((c) => c.lastUpdated),
    ...publishedGuides.map((g) => g.lastUpdated),
  ]);

  const staticPages = [
    { url: base, lastModified: homeUpdated, changeFrequency: "daily" as const, priority: 1.0 },
    { url: `${base}/guides`, lastModified: guidesUpdated, changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${base}/faq`, lastModified: new Date("2026-10-20"), changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${base}/methodology`, lastModified: new Date("2026-10-20"), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${base}/reports`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${base}/reports/mortgage-affordability-by-state`, lastModified: new Date("2026-10-29"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/rent-vs-buy-by-state`, lastModified: new Date("2026-11-04"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/housing-cost-burden-by-state`, lastModified: new Date("2026-11-11"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/homeowners-insurance-by-state`, lastModified: new Date("2026-11-12"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/car-ownership-by-state`, lastModified: new Date("2026-11-12"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/retirement-income-by-state`, lastModified: new Date("2026-11-14"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/mortgage-free-homeowners-by-state`, lastModified: new Date("2026-11-16"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/six-figure-households-by-state`, lastModified: new Date("2026-11-19"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/self-employment-by-state`, lastModified: new Date("2026-11-23"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/property-tax-by-state`, lastModified: new Date("2026-11-26"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/commute-time-by-state`, lastModified: new Date("2026-11-28"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/investment-income-by-state`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/education-earnings-by-state`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/homeownership-rate-by-state`, lastModified: new Date("2026-12-05"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/rent-by-bedroom-by-state`, lastModified: new Date("2026-12-05"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/income-by-age-by-state`, lastModified: new Date("2026-12-09"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/million-dollar-homes-by-state`, lastModified: new Date("2026-12-09"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/length-of-homeownership-by-state`, lastModified: new Date("2026-12-12"), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${base}/reports/dual-income-families-by-state`, lastModified: new Date("2026-12-12"), changeFrequency: "monthly" as const, priority: 0.8 },
    // The press page and the state pages are built from the report data, so they change when a report does.
    { url: `${base}/reports/press`, lastModified: new Date(LATEST_REPORT_DATE), changeFrequency: "monthly" as const, priority: 0.6 },
    ...PILOT_STATES.map((s) => ({
      url: `${base}/states/${s.slug}`,
      lastModified: new Date(LATEST_REPORT_DATE),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    { url: `${base}/embed`, lastModified: new Date("2026-10-20"), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${base}/about`, lastModified: new Date("2026-11-26"), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${base}/contact`, lastModified: new Date("2026-08-10"), changeFrequency: "monthly" as const, priority: 0.4 },
    { url: `${base}/privacy`, lastModified: new Date("2026-11-09"), changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${base}/terms`, lastModified: new Date("2026-10-20"), changeFrequency: "yearly" as const, priority: 0.3 },
  ];

  const categoryPages = categories.map((cat) => ({
    url: `${base}/calculators/category/${cat.slug}`,
    lastModified: latestDate(
      calculators.filter((c) => c.category === cat.slug).map((c) => c.lastUpdated),
    ),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const calculatorPages = calculators.map((calc) => ({
    url: `${base}/calculators/${calc.slug}`,
    lastModified: new Date(calc.lastUpdated),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const guidePages = publishedGuides
    .map((g) => ({
      url: `${base}/guides/${g.slug}`,
      lastModified: new Date(g.lastUpdated),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

  return [
    ...staticPages,
    ...categoryPages,
    ...calculatorPages,
    ...guidePages,
    ...variantRegistry.flatMap(({ calculator, variants }) => variantPages(base, calculator, variants)),
  ];
}
