import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildSectorSalaryData, buildSectorSalaryIntro } from "./profession-design-sector-salary";
import type { OccupationSectorSalaryTimeSeries, OccupationSectorSalaryTimeSeriesPoint } from "./types";

function series(points: OccupationSectorSalaryTimeSeriesPoint[]): OccupationSectorSalaryTimeSeries {
  return { occupationCode: "7411", occupationLabel: "Elektrikere", points };
}

function point(year: string, values: Partial<OccupationSectorSalaryTimeSeriesPoint>) {
  return { periodCode: year, periodLabel: year, ...values };
}

function storedSeries(code: string): OccupationSectorSalaryTimeSeries {
  return JSON.parse(readFileSync(`src/lib/generated/occupation-detail-view-models/${code}.json`, "utf8"))
    .data.sectorSalarySeries;
}

test("flygere har bare én publisert sektor i 2025 og får ingen sektoroversikt", () => {
  assert.equal(buildSectorSalaryData(storedSeries("3153")), null);
});

test("elektrikere bruker alle tre medianene fra siste statistikkår, aldri gjennomsnitt", () => {
  const data = buildSectorSalaryData(storedSeries("7411"));
  assert.deepEqual(data, {
    year: "2025",
    sectors: [
      { key: "private", label: "Privat sektor og offentlig eide foretak", median: 55000 },
      { key: "municipal", label: "Kommunal forvaltning", median: 49280 },
      { key: "state", label: "Statsforvaltningen", median: 55040 },
    ],
  });
  const intro = buildSectorSalaryIntro(data!, "Elektrikere");
  assert.match(intro, /I 2025 er median månedslønn for elektrikere høyest i statsforvaltningen/);
  assert.match(intro, /lavest i kommunal forvaltning/);
  assert.match(intro.replace(/\s/g, " "), /Forskjellen er 5 760 kr i måneden\./);
});

test("siste år med bare én median faller ikke tilbake til en eldre sammenligning", () => {
  assert.equal(buildSectorSalaryData(series([
    point("2024", { privateMedianAll: 50000, municipalMedianAll: 45000, stateMedianAll: 46000 }),
    point("2025", { privateMedianAll: 52000, municipalAverageAll: 48000, stateAverageAll: 51000 }),
  ])), null);
});

test("gjennomsnitt og kjønnsspesifikke medianer erstatter aldri median for begge kjønn", () => {
  assert.equal(buildSectorSalaryData(series([
    point("2025", {
      privateMedianAll: 50000,
      municipalAverageAll: 55000,
      municipalMedianWomen: 45000,
      stateAverageAll: 60000,
      stateMedianMen: 52000,
    }),
  ])), null);
  assert.equal(buildSectorSalaryData(series([
    point("2025", { privateAverageAll: 50000, municipalAverageAll: 45000 }),
  ])), null);
});

test("nyeste publiserte medianår velges uavhengig av rekkefølge og periodetekst", () => {
  const points = [
    point("2025", { privateMedianAll: 54000, municipalMedianAll: 48000 }),
    point("2023", { privateMedianAll: 50000, municipalMedianAll: 45000 }),
    point("2026", { privateAverageAll: 58000, municipalAverageAll: 50000 }),
    point("2024", { privateMedianAll: 52000, municipalMedianAll: 46000 }),
    point("2026K1", { privateMedianAll: 60000, municipalMedianAll: 51000 }),
  ];
  const originalOrder = points.map(({ periodCode }) => periodCode);
  const data = buildSectorSalaryData(series(points));
  assert.equal(data?.year, "2025");
  assert.deepEqual(data?.sectors.map(({ median }) => median), [54000, 48000]);
  assert.deepEqual(points.map(({ periodCode }) => periodCode), originalOrder);
});

test("null, skjulte og ugyldige verdier blir ikke null kroner; publisert null beholdes", () => {
  const missing = point("2025", { privateMedianAll: 0, municipalMedianAll: 1000, stateMedianAll: Number.NaN });
  assert.deepEqual(buildSectorSalaryData(series([missing]))?.sectors.map(({ median }) => median), [0, 1000]);
  for (const invalid of [undefined, null, Number.NaN, Number.POSITIVE_INFINITY, -1]) {
    const data = buildSectorSalaryData(series([
      point("2025", { privateMedianAll: 50000, municipalMedianAll: invalid as number, stateMedianAll: undefined }),
    ]));
    assert.equal(data, null, String(invalid));
  }
  assert.equal(buildSectorSalaryData(null), null);
  assert.equal(buildSectorSalaryData(undefined), null);
  assert.equal(buildSectorSalaryData(series([])), null);
});

test("lik median i alle sektorer forklares uten å utpeke høyeste eller laveste sektor", () => {
  const data = buildSectorSalaryData(series([
    point("2025", { privateMedianAll: 0, municipalMedianAll: 0, stateMedianAll: 0 }),
  ]))!;
  assert.equal(buildSectorSalaryIntro(data, "Elektrikere"),
    "I 2025 er median månedslønn for elektrikere lik i de publiserte sektorene: 0 kr.");
});

test("delt høyeste og laveste median har nøyaktige sektornavn og beløpsforskjeller", () => {
  const tiedHighest = buildSectorSalaryData(series([
    point("2025", { privateMedianAll: 1000, municipalMedianAll: 1000, stateMedianAll: 0 }),
  ]))!;
  assert.equal(buildSectorSalaryIntro(tiedHighest, "Testyrker").replace(/\s/g, " "),
    "I 2025 er median månedslønn for testyrker høyest i privat sektor og offentlig eide foretak og kommunal forvaltning (1 000 kr) og lavest i statsforvaltningen (0 kr). Forskjellen er 1 000 kr i måneden.");
  const tiedLowest = buildSectorSalaryData(series([
    point("2025", { privateMedianAll: 0, municipalMedianAll: 0, stateMedianAll: 1000 }),
  ]))!;
  assert.match(buildSectorSalaryIntro(tiedLowest, "Testyrker"),
    /lavest i privat sektor og offentlig eide foretak og kommunal forvaltning/);
  assert.doesNotMatch(buildSectorSalaryIntro(tiedLowest, "Testyrker"), /NaN|Infinity|%/);
});
