import assert from "node:assert/strict";
import test from "node:test";
import { buildMinimumWageStepPath, findMinimumWagePeriodIndex, formatMinimumWageRate, minimumWageTimestamp } from "./profession-design-minimum-wage-chart";
import type { MinimumWagePeriod } from "./profession-design-minimum-wage";

const origin = minimumWageTimestamp("2026-01-01");
const x = (time: number) => (time - origin) / 86_400_000;
const y = (rate: number) => 300 - rate;
const period = (effectiveFrom: string, effectiveTo: string | null, hourlyRate: number | null): MinimumWagePeriod => ({ effectiveFrom, effectiveTo, hourlyRate });

test("minstelønnstrappen skifter ved ikrafttredelse uten skrå interpolering", () => {
  assert.equal(buildMinimumWageStepPath([period("2026-01-01", "2026-01-09", 200), period("2026-01-10", null, 210)], "2026-01-20", x, y), "M0,100 H9 V90 H19");
});
test("utløpte perioder og hull forlenges ikke til dagens dato", () => {
  assert.equal(buildMinimumWageStepPath([period("2026-01-01", "2026-01-03", 200), period("2026-01-10", "2026-01-12", 210)], "2026-01-20", x, y), "M0,100 H3 M9,90 H12");
});
test("manglende, ikke-endelige og fremtidige satser lager ingen kunstige grafpunkter", () => {
  const periods = [period("2026-01-01", "2026-01-03", 200), period("2026-01-04", "2026-01-09", null), period("2026-01-10", "2026-01-12", 210), period("2026-01-13", "2026-01-15", NaN), period("2026-02-01", null, 220)];
  assert.equal(buildMinimumWageStepPath(periods, "2026-01-20", x, y), "M0,100 H3 M9,90 H12");
  assert.equal(buildMinimumWageStepPath([], "2026-01-20", x, y), "");
});
test("norsk satsformatering beholder to desimaler og manglende verdi", () => {
  assert.match(formatMinimumWageRate(282.95), /^282,95\s+kr$/);
  assert.match(formatMinimumWageRate(249), /^249,00\s+kr$/);
  assert.equal(formatMinimumWageRate(null), "Ikke tilgjengelig");
});
test("tooltip velger ny sats på datogrensen og ingen utløpt sats i et hull", () => {
  const periods = [period("2026-01-01", "2026-01-09", 200), period("2026-01-10", "2026-01-12", 210)];
  assert.equal(findMinimumWagePeriodIndex(periods, "2026-01-20", minimumWageTimestamp("2026-01-10")), 1);
  assert.equal(findMinimumWagePeriodIndex(periods, "2026-01-20", minimumWageTimestamp("2026-01-13")), -1);
  assert.equal(findMinimumWagePeriodIndex(periods, "2026-01-13", minimumWageTimestamp("2026-01-13")), -1);
  assert.equal(findMinimumWagePeriodIndex(periods, "2026-01-12", minimumWageTimestamp("2026-01-12")), 1);
  assert.equal(findMinimumWagePeriodIndex([period("2026-01-10", null, 210)], "2026-01-10", minimumWageTimestamp("2026-01-10")), 0);
});
