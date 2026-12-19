import assert from "node:assert/strict";
import test from "node:test";
import { constructionMinimumWageRates, getConstructionMinimumWageForDate, validateConstructionMinimumWageRates } from "./construction-minimum-wage";

test("byggdatasettet har gyldige perioder og kilder", () => {
  assert.deepEqual(validateConstructionMinimumWageRates(), []);
});

test("velger riktig sats rundt endringen i 2025", () => {
  assert.equal(getConstructionMinimumWageForDate("2025-06-14")?.skilledRate, 250.3);
  assert.equal(getConstructionMinimumWageForDate("2025-06-15")?.skilledRate, 264.32);
});

test("foreslått sats kan aldri bli gjeldende sats", () => {
  assert.equal(getConstructionMinimumWageForDate("2026-09-27")?.skilledRate, 264.32);
  const proposal = { ...constructionMinimumWageRates.at(-1)!, effectiveFrom: null, status: "proposed" as const, skilledRate: 999 };
  assert.equal(getConstructionMinimumWageForDate("2026-12-13", [...constructionMinimumWageRates, proposal])?.skilledRate, 276.48);
});

test("bevarer satsen før novembervedtaket og velger ny sats ved ikrafttredelse", () => {
  assert.equal(getConstructionMinimumWageForDate("2026-11-05")?.skilledRate, 264.32);
  assert.equal(getConstructionMinimumWageForDate("2026-11-06")?.skilledRate, 276.48);
});

test("bevarer den åtte dager lange perioden i 2017", () => {
  assert.equal(getConstructionMinimumWageForDate("2017-06-08")?.unskilledOneYearRate, 185.8);
  assert.equal(getConstructionMinimumWageForDate("2017-06-09")?.unskilledOneYearRate, 185.5);
});
