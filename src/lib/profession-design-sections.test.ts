import assert from "node:assert/strict";
import test from "node:test";
import { buildMedianPurchasingPowerData } from "./profession-design-sections";
import { prepareQuarterlyRealWage, type QuarterlyRealWageDataset, type QuarterlyRealWageLevel } from "./quarterly-real-wage";
import { formatChartQuarter } from "./profession-design";

function dataset(points: QuarterlyRealWageLevel[], women: QuarterlyRealWageLevel[] = [], men: QuarterlyRealWageLevel[] = []): QuarterlyRealWageDataset {
  return {
    occupationCode: "3153", occupationLabel: "Flygere", salaryTableId: "11658",
    salaryMeasure: "MedianMndLonn", inflationTableId: "14700",
    genders: [{ code: "0", label: "Begge kjønn" }, { code: "2", label: "Kvinner" }],
    ages: [{ code: "999D", label: "Alle aldre" }],
    series: [
      { genderCode: "0", ageCode: "999D", points: prepareQuarterlyRealWage(points) },
      { genderCode: "2", ageCode: "999D", points: prepareQuarterlyRealWage(women) },
      { genderCode: "1", ageCode: "999D", points: prepareQuarterlyRealWage(men) },
    ],
  };
}

test("kjøpekraft bruker samme kvartal året før, ikke foregående kvartal", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K2", salary: 500, cpi: 200 },
    { periodCode: "2026K3", salary: 110, cpi: 105 },
  ]));
  const point = result.latest!;
  assert.equal(point.periodCode, "2026K3");
  assert.ok(Math.abs(point.nominal! - 10) < 1e-10);
  assert.ok(Math.abs(point.inflation! - 5) < 1e-10);
  assert.ok(Math.abs(point.all! - (1.1 / 1.05 - 1) * 100) < 1e-10);
  assert.notEqual(point.all, 5);
  assert.deepEqual(result.points.map((entry) => entry.periodCode), ["2025K3", "2026K2", "2026K3"]);
});

test("manglende referansekvartal erstattes ikke med en annen observasjon", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K2", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 110, cpi: 105 },
  ]));
  assert.equal(result.latest, null);
  assert.ok(result.points.every((point) => point.all === null && point.nominal === null && point.inflation === null));
});

test("kjønn beregnes separat, og manglende lønn skjules uten å fjerne publisert kvartal", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: null, cpi: 105 },
  ], [
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 120, cpi: 105 },
  ]));
  const point = result.points.at(-1)!;
  assert.equal(result.points.length, 2);
  assert.equal(point.all, null);
  assert.equal(point.nominal, null);
  assert.ok(Math.abs(point.inflation! - 5) < 1e-10);
  assert.ok(Math.abs(point.women! - (1.2 / 1.05 - 1) * 100) < 1e-10);
  assert.equal(point.men, null);
  assert.ok(Math.abs(point.nominalWomen! - 20) < 1e-10);
  assert.equal(point.nominalMen, null);
});

test("kjønnsfiltre bruker egne lønnsendringer, KPI og oppsummeringer for alle tre horisonter", () => {
  const levels = (salary: number, previousCpi: number, currentCpi: number): QuarterlyRealWageLevel[] => [
    ...[2016, 2021, 2025].map((year) => ({ periodCode: `${year}K3`, salary: 100, cpi: previousCpi })),
    { periodCode: "2026K3", salary, cpi: currentCpi },
  ];
  const result = buildMedianPurchasingPowerData(dataset(levels(110, 100, 105), levels(120, 100, 104), levels(90, 100, 106)));
  for (const summary of result.summaries) {
    assert.ok(Math.abs(summary.value! - (1.1 / 1.05 - 1) * 100) < 1e-10);
    assert.ok(Math.abs(summary.women! - (1.2 / 1.04 - 1) * 100) < 1e-10);
    assert.ok(Math.abs(summary.men! - (.9 / 1.06 - 1) * 100) < 1e-10);
  }
  const latest = result.points.at(-1)!;
  assert.ok(Math.abs(latest.nominalWomen! - 20) < 1e-10);
  assert.ok(Math.abs(latest.nominalMen! + 10) < 1e-10);
  assert.ok(Math.abs(latest.inflationWomen! - 4) < 1e-10);
  assert.ok(Math.abs(latest.inflationMen! - 6) < 1e-10);
});

test("manglende kvinnehistorikk erstattes ikke med alle eller menn", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K3", salary: 100, cpi: 100 }, { periodCode: "2026K3", salary: 100, cpi: 100 },
  ]));
  assert.equal(result.summaries[0].value, 0);
  assert.ok(result.summaries.every((summary) => summary.women === null && summary.men === null));
});

test("kompakte kvartalsetiketter følger formatet 4.kv 25", () => {
  assert.equal(formatChartQuarter("2025K4"), "4.kv 25");
  assert.equal(formatChartQuarter("2000K1"), "1.kv 00");
  assert.equal(formatChartQuarter("2026"), "2026");
});

test("beholder nullvekst og siste tilgjengelige kvartal ved manglende KPI", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K2", salary: 100, cpi: 100 },
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K2", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 110, cpi: null },
  ]));
  assert.equal(result.latest?.periodCode, "2026K2");
  assert.equal(result.latest.all, 0);
  assert.equal(result.latest.nominal, 0);
  assert.equal(result.latest.inflation, 0);
  assert.equal(result.points.at(-1)!.all, null);
  assert.equal(result.points.at(-1)!.inflation, null);
});

test("godtar tomme data, men bytter aldri lønnsbegrep i det skjulte", () => {
  assert.deepEqual(buildMedianPurchasingPowerData(dataset([])), { points: [], latest: null, summaries: [] });
  assert.throws(() => buildMedianPurchasingPowerData({ ...dataset([]), salaryMeasure: "GjMdTotal" }), /median månedslønn/);
});

test("oppsummerer samlet kjøpekraft over nøyaktig ett, fem og ti år fra samme sluttkvartal", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2016K3", salary: 50, cpi: 70 },
    { periodCode: "2021K3", salary: 80, cpi: 90 },
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K2", salary: 999, cpi: 500 },
    { periodCode: "2026K3", salary: 110, cpi: 105 },
  ]));
  assert.deepEqual(result.summaries.map(({ years, startPeriodCode, endPeriodCode }) => ({ years, startPeriodCode, endPeriodCode })), [
    { years: 1, startPeriodCode: "2025K3", endPeriodCode: "2026K3" },
    { years: 5, startPeriodCode: "2021K3", endPeriodCode: "2026K3" },
    { years: 10, startPeriodCode: "2016K3", endPeriodCode: "2026K3" },
  ]);
  const expected = [(110 / 100) / (105 / 100), (110 / 80) / (105 / 90), (110 / 50) / (105 / 70)];
  result.summaries.forEach((summary, index) => assert.ok(Math.abs(summary.value! - (expected[index] - 1) * 100) < 1e-10));
  assert.equal(result.summaries[0].value, result.latest?.all);
  assert.ok(result.summaries[1].value! > result.summaries[0].value!);
  assert.ok(result.summaries[2].value! > result.summaries[1].value!);
});

test("en manglende femårsreferanse erstattes ikke med et nabokvartal og påvirker ikke øvrige horisonter", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2016K3", salary: 100, cpi: 100 },
    { periodCode: "2021K2", salary: 1, cpi: 1 },
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 100, cpi: 100 },
  ]));
  assert.deepEqual(result.summaries.map((summary) => summary.value), [0, null, 0]);
  assert.equal(result.summaries[1].startPeriodCode, "2021K3");
});

test("manglende siste KPI flytter ingen av de tre oppsummeringsperiodene bakover", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2016K3", salary: 100, cpi: 100 },
    { periodCode: "2021K3", salary: 100, cpi: 100 },
    { periodCode: "2025K2", salary: 100, cpi: 100 },
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K2", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 110, cpi: null },
  ]));
  assert.equal(result.latest?.periodCode, "2026K2");
  assert.ok(result.summaries.every((summary) => summary.endPeriodCode === "2026K3" && summary.value === null));
});

test("korte serier viser de lange oppsummeringene som utilgjengelige", () => {
  const result = buildMedianPurchasingPowerData(dataset([
    { periodCode: "2025K3", salary: 100, cpi: 100 },
    { periodCode: "2026K3", salary: 90, cpi: 100 },
  ]));
  assert.ok(Math.abs(result.summaries[0].value! + 10) < 1e-10);
  assert.equal(result.summaries[1].value, null);
  assert.equal(result.summaries[2].value, null);
});
