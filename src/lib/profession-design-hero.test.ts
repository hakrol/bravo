import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAnnualGenderSalaryPoints, getAnnualSalaryPoints, getSalaryChartPaths } from "./profession-design";
import type { OccupationSalaryTimeSeries, OccupationSalaryTimeSeriesPoint } from "./types";

function series(points: OccupationSalaryTimeSeriesPoint[]): OccupationSalaryTimeSeries {
  return { occupationCode: "test", occupationLabel: "Testyrke", measureLabel: "Median månedslønn", points };
}

test("heroens kjønn beholder felles tidsakse og publisert null uten å erstatte manglende tall", () => {
  const points = getAnnualGenderSalaryPoints(series([
    { periodCode: "2025", periodLabel: "2025", valueAll: 120, valueWomen: 110 },
    { periodCode: "2022", periodLabel: "2022", valueAll: 100, valueMen: 90, valueWomen: 0 },
    { periodCode: "2024", periodLabel: "2024", valueAll: 110, valueMen: NaN },
    { periodCode: "2026", periodLabel: "2026", valueWomen: 150, valueMen: 150 },
    { periodCode: "2025K1", periodLabel: "2025K1", valueAll: 999, valueWomen: 999 },
  ]));
  assert.deepEqual(points, [
    { year: 2022, all: 100, women: 0, men: 90 },
    { year: 2023, all: null, women: null, men: null },
    { year: 2024, all: 110, women: null, men: null },
    { year: 2025, all: 120, women: 110, men: null },
  ]);
});

test("ingen felles alle-serie gir ingen kunstig tidsakse", () => {
  assert.deepEqual(getAnnualGenderSalaryPoints(series([])), []);
  assert.deepEqual(getAnnualGenderSalaryPoints(series([{ periodCode: "2025", periodLabel: "2025", valueWomen: 100 }])), []);
});

test("linje og gradient lukker hvert sammenhengende lønnssegment uten bro over hull", () => {
  const points = [
    { year: 2020, value: null }, { year: 2021, value: 10 }, { year: 2022, value: 20 },
    { year: 2023, value: null }, { year: 2024, value: 30 }, { year: 2025, value: 0 },
    { year: 2026, value: null },
  ];
  const paths = getSalaryChartPaths(points, "value", (year) => year - 2020, (value) => 100 - value, 100);
  assert.equal(paths.line, "M1,90 L2,80 M4,70 L5,100");
  assert.equal(paths.area, "M1,90 L2,80 L2,100 L1,100 Z M4,70 L5,100 L5,100 L4,100 Z");
  const comparison = getSalaryChartPaths(points, "comparison", (year) => year, (value) => value, 100);
  assert.deepEqual(comparison, { line: "", area: "" });
});

test("helt manglende serier gir tom grafgeometri, også med Infinity og NaN", () => {
  assert.deepEqual(getSalaryChartPaths([
    { year: 2022, value: null }, { year: 2023, value: NaN }, { year: 2024, value: Infinity },
  ], "value", (year) => year, (value) => value, 100), { line: "", area: "" });
});

test("kjønnsfilteret gjenbruker årlige medianer for flere yrker og beholder alle-serien", () => {
  for (const code of ["3153", "7411", "2223", "1111"]) {
    const detail = JSON.parse(readFileSync(`src/lib/generated/occupation-detail-view-models/${code}.json`, "utf8"));
    const input = detail.data.medianBasicSalarySeries as OccupationSalaryTimeSeries;
    const annual = getAnnualSalaryPoints(input);
    const points = getAnnualGenderSalaryPoints(input);
    assert.equal(points.at(-1)?.year, annual.at(-1)?.year, code);
    assert.deepEqual(points.filter((point) => point.all !== null).map(({ year, all }) => ({ year, value: all })), annual, code);
    for (const point of points) {
      const original = input.points.find((candidate) => candidate.periodCode === String(point.year));
      assert.equal(point.women, original?.valueWomen ?? null, `${code} women ${point.year}`);
      assert.equal(point.men, original?.valueMen ?? null, `${code} men ${point.year}`);
    }
  }
});
