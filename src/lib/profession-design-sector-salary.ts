import { formatSalary } from "@/lib/profession-design";
import type { OccupationSectorSalaryTimeSeries } from "@/lib/types";

export type SectorSalaryKey = "private" | "municipal" | "state";

export type SectorSalaryData = {
  year: string;
  sectors: { key: SectorSalaryKey; label: string; median: number }[];
};

const sectors = [
  { key: "private", label: "Privat sektor og offentlig eide foretak", field: "privateMedianAll" },
  { key: "municipal", label: "Kommunal forvaltning", field: "municipalMedianAll" },
  { key: "state", label: "Statsforvaltningen", field: "stateMedianAll" },
] as const;

function isPublishedMedian(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function buildSectorSalaryData(
  series: OccupationSectorSalaryTimeSeries | null | undefined,
): SectorSalaryData | null {
  const latest = series?.points
    .filter((point) => /^\d{4}$/.test(point.periodCode)
      && sectors.some(({ field }) => isPublishedMedian(point[field])))
    .sort((left, right) => Number(right.periodCode) - Number(left.periodCode))[0];
  if (!latest) return null;

  const publishedSectors = sectors.flatMap(({ key, label, field }) => {
    const median = latest[field];
    return isPublishedMedian(median) ? [{ key, label, median }] : [];
  });

  // Et nyere år med bare én sektor skal ikke erstattes av en eldre sammenligning.
  return publishedSectors.length >= 2 ? { year: latest.periodCode, sectors: publishedSectors } : null;
}

function joinSectorLabels(items: SectorSalaryData["sectors"]) {
  return new Intl.ListFormat("nb-NO", { style: "long", type: "conjunction" })
    .format(items.map(({ label }) => label.toLocaleLowerCase("nb-NO")));
}

export function buildSectorSalaryIntro(data: SectorSalaryData, occupationLabel: string): string {
  if (data.sectors.length < 2) return "";
  const occupation = occupationLabel.toLocaleLowerCase("nb-NO");
  const highest = Math.max(...data.sectors.map(({ median }) => median));
  const lowest = Math.min(...data.sectors.map(({ median }) => median));

  if (highest === lowest) {
    return `I ${data.year} er median månedslønn for ${occupation} lik i de publiserte sektorene: ${formatSalary(highest)}.`;
  }

  const highestLabels = joinSectorLabels(data.sectors.filter(({ median }) => median === highest));
  const lowestLabels = joinSectorLabels(data.sectors.filter(({ median }) => median === lowest));
  return `I ${data.year} er median månedslønn for ${occupation} høyest i ${highestLabels} (${formatSalary(highest)}) og lavest i ${lowestLabels} (${formatSalary(lowest)}). Forskjellen er ${formatSalary(highest - lowest)} i måneden.`;
}
