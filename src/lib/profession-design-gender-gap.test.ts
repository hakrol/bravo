import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildGenderGapHistory, buildGenderGapHistoryGeometry } from "./profession-design-gender-gap";
import { formatSalaryDecimal } from "./profession-design";
import type { OccupationSalaryTimeSeries } from "./types";

function series(points: OccupationSalaryTimeSeries["points"]): OccupationSalaryTimeSeries {
  return { occupationCode: "3153", occupationLabel: "Flygere", measureLabel: "Median månedslønn", points };
}

test("flygerhistorikken bruker 2022–2025 og ender på samme medianer som sammenligningen", () => {
  const detail = JSON.parse(readFileSync("src/lib/generated/occupation-detail-view-models/3153.json", "utf8"));
  const history = buildGenderGapHistory(detail.data.medianBasicSalarySeries);
  assert.deepEqual(history.map((point) => point.year), [2022, 2023, 2024, 2025]);
  const latest = history.at(-1)!;
  assert.equal(latest.women, detail.data.distribution.women.median);
  assert.equal(latest.men, detail.data.distribution.men.median);
  assert.equal(latest.difference, 40210);
  assert.equal(formatSalaryDecimal(latest.percent!), "33,3");
  assert.ok(history.at(-2)!.percent! > latest.percent!);
});

test("beholder lik lønn, høyere kvinnelønn og publisert null i kvinnelønn", () => {
  const points = buildGenderGapHistory(series([
    { periodCode: "2022", periodLabel: "2022", valueWomen: 100, valueMen: 100 },
    { periodCode: "2023", periodLabel: "2023", valueWomen: 120, valueMen: 100 },
    { periodCode: "2024", periodLabel: "2024", valueWomen: 0, valueMen: 100 },
  ]));
  assert.deepEqual(points.map(({ difference, percent }) => [difference, percent]), [[0, 0], [-20, -20], [100, 100]]);
});

test("manglende eller ugyldig grunnlag erstattes aldri med null eller andre års tall", () => {
  const points = buildGenderGapHistory(series([
    { periodCode: "2020", periodLabel: "2020", valueMen: 100 },
    { periodCode: "2021", periodLabel: "2021", valueWomen: 90, valueMen: 0 },
    { periodCode: "2022", periodLabel: "2022", valueWomen: 80, valueMen: 100 },
    { periodCode: "2023", periodLabel: "2023", valueMen: 100 },
    { periodCode: "2024", periodLabel: "2024", valueWomen: 90, valueMen: 0 },
    { periodCode: "2025", periodLabel: "2025", valueWomen: NaN, valueMen: 100 },
    { periodCode: "2026", periodLabel: "2026", valueWomen: 80, valueMen: -100 },
  ]));
  assert.deepEqual(points.map((point) => point.year), [2022, 2023, 2024, 2025, 2026]);
  assert.ok(points.slice(1).every((point) => point.percent === null && point.difference === null));
  assert.equal(points[1].women, null);
  assert.equal(points[2].men, 0);
  assert.equal(points[3].women, null);
  assert.equal(points[4].men, null);
});

test("stablede stolper utelater manglende verdier og beholder plassen til manglende år", () => {
  const points = buildGenderGapHistory(series([
    { periodCode: "2026", periodLabel: "2026", valueWomen: 80, valueMen: 100 },
    { periodCode: "2024", periodLabel: "2024", valueWomen: 90, valueMen: 100 },
    { periodCode: "2022", periodLabel: "2022", valueWomen: 80, valueMen: 100 },
    { periodCode: "2025", periodLabel: "2025", valueMen: 100 },
  ]));
    const geometry = buildGenderGapHistoryGeometry(points, 331, 310)!;
    assert.deepEqual(geometry.bars.map((bar) => bar.year), [2022, 2024, 2026]);
    assert.deepEqual(points.map((point) => point.year), [2022, 2024, 2025, 2026]);
    assert.ok(geometry.x(2024) - geometry.x(2022) > geometry.x(2026) - geometry.x(2025));
});

test("stabler laveste median og gap til høyeste median, med korrekt retning når kvinner tjener mest", () => {
  const points = buildGenderGapHistory(series([
    { periodCode: "2022", periodLabel: "2022", valueWomen: 80000, valueMen: 100000 },
    { periodCode: "2023", periodLabel: "2023", valueWomen: 120000, valueMen: 100000 },
  ]));
    const geometry = buildGenderGapHistoryGeometry(points, 331, 310)!;
    assert.equal(geometry.min, 0);
    assert.ok(geometry.ticks.includes(0));
    const zero = geometry.y(0);
    for (const bar of geometry.bars) {
      assert.ok(bar.x >= geometry.left && bar.x + bar.width <= 331 - geometry.right);
      assert.ok(bar.highY >= geometry.top && bar.lowY + bar.baseHeight <= geometry.bottom);
      assert.equal(bar.gapHeight + bar.baseHeight, zero - bar.highY);
      assert.equal(bar.highY, geometry.y(bar.gap.high));
      assert.equal(bar.lowY, geometry.y(bar.gap.low));
      assert.ok(bar.baseHeight >= 0 && bar.gapHeight >= 0);
    }
    assert.equal(geometry.bars[0].gap.higherGender, "men");
    assert.equal(geometry.bars[1].gap.higherGender, "women");
    assert.equal(geometry.bars[1].gap.percent, -20);
});

test("lik lønn gir full grunnstolpe og null gap, publisert null beholdes", () => {
  const points = buildGenderGapHistory(series([{ periodCode: "2025", periodLabel: "2025", valueWomen: 100, valueMen: 100 }]));
  const geometry = buildGenderGapHistoryGeometry(points, 331, 310)!;
  assert.ok(geometry.max > geometry.min);
  assert.ok(geometry.ticks.includes(0));
  assert.equal(geometry.y(0), geometry.bottom);
  assert.equal(geometry.bars.length, 1);
  const bar = geometry.bars[0];
  assert.equal(bar.gapHeight, 0);
  assert.ok(bar.baseHeight > 0);
  assert.equal(bar.x + bar.width / 2, geometry.left + geometry.plotWidth / 2);
  const zero = buildGenderGapHistory(series([{ periodCode: "2025", periodLabel: "2025", valueWomen: 0, valueMen: 100 }]));
  const zeroBar = buildGenderGapHistoryGeometry(zero, 331, 310)!.bars[0];
  assert.equal(zeroBar.baseHeight, 0);
  assert.ok(zeroBar.gapHeight > 0);
});

test("hele sammenlignbare historikken beholdes også når den er lengre enn ti år", () => {
  const points = buildGenderGapHistory(series(Array.from({ length: 20 }, (_, index) => ({
    periodCode: String(2006 + index), periodLabel: String(2006 + index), valueWomen: 80, valueMen: 100,
  }))));
  assert.equal(points.length, 20);
  assert.equal(buildGenderGapHistoryGeometry(points, 331, 310)!.bars.length, 20);
});

test("tomme eller helt utilgjengelige serier gir ingen konstruert historikk", () => {
  assert.deepEqual(buildGenderGapHistory(series([])), []);
  assert.deepEqual(buildGenderGapHistory(series([{ periodCode: "2025", periodLabel: "2025", valueMen: 100 }])), []);
  assert.equal(buildGenderGapHistoryGeometry([], 331, 310), null);
});
