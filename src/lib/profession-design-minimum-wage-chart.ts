import type { MinimumWagePeriod } from "./profession-design-minimum-wage";

const day = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const rateFormat = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const minimumWageTimestamp = (date: string) => Date.parse(`${date}T00:00:00Z`);
export const formatMinimumWageDate = (date: string) => dateFormat.format(minimumWageTimestamp(date));
export const formatMinimumWageRate = (rate: number | null) => rate === null || !Number.isFinite(rate) ? "Ikke tilgjengelig" : `${rateFormat.format(rate)} kr`;

export function minimumWagePeriodEnd(period: MinimumWagePeriod, asOf: string) {
  // Gyldighetsdatoen er inklusiv. Trinnet skifter ved midnatt neste dag.
  return Math.min(minimumWageTimestamp(asOf), period.effectiveTo ? minimumWageTimestamp(period.effectiveTo) + day : Infinity);
}

export function findMinimumWagePeriodIndex(periods: MinimumWagePeriod[], asOf: string, time: number) {
  const now = minimumWageTimestamp(asOf);
  return periods.findIndex((period) => minimumWageTimestamp(period.effectiveFrom) <= time
    && (time < minimumWagePeriodEnd(period, asOf)
      || (time === now && (period.effectiveTo === null || period.effectiveTo >= asOf))));
}

export function buildMinimumWageStepPath(periods: MinimumWagePeriod[], asOf: string, x: (time: number) => number, y: (value: number) => number) {
  const now = minimumWageTimestamp(asOf);
  let previousEnd: number | null = null;
  return periods.flatMap((period) => {
    const start = minimumWageTimestamp(period.effectiveFrom);
    const end = minimumWagePeriodEnd(period, asOf);
    if (period.hourlyRate === null || !Number.isFinite(period.hourlyRate) || !Number.isFinite(start) || !Number.isFinite(end) || start > now || end < start) {
      previousEnd = null;
      return [];
    }
    const command = previousEnd === start ? "V" : "M";
    const segment = command === "V" ? `V${y(period.hourlyRate)}` : `M${x(start)},${y(period.hourlyRate)}`;
    previousEnd = end;
    return [`${segment} H${x(end)}`];
  }).join(" ");
}
