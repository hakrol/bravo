import type { QuarterlyRealWageDataset, QuarterlyRealWagePoint } from "@/lib/quarterly-real-wage";
import { calculateRealWageGrowth } from "@/lib/real-wage-growth";

export type GenderKey = "all" | "women" | "men";

export type SalaryCompositionGroup = {
  key: GenderKey;
  label: string;
  contracted: number | null;
  irregular: number | null;
  bonus: number | null;
  overtime: number | null;
  total: number | null;
};

export type SalaryCompositionData = {
  year?: string;
  groups: SalaryCompositionGroup[];
};

export type GenderComparisonData = {
  year?: string;
  women: number | null;
  men: number | null;
  /** Menns median minus kvinners median. */
  difference: number | null;
  /** Forskjellen som prosent av menns median. */
  percent: number | null;
  history: GenderGapHistoryPoint[];
};

export type GenderGapHistoryPoint = {
  year: number;
  women: number | null;
  men: number | null;
  /** Positiv verdi betyr lavere median for kvinner. */
  difference: number | null;
  /** Signert forskjell, med menns median som referanse. */
  percent: number | null;
};

export type QuarterlyDesignPoint = {
  periodCode: string;
  all: number | null;
  women: number | null;
  men: number | null;
  /** Årsendring i median månedslønn for alle, i prosent. */
  nominal?: number | null;
  nominalWomen?: number | null;
  nominalMen?: number | null;
  /** Årsendring i konsumprisene, i prosent. */
  inflation?: number | null;
  inflationWomen?: number | null;
  inflationMen?: number | null;
};

export type PurchasingPowerData = {
  points: QuarterlyDesignPoint[];
  latest: QuarterlyDesignPoint | null;
  summaries: PurchasingPowerSummary[];
};

export type PurchasingPowerSummary = {
  years: 1 | 5 | 10;
  startPeriodCode: string;
  endPeriodCode: string;
  value: number | null;
  women: number | null;
  men: number | null;
};

export type LaborMarketData = {
  workers: QuarterlyDesignPoint[];
  age: QuarterlyDesignPoint[];
  hours: QuarterlyDesignPoint[];
};

export type RelatedOccupation = {
  label: string;
  href: string;
  median: number | null;
  year: string | null;
};

export type ProfessionFaqItem = {
  question: string;
  answer: string;
};

/** Bevarer publiserte nullverdier og skiller dem fra manglende/skjulte tall. */
export function finiteDesignValue(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Kildens kvartaler beholdes; funksjonen setter aldri inn erstatningspunkter. */
export function sortQuarterlyDesignPoints(points: QuarterlyDesignPoint[]): QuarterlyDesignPoint[] {
  return points.filter((point) => /^\d{4}K[1-4]$/.test(point.periodCode))
    .sort((left, right) => left.periodCode.localeCompare(right.periodCode));
}

/** Bruker median månedslønn og KPI i samme referansemåned, nøyaktig ett år tilbake. */
export function buildMedianPurchasingPowerData(dataset: QuarterlyRealWageDataset): PurchasingPowerData {
  if (dataset.salaryMeasure !== "MedianMndLonn") {
    throw new Error("Kjøpekraftseksjonen krever median månedslønn.");
  }

  const byGender = new Map(["0", "2", "1"].map((genderCode) => [genderCode, new Map(
    (dataset.series.find((series) => series.genderCode === genderCode && series.ageCode === "999D")?.points ?? [])
      .map((point) => [point.periodCode, point]),
  )]));
  const all = byGender.get("0")!;

  function growth(current: number | null | undefined, previous: number | null | undefined) {
    return typeof current === "number" && Number.isFinite(current) && current > 0
      && typeof previous === "number" && Number.isFinite(previous) && previous > 0
      ? (current / previous - 1) * 100 : null;
  }

  function change(current: QuarterlyRealWagePoint | undefined, previous: QuarterlyRealWagePoint | undefined) {
    const nominal = growth(current?.salary, previous?.salary);
    const inflation = growth(current?.cpi, previous?.cpi);
    return {
      nominal,
      inflation,
      real: nominal !== null && inflation !== null ? calculateRealWageGrowth(nominal, inflation) : null,
    };
  }

  const points = sortQuarterlyDesignPoints([...all.keys()].map((periodCode) => {
    const previousPeriodCode = periodCode.replace(/^\d{4}/, (year) => String(Number(year) - 1));
    const total = change(all.get(periodCode), all.get(previousPeriodCode));
    const women = byGender.get("2")!;
    const men = byGender.get("1")!;
    const womenChange = change(women.get(periodCode), women.get(previousPeriodCode));
    const menChange = change(men.get(periodCode), men.get(previousPeriodCode));
    return {
      periodCode,
      all: total.real,
      women: womenChange.real,
      men: menChange.real,
      nominal: total.nominal,
      inflation: total.inflation,
      nominalWomen: womenChange.nominal,
      nominalMen: menChange.nominal,
      inflationWomen: womenChange.inflation,
      inflationMen: menChange.inflation,
    };
  }));

  const endPeriodCode = [...all.keys()].sort().at(-1);
  // Alle horisonter har samme publiserte sluttkvartal, også ved manglende tall.
  // Samlet realendring beregnes fra lønns- og KPI-nivåene, aldri ved å summere årsvekst.
  const summaries: PurchasingPowerSummary[] = endPeriodCode ? ([1, 5, 10] as const).map((years) => {
    const startPeriodCode = endPeriodCode.replace(/^\d{4}/, (year) => String(Number(year) - years));
    const women = byGender.get("2")!;
    const men = byGender.get("1")!;
    return { years, startPeriodCode, endPeriodCode,
      value: change(all.get(endPeriodCode), all.get(startPeriodCode)).real,
      women: change(women.get(endPeriodCode), women.get(startPeriodCode)).real,
      men: change(men.get(endPeriodCode), men.get(startPeriodCode)).real,
    };
  }) : [];

  return { points, latest: points.findLast((point) => point.all !== null) ?? null, summaries };
}
