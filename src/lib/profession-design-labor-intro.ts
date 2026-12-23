import { formatSalaryDecimal, formatSalaryNumber, formatStatisticsPeriod } from "@/lib/profession-design";
import { finiteDesignValue, type QuarterlyDesignPoint } from "@/lib/profession-design-sections";

/** Sammenligner siste publiserte kvartal med nøyaktig samme kvartal året før. */
export function buildLaborMarketYearIntro(points: QuarterlyDesignPoint[], occupationLabel: string): string {
  const occupation = occupationLabel.toLocaleLowerCase("nb-NO");
  const latest = points.filter((point) => /^\d{4}K[1-4]$/.test(point.periodCode))
    .reduce<QuarterlyDesignPoint | undefined>((last, point) => !last || point.periodCode > last.periodCode ? point : last, undefined);
  if (!latest) return `Tall for utviklingen i antall arbeidstakere blant ${occupation} i Norge det siste året er ikke tilgjengelige.`;

  const previousCode = latest.periodCode.replace(/^\d{4}/, (year) => String(Number(year) - 1));
  const current = finiteDesignValue(latest.all);
  const previous = finiteDesignValue(points.find((point) => point.periodCode === previousCode)?.all);
  const currentPeriod = formatStatisticsPeriod(latest.periodCode);
  const previousPeriod = formatStatisticsPeriod(previousCode);

  if (current === null) return `Antall arbeidstakere blant ${occupation} i Norge i ${currentPeriod} er ikke tilgjengelig, så utviklingen fra ${previousPeriod} kan ikke beregnes.`;
  if (previous === null) return `SSB registrerte ${formatSalaryNumber(current)} arbeidstakere blant ${occupation} i Norge i ${currentPeriod}. Sammenlignbare tall for ${previousPeriod} er ikke tilgjengelige, så utviklingen siste år kan ikke beregnes.`;

  const difference = current - previous;
  if (difference === 0) return `Antall arbeidstakere blant ${occupation} i Norge var uendret på ${formatSalaryNumber(current)} fra ${previousPeriod} til ${currentPeriod}.`;

  const direction = difference > 0 ? "økte" : "falt";
  const change = `${formatSalaryNumber(Math.abs(difference))} ${difference > 0 ? "flere" : "færre"} arbeidstakere`;
  const percentage = previous > 0 ? `, en ${difference > 0 ? "økning" : "nedgang"} på ${formatSalaryDecimal(Math.abs(difference / previous * 100))} % det siste året` : " det siste året";
  return `Antall arbeidstakere blant ${occupation} i Norge ${direction} fra ${formatSalaryNumber(previous)} i ${previousPeriod} til ${formatSalaryNumber(current)} i ${currentPeriod}. Det er ${change}${percentage}.`;
}
