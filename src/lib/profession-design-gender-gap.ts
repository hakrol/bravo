import { getSalaryGenderGap } from "@/lib/salary-gender-gap";
import type { OccupationSalaryTimeSeries } from "@/lib/types";
import type { GenderGapHistoryPoint } from "@/lib/profession-design-sections";

export type GenderGapUnit = "percent" | "difference";

/** Samme årlige medianbegrep som sammenligningen over; ingen utfylling av år. */
export function buildGenderGapHistory(series: OccupationSalaryTimeSeries): GenderGapHistoryPoint[] {
  const points = series.points.filter((point) => /^\d{4}$/.test(point.periodCode)).map((point) => {
    const salary = (value: number | undefined) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
    const women = salary(point.valueWomen);
    const men = salary(point.valueMen);
    const year = Number(point.periodCode);
    const gap = women !== null && men !== null && men > 0 ? getSalaryGenderGap({ year, women, men }) : null;
    return { year, women, men, difference: gap?.difference ?? null, percent: gap?.percent ?? null };
  }).sort((a, b) => a.year - b.year);
  const first = points.findIndex((point) => point.percent !== null);
  return first < 0 ? [] : points.slice(first);
}

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= value) ?? 10) * magnitude;
}

/** Laveste median + lønnsgap = høyeste median, aldri summen av medianene. */
export function buildGenderGapHistoryGeometry(points: GenderGapHistoryPoint[], width: number, height: number) {
  const comparable = points.filter((point) => point.women !== null && point.men !== null && point.percent !== null
    && Number.isFinite(point.women) && Number.isFinite(point.men));
  if (!comparable.length) return null;
  const high = Math.max(...comparable.map((point) => Math.max(point.women!, point.men!)));
  const step = niceStep((high || 10000) / 4);
  const min = 0;
  const max = Math.max(step, Math.ceil(high * 1.12 / step) * step);
  const left = width < 440 ? 68 : 76;
  const right = 24;
  const top = 38;
  const bottom = height - 43;
  const plotWidth = Math.max(1, width - left - right);
  const first = points[0].year;
  const last = points.at(-1)!.year;
  const slotWidth = plotWidth / (last - first + 1);
  const barWidth = Math.min(44, slotWidth * 0.4);
  const x = (year: number) => left + (year - first + 0.5) * slotWidth;
  const y = (value: number) => top + (max - value) / (max - min) * (bottom - top);
  const bars = comparable.map((point) => {
    const gap = getSalaryGenderGap({ year: point.year, women: point.women!, men: point.men! });
    return {
      year: point.year, x: x(point.year) - barWidth / 2, width: barWidth,
      lowY: y(gap.low), highY: y(gap.high), baseHeight: y(0) - y(gap.low), gapHeight: y(gap.low) - y(gap.high),
      measureX: x(point.year) + barWidth / 2 + Math.min(9, slotWidth * 0.15),
      arrowSize: Math.min(3.5, (y(gap.low) - y(gap.high)) / 3), gap,
    };
  });
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => min + index * step);
  const every = Math.max(1, Math.ceil((last - first) / (width < 440 ? 3 : 6)));
  const years = points.filter((point) => point.year === first || point.year === last || (point.year - first) % every === 0);
  return { min, max, left, right, top, bottom, plotWidth, slotWidth, x, y, bars, ticks, years };
}
