import assert from "node:assert/strict";
import test from "node:test";
import { getProfessionAwards } from "./profession-design-awards";
import type { OccupationHeroRankings } from "./occupation-hero-rankings";

test("merker følger grensene for topp 10 og topp 50 uten doble merker", () => {
  for (const [rank, top] of [[1, 10], [10, 10], [11, 50], [50, 50]] as const) {
    assert.deepEqual(getProfessionAwards({ salaryRank: rank }), [{
      href: "/topp-50-lonnsniva",
      label: "Lønnsnivå",
      rank,
      top,
    }], `rang ${rank}`);
  }
  assert.deepEqual(getProfessionAwards({ salaryRank: 51 }), []);
});

test("manglende, ugyldige og ikke-kvalifiserende rangeringer gir ingen merker", () => {
  assert.deepEqual(getProfessionAwards({}), []);
  assert.deepEqual(getProfessionAwards({
    salaryRank: 0,
    salaryGrowthRank: -1,
    realSalaryGrowthRank: NaN,
    averageBonusRank: Infinity,
    oldestAverageAgeRank: -Infinity,
    youngestAverageAgeRank: undefined,
    employeeCountRank: 51,
  }), []);
});

test("alle merkekategorier har riktig oversiktslenke og etablert utvalgsrekkefølge", () => {
  const rankings: OccupationHeroRankings = {
    employeeCountRank: 7,
    youngestAverageAgeRank: 11,
    oldestAverageAgeRank: 50,
    averageBonusRank: 1,
    realSalaryGrowthRank: 8,
    salaryGrowthRank: 20,
    salaryRank: 5,
  };
  assert.deepEqual(getProfessionAwards(rankings), [
    { href: "/topp-50-lonnsniva", label: "Lønnsnivå", rank: 5, top: 10 },
    { href: "/topp-50-lonnsvekst", label: "Lønnsvekst", rank: 20, top: 50 },
    { href: "/topp-50-reallonnsvekst", label: "Reallønnsvekst", rank: 8, top: 10 },
    { href: "/topp-50-gjennomsnittlig-bonus", label: "Bonus", rank: 1, top: 10 },
    { href: "/topp-50-eldste-snittalder", label: "Eldste snittalder", rank: 50, top: 50 },
    { href: "/topp-50-yngste-snittalder", label: "Yngste snittalder", rank: 11, top: 50 },
    { href: "/topp-50-arbeidstakere", label: "Arbeidstakere", rank: 7, top: 10 },
  ]);
});

test("utelatte kategorier påvirker ikke gyldige merker eller de innsendte rangeringene", () => {
  const rankings = Object.freeze({ salaryRank: 5, salaryGrowthRank: 342, employeeCountRank: 189 });
  const before = { ...rankings };
  const awards = getProfessionAwards(rankings);
  assert.equal(awards.length, 1);
  assert.equal(awards[0].label, "Lønnsnivå");
  assert.equal(awards[0].top, 10);
  assert.deepEqual(rankings, before);
  assert.deepEqual(getProfessionAwards(rankings), awards);
});
