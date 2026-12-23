import type { OccupationHeroRankings } from "@/lib/occupation-hero-rankings";

export type ProfessionAward = {
  href: string;
  label: string;
  rank: number;
  top: 10 | 50;
};

const awardCategories = [
  { key: "salaryRank", label: "Lønnsnivå", href: "/topp-50-lonnsniva" },
  { key: "salaryGrowthRank", label: "Lønnsvekst", href: "/topp-50-lonnsvekst" },
  { key: "realSalaryGrowthRank", label: "Reallønnsvekst", href: "/topp-50-reallonnsvekst" },
  { key: "averageBonusRank", label: "Bonus", href: "/topp-50-gjennomsnittlig-bonus" },
  { key: "oldestAverageAgeRank", label: "Eldste snittalder", href: "/topp-50-eldste-snittalder" },
  { key: "youngestAverageAgeRank", label: "Yngste snittalder", href: "/topp-50-yngste-snittalder" },
  { key: "employeeCountRank", label: "Arbeidstakere", href: "/topp-50-arbeidstakere" },
] as const satisfies ReadonlyArray<{ key: keyof OccupationHeroRankings; label: string; href: string }>;

export function getProfessionAwards(rankings: OccupationHeroRankings): ProfessionAward[] {
  return awardCategories.flatMap(({ key, label, href }) => {
    const rank = rankings[key];
    if (rank === undefined || !Number.isFinite(rank) || rank < 1 || rank > 50) return [];
    // Samme terskler og utvalgsrekkefølge som merkene på de aktive yrkessidene.
    return [{ href, label, rank, top: rank <= 10 ? 10 : 50 }];
  });
}
