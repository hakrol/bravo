import { calculateEndpointDevelopment } from "@/lib/occupation-chart-development";
import type { OccupationSalaryDistributionMetrics, OccupationSalaryTimeSeries } from "@/lib/types";

export type SalaryUnit = "year" | "month" | "hour";
export type SalaryChartPoint = { year: number; value: number; comparison?: number };
export type SalarySeriesPoint = { year: number; value: number | null; comparison?: number | null };
export type SalaryGender = "all" | "women" | "men";
export type AnnualGenderSalaryPoint = { year: number; all: number | null; women: number | null; men: number | null };
export type DistributionGroup = {
  key: "all" | "women" | "men";
  label: string;
  subject: string;
  p25: number;
  median: number;
  p75: number;
};

const integerFormatter = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatSalaryNumber(value: number) {
  return integerFormatter.format(value);
}

export function formatSalary(value: number) {
  return `${formatSalaryNumber(value)} kr`;
}

export function formatSalaryChange(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${decimalFormatter.format(Object.is(rounded, -0) ? 0 : rounded)} %`;
}

export function formatSalaryDecimal(value: number) {
  return decimalFormatter.format(value);
}

// Samme omregning som occupation-salary-estimate: måned × 12 og år / 1 950.
// Timelønn er et anslag med 37,5 timers uke, ikke målt timelønn for flygere.
export function convertMonthlySalary(value: number, unit: SalaryUnit) {
  const annualSalary = value * 12;
  return unit === "year" ? annualSalary : unit === "hour" ? annualSalary / 1950 : value;
}

export function getAnnualSalaryPoints(series: OccupationSalaryTimeSeries): SalaryChartPoint[] {
  return series.points.flatMap((point) =>
    /^\d{4}$/.test(point.periodCode) && typeof point.valueAll === "number" && Number.isFinite(point.valueAll)
      ? [{ year: Number(point.periodCode), value: point.valueAll }]
      : [],
  ).sort((left, right) => left.year - right.year);
}

export function getAnnualGenderSalaryPoints(series: OccupationSalaryTimeSeries): AnnualGenderSalaryPoint[] {
  const allPoints = getAnnualSalaryPoints(series);
  const first = allPoints.at(0);
  const latest = allPoints.at(-1);
  if (!first || !latest) return [];
  const byYear = new Map(series.points.filter((point) => /^\d{4}$/.test(point.periodCode))
    .map((point) => [Number(point.periodCode), point]));
  const finite = (value: number | undefined) => typeof value === "number" && Number.isFinite(value) ? value : null;
  // Alle utvalg beholder samme tidsakse og siste år. Et manglende år bryter linjen.
  return Array.from({ length: latest.year - first.year + 1 }, (_, index) => {
    const year = first.year + index;
    const point = byYear.get(year);
    return { year, all: finite(point?.valueAll), women: finite(point?.valueWomen), men: finite(point?.valueMen) };
  });
}

export function getSalaryChartPaths(
  points: SalarySeriesPoint[],
  field: "value" | "comparison",
  x: (year: number) => number,
  y: (value: number) => number,
  bottom: number,
) {
  const segments: { year: number; value: number }[][] = [];
  for (const point of points) {
    const value = point[field];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const previous = segments.at(-1);
    if (previous?.at(-1)?.year === point.year - 1) previous.push({ year: point.year, value });
    else segments.push([{ year: point.year, value }]);
  }
  const lineFor = (segment: { year: number; value: number }[]) => segment
    .map((point, index) => `${index ? "L" : "M"}${x(point.year)},${y(point.value)}`).join(" ");
  return {
    line: segments.map(lineFor).join(" "),
    area: segments.map((segment) => `${lineFor(segment)} L${x(segment.at(-1)!.year)},${bottom} L${x(segment[0].year)},${bottom} Z`).join(" "),
  };
}

export function getSalaryGrowth(points: SalaryChartPoint[], years: number) {
  return calculateEndpointDevelopment(points.map((point) => ({
    periodCode: String(point.year), periodLabel: String(point.year), value: point.value,
  })), years, "percent")?.value ?? null;
}

export function getDistributionGroup(
  key: DistributionGroup["key"],
  label: string,
  subject: string,
  metrics?: OccupationSalaryDistributionMetrics,
): DistributionGroup | null {
  const { p25, median, p75 } = metrics ?? {};
  if (typeof p25 !== "number" || typeof median !== "number" || typeof p75 !== "number"
    || ![p25, median, p75].every((value) => Number.isFinite(value) && value > 0)
    || p25 > median || median > p75) return null;
  return { key, label, subject, p25, median, p75 };
}

export function formatStatisticsPeriod(period?: string) {
  const match = period?.match(/^(\d{4})K([1-4])$/);
  return match ? `${match[2]}. kvartal ${match[1]}` : period;
}

export function formatChartQuarter(period: string) {
  const match = period.match(/^(\d{4})K([1-4])$/);
  return match ? `${match[2]}.kv ${match[1].slice(-2)}` : period;
}
