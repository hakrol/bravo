import "server-only";

import { getOccupationDetailViewModelBySlug } from "@/lib/occupation-detail-view-models";
import { getOccupationRankingData, selectOccupationHeroRankings } from "@/lib/occupation-hero-rankings";
import { getProfessionAwards } from "@/lib/profession-design-awards";
import { getProfessionMinimumWageData } from "@/lib/profession-design-minimum-wage";
import { buildSectorSalaryData } from "@/lib/profession-design-sector-salary";
import {
  getOccupationSalaryTimeSeries,
  OCCUPATION_MEDIAN_BASIC_MONTHLY_EARNINGS_FILTERS,
} from "@/lib/ssb";
import {
  formatSalary,
  formatSalaryChange,
  formatSalaryDecimal,
  formatSalaryNumber,
  formatStatisticsPeriod,
  getAnnualSalaryPoints,
  getAnnualGenderSalaryPoints,
  getDistributionGroup,
  getSalaryGrowth,
} from "@/lib/profession-design";
import { getSalaryGenderGap } from "@/lib/salary-gender-gap";
import { buildGenderGapHistory } from "@/lib/profession-design-gender-gap";
import { buildQuarterlyRealWageDataset } from "@/lib/quarterly-real-wage";
import { getStoredDataset, getStoredQuarterlySalaryDataset } from "@/lib/ssb-store";
import {
  buildMedianPurchasingPowerData,
  finiteDesignValue,
  sortQuarterlyDesignPoints,
  type GenderComparisonData,
  type LaborMarketData,
  type ProfessionFaqItem,
  type RelatedOccupation,
  type SalaryCompositionData,
} from "@/lib/profession-design-sections";

async function loadSharedStatistics() {
  const [nationalSeries, salary, inflation, rankings] = await Promise.all([
    getOccupationSalaryTimeSeries("0-9", OCCUPATION_MEDIAN_BASIC_MONTHLY_EARNINGS_FILTERS),
    getStoredQuarterlySalaryDataset("occupationQuarterlySalaryTimeSeries"),
    getStoredDataset("inflationQuarterSeries"),
    getOccupationRankingData(),
  ]);
  const nationalByYear = new Map(getAnnualSalaryPoints(nationalSeries).map((point) => [point.year, point.value]));
  return { nationalByYear, salary, inflation, rankings };
}

// Del de genererte filene og rangeringen av alle yrker mellom sidene i samme
// produksjonsprosess. Datoavhengige minstelønnssatser velges separat nedenfor.
let sharedStatistics: ReturnType<typeof loadSharedStatistics> | undefined;
function getSharedStatistics() {
  if (process.env.NODE_ENV !== "production") return loadSharedStatistics();
  return sharedStatistics ??= loadSharedStatistics().catch((error) => {
    sharedStatistics = undefined;
    throw error;
  });
}

export async function getProfessionDesignData(slug: string) {
  const detail = await getOccupationDetailViewModelBySlug(slug);
  if (!detail) return null;
  const occupationLabel = detail.detailPage.label;
  const sentenceLabel = occupationLabel.toLocaleLowerCase("nb-NO");

  const points = getAnnualSalaryPoints(detail.data.medianBasicSalarySeries);
  const latest = points.at(-1);

  const { occupationCode } = detail.detailPage;
  const { nationalByYear, salary, inflation, rankings } = await getSharedStatistics();
  const quarterlyMedian = buildQuarterlyRealWageDataset(salary, inflation, occupationCode, "MedianMndLonn");
  const comparisonPoints = points.map((point) => ({
    ...point, comparison: nationalByYear.get(point.year),
  }));
  const nationalFiveYearGrowth = comparisonPoints.at(-1)?.comparison === undefined ? null : getSalaryGrowth(comparisonPoints.flatMap((point) =>
    point.comparison === undefined ? [] : [{ year: point.year, value: point.comparison }],
  ), 5);
  const distribution = detail.data.distribution;
  const groups = [
    getDistributionGroup("all", "Alle", `${sentenceLabel} i Norge`, distribution?.total),
    getDistributionGroup("women", "Kvinner", `kvinnene i yrkesgruppen ${sentenceLabel}`, distribution?.women),
    getDistributionGroup("men", "Menn", `mennene i yrkesgruppen ${sentenceLabel}`, distribution?.men),
  ].filter((group) => group !== null);

  const contractedDistribution = detail.data.contractedDistribution;
  const supplementAverage = detail.data.supplementAverage;
  const compositionYear = distribution?.periodLabel
    ?? contractedDistribution?.periodLabel
    ?? supplementAverage?.periodLabel;
  const salaryComposition: SalaryCompositionData = {
    year: compositionYear,
    groups: ([
      { key: "all", label: "Alle", sourceKey: "total" },
      { key: "women", label: "Kvinner", sourceKey: "women" },
      { key: "men", label: "Menn", sourceKey: "men" },
    ] as const).map(({ key, label, sourceKey }) => {
      // Komponentene kan bare sammenlignes når statistikkåret er det samme.
      const contracted = compositionYear && contractedDistribution?.periodLabel === compositionYear
        ? contractedDistribution[sourceKey] : undefined;
      const supplement = compositionYear && supplementAverage?.periodLabel === compositionYear
        ? supplementAverage[sourceKey] : undefined;
      const total = compositionYear && distribution?.periodLabel === compositionYear
        ? distribution[sourceKey] : undefined;
      return {
        key,
        label,
        contracted: finiteDesignValue(contracted?.average),
        irregular: finiteDesignValue(supplement?.irregularAdditions),
        bonus: finiteDesignValue(supplement?.bonus),
        overtime: finiteDesignValue(supplement?.overtime),
        total: finiteDesignValue(total?.average),
      };
    }),
  };

  const women = finiteDesignValue(distribution?.women?.median);
  const men = finiteDesignValue(distribution?.men?.median);
  const gap = women !== null && men !== null && men > 0
    ? getSalaryGenderGap({ year: Number(distribution?.periodLabel), women, men }) : null;
  const genderComparison: GenderComparisonData = {
    year: distribution?.periodLabel,
    women,
    men,
    difference: gap?.difference ?? null,
    percent: gap?.percent ?? null,
    history: buildGenderGapHistory(detail.data.medianBasicSalarySeries),
  };

  const purchasingPower = buildMedianPurchasingPowerData(quarterlyMedian);
  const labor = detail.data.laborMarketStats;
  const laborMarket: LaborMarketData = {
    workers: sortQuarterlyDesignPoints((labor?.workforcePoints ?? []).map((point) => ({
      periodCode: point.periodCode,
      all: finiteDesignValue(point.employeesAll),
      women: finiteDesignValue(point.employeesWomen),
      men: finiteDesignValue(point.employeesMen),
    }))),
    age: sortQuarterlyDesignPoints((labor?.ageSeries ?? []).map((point) => ({
      periodCode: point.periodCode,
      all: finiteDesignValue(point.averageAll),
      women: finiteDesignValue(point.averageWomen),
      men: finiteDesignValue(point.averageMen),
    }))),
    hours: sortQuarterlyDesignPoints((labor?.workingHoursSeries ?? []).map((point) => ({
      periodCode: point.periodCode,
      all: finiteDesignValue(point.hoursAll),
      women: finiteDesignValue(point.hoursWomen),
      men: finiteDesignValue(point.hoursMen),
    }))),
  };
  // relatedRows bygges fra medianOverview i samme distribusjonssnapshot.
  const relatedOccupations: RelatedOccupation[] = detail.data.relatedRows.map((row) => ({
    label: row.occupationLabel,
    href: row.href,
    median: finiteDesignValue(row.medianAll),
    year: detail.data.medianOverview.periodLabel ?? null,
  }));
  const latestWorkers = laborMarket.workers.findLast((point) => point.all !== null);
  const latestAge = laborMarket.age.findLast((point) => point.all !== null);
  const faq: ProfessionFaqItem[] = [
    {
      question: `Hva er årslønnen for ${sentenceLabel}?`,
      answer: latest
        ? `Median månedslønn på ${formatSalary(latest.value)} i ${latest.year} tilsvarer ${formatSalary(latest.value * 12)} i året. Årsbeløpet er månedslønnen ganget med 12, før skatt. Det er et omregnet beløp, ikke en egen måling av utbetalt årslønn.`
        : `SSB har ikke publisert en median månedslønn som vi kan bruke til å beregne årslønn for ${sentenceLabel}.`,
    },
    {
      question: `Hva er lønnsforskjellen mellom kvinner og menn blant ${sentenceLabel}?`,
      answer: women !== null && men !== null && gap
        ? `I ${distribution?.periodLabel} var median månedslønn ${formatSalary(women)} for kvinner og ${formatSalary(men)} for menn. ${gap.difference === 0 ? "Medianene var like." : `Kvinners median var ${formatSalary(gap.absoluteDifference)} ${gap.difference > 0 ? "lavere" : "høyere"} enn menns, en forskjell på ${formatSalaryDecimal(Math.abs(gap.percent))} prosent med menns median som referanse.`} Statistikken isolerer ikke betydningen av erfaring, stilling eller arbeidsgiver.`
        : "Sammenlignbare medianer for kvinner og menn er ikke tilgjengelige i denne statistikken.",
    },
    {
      question: `Har kjøpekraften blant ${sentenceLabel} økt?`,
      answer: purchasingPower.summaries.some((summary) => summary.value !== null)
        ? `${purchasingPower.summaries.map((summary) => `Samlet endring siste ${summary.years === 1 ? "år" : `${summary.years} år`} (${formatStatisticsPeriod(summary.startPeriodCode)}–${formatStatisticsPeriod(summary.endPeriodCode)}): ${summary.value === null ? "ikke tilgjengelig" : formatSalaryChange(summary.value)}.`).join(" ")} Beregningen bruker median samlet månedslønn justert med konsumprisindeksen for kvartalets midtmåned.`
        : `Sammenlignbare tall for lønnsvekst og prisvekst er ikke tilgjengelige for ${sentenceLabel}.`,
    },
    {
      question: `Hvor mange jobber som ${sentenceLabel} i Norge?`,
      answer: latestWorkers?.all !== null && latestWorkers?.all !== undefined
        ? `SSB registrerte ${formatSalaryNumber(latestWorkers.all)} arbeidstakere blant ${sentenceLabel} i ${formatStatisticsPeriod(latestWorkers.periodCode)}. Tallet gjelder personer; antall arbeidsforhold er et eget mål, siden én person kan ha flere jobber.`
        : `Antall arbeidstakere blant ${sentenceLabel} er ikke tilgjengelig i denne statistikken.`,
    },
    {
      question: `Hva er gjennomsnittsalderen til ${sentenceLabel}?`,
      answer: latestAge?.all !== null && latestAge?.all !== undefined
        ? `Gjennomsnittsalderen var ${formatSalaryDecimal(latestAge.all)} år i ${formatStatisticsPeriod(latestAge.periodCode)}. Tallet beskriver alderen til arbeidstakerne i yrkesgruppen, og sier ikke hvor mange års erfaring de har i yrket.`
        : `Gjennomsnittsalderen for ${sentenceLabel} er ikke tilgjengelig i denne statistikken.`,
    },
    {
      question: "Hva betyr medianlønn, gjennomsnittslønn og avtalt lønn?",
      answer: "Medianlønn er lønnen i midten: halvparten tjener mindre og halvparten mer. Gjennomsnittslønn er summen av lønningene delt på antall lønninger. SSBs samlede månedslønn omfatter avtalt lønn, uregelmessige tillegg og bonus. Overtidsbetaling kommer i tillegg og inngår ikke i dette månedslønnsbegrepet. Lønnstallene er før skatt og er omregnet til heltidsekvivalenter. Medianer for lønnskomponenter kan ikke summeres.",
    },
  ];

  return {
    occupationLabel,
    awards: getProfessionAwards(selectOccupationHeroRankings(rankings, occupationCode)),
    occupationDescription: detail.occupationDescription?.intro ?? null,
    points,
    heroSalaryPoints: getAnnualGenderSalaryPoints(detail.data.medianBasicSalarySeries),
    latest,
    historical: latest !== undefined && latest.year < Math.max(...nationalByYear.keys()),
    yearGrowth: getSalaryGrowth(points, 1),
    fiveYearGrowth: getSalaryGrowth(points, 5),
    nationalFiveYearGrowth,
    comparisonPoints,
    groups,
    distributionYear: distribution?.periodLabel,
    minimumWage: getProfessionMinimumWageData(occupationCode),
    workforce: detail.data.laborMarketStats?.latest ?? null,
    age: detail.data.laborMarketStats?.age ?? null,
    salaryComposition,
    sectorSalary: buildSectorSalaryData(detail.data.sectorSalarySeries),
    genderComparison,
    purchasingPower,
    laborMarket,
    relatedOccupations,
    faq,
  };
}
