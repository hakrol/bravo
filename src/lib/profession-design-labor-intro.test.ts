import assert from "node:assert/strict";
import test from "node:test";
import { buildLaborMarketYearIntro as buildIntro } from "./profession-design-labor-intro";
import type { QuarterlyDesignPoint } from "./profession-design-sections";

function point(periodCode: string, all: number | null): QuarterlyDesignPoint {
  return { periodCode, all, women: null, men: null };
}

function buildLaborMarketYearIntro(points: QuarterlyDesignPoint[]) {
  return buildIntro(points, "Flygere");
}

test("yrkesnavnet hentes fra innsendt label og er ikke bundet til flygere", () => {
  const result = buildIntro([point("2025K3", 100), point("2026K3", 110)], "Elektrikere");
  assert.match(result, /arbeidstakere blant elektrikere i Norge økte/);
  assert.doesNotMatch(result, /flyger/);
});

test("arbeidsmarkedsingressen sammenligner samme kvartal, uavhengig av rekkefølge og nabokvartaler", () => {
  const result = buildLaborMarketYearIntro([
    point("2026K3", 2200), point("2026K2", 9000), point("2025K3", 2000),
  ]);
  assert.equal(result.replace(/\u00a0/g, " "), "Antall arbeidstakere blant flygere i Norge økte fra 2 000 i 3. kvartal 2025 til 2 200 i 3. kvartal 2026. Det er 200 flere arbeidstakere, en økning på 10,0 % det siste året.");
});

test("fallende antall arbeidstakere gir konkret nedgang med positivt avvik i teksten", () => {
  const result = buildLaborMarketYearIntro([point("2025K4", 1000), point("2026K4", 950)]);
  assert.match(result, /falt fra/);
  assert.match(result, /50 færre arbeidstakere, en nedgang på 5,0 % det siste året/);
});

test("like verdier og publisert null omtales som uendret", () => {
  assert.equal(buildLaborMarketYearIntro([point("2025K3", 0), point("2026K3", 0)]), "Antall arbeidstakere blant flygere i Norge var uendret på 0 fra 3. kvartal 2025 til 3. kvartal 2026.");
});

test("økning fra null viser absolutt endring uten ugyldig prosent", () => {
  const result = buildLaborMarketYearIntro([point("2025K3", 0), point("2026K3", 100)]);
  assert.match(result, /fra 0 i 3\. kvartal 2025 til 100 i 3\. kvartal 2026/);
  assert.match(result, /100 flere arbeidstakere det siste året/);
  assert.doesNotMatch(result, /%|Infinity|NaN/);
});

test("null i siste kvartal beholdes i både antall og prosent", () => {
  const result = buildLaborMarketYearIntro([point("2025K3", 100), point("2026K3", 0)]);
  assert.match(result, /til 0 i 3\. kvartal 2026/);
  assert.match(result, /100 færre arbeidstakere, en nedgang på 100,0 %/);
});

test("manglende årskvartal erstattes aldri med nabokvartal", () => {
  const result = buildLaborMarketYearIntro([point("2025K2", 100), point("2026K3", 200)]);
  assert.match(result, /registrerte 200 arbeidstakere/);
  assert.match(result, /tall for 3\. kvartal 2025 er ikke tilgjengelige/);
  assert.match(result, /utviklingen siste år kan ikke beregnes/);
});

test("manglende siste verdi flytter ikke sammenligningen til et eldre kvartal", () => {
  for (const missing of [null, Number.NaN, Number.POSITIVE_INFINITY]) {
    const result = buildLaborMarketYearIntro([point("2025K2", 100), point("2026K2", 200), point("2026K3", missing)]);
    assert.match(result, /i 3\. kvartal 2026 er ikke tilgjengelig/);
    assert.match(result, /utviklingen fra 3\. kvartal 2025 kan ikke beregnes/);
    assert.doesNotMatch(result, /økte|falt|NaN|Infinity/);
  }
});

test("tom eller ugyldig kvartalsserie gir eksplisitt utilgjengelig ingress", () => {
  for (const points of [[], [point("2026K5", 200)]]) {
    assert.equal(buildLaborMarketYearIntro(points), "Tall for utviklingen i antall arbeidstakere blant flygere i Norge det siste året er ikke tilgjengelige.");
  }
});
