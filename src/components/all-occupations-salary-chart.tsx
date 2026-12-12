"use client";

import { type KeyboardEvent, useId, useState } from "react";
import {
  formatCompactChartYear,
  useOccupationChartMobileLayout,
} from "@/components/occupation-chart-mobile";
import type { OccupationPurchasingPowerTimeSeries, OccupationSalaryTimeSeries } from "@/lib/types";

type AllOccupationsSalaryChartProps = {
  purchasingPowerSeries: OccupationPurchasingPowerTimeSeries;
  series: OccupationSalaryTimeSeries;
};

type ChartMode = "adjusted" | "nominal";
type SalaryPeriod = "annual" | "monthly" | "hourly";

const MONTHLY_WORK_HOURS = 162.5;

const currencyFormatter = new Intl.NumberFormat("nb-NO", {
  maximumFractionDigits: 0,
});

export function AllOccupationsSalaryChart({
  purchasingPowerSeries,
  series,
}: AllOccupationsSalaryChartProps) {
  const chartId = useId();
  const [chartMode, setChartMode] = useState<ChartMode>("nominal");
  const [salaryPeriod, setSalaryPeriod] = useState<SalaryPeriod>("monthly");
  const useMobileChartLayout = useOccupationChartMobileLayout();
  const [hoveredPeriodCode, setHoveredPeriodCode] = useState<string | null>(null);
  const [selectedPeriodCode, setSelectedPeriodCode] = useState<string | null>(null);
  const inflationIndexByPeriod = new Map(
    purchasingPowerSeries.points
      .filter((point) => point.inflationIndex !== undefined)
      .map((point) => [point.periodCode, point.inflationIndex as number] as const),
  );
  const latestInflationIndex = Array.from(inflationIndexByPeriod.values()).at(-1);
  const chartPoints = series.points
    .filter((point): point is typeof point & { valueAll: number } => point.valueAll !== undefined)
    .flatMap((point) => {
      const inflationIndex = inflationIndexByPeriod.get(point.periodCode);

      if (chartMode === "adjusted") {
        if (
          latestInflationIndex === undefined ||
          inflationIndex === undefined ||
          inflationIndex <= 0
        ) {
          return [];
        }

        return [
          {
            ...point,
            chartValue: convertMonthlySalary(
              point.valueAll * (latestInflationIndex / inflationIndex),
              salaryPeriod,
            ),
          },
        ];
      }

      return [
        {
          ...point,
          chartValue: convertMonthlySalary(point.valueAll, salaryPeriod),
        },
      ];
    });

  if (chartPoints.length === 0) {
    return null;
  }

  const latestPoint = chartPoints.at(-1);
  const minSalary = Math.min(...chartPoints.map((point) => point.chartValue));
  const maxSalary = Math.max(...chartPoints.map((point) => point.chartValue));
  const tickStep = getSalaryTickStep(salaryPeriod);
  const yMin = Math.floor(minSalary / tickStep) * tickStep;
  const yMax = Math.ceil(maxSalary / tickStep) * tickStep;
  const yRange = Math.max(yMax - yMin, 1);
  const chartWidth = useMobileChartLayout ? 390 : 1180;
  const chartHeight = useMobileChartLayout ? 390 : 500;
  const chartPadding = {
    top: useMobileChartLayout ? 30 : 56,
    right: useMobileChartLayout ? 86 : 140,
    bottom: useMobileChartLayout ? 58 : 86,
    left: useMobileChartLayout ? (salaryPeriod === "annual" ? 68 : 58) : salaryPeriod === "annual" ? 96 : 76,
  };
  const innerWidth = chartWidth - chartPadding.left - chartPadding.right;
  const innerHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const chartPointViews = chartPoints.map((point, index) => {
    const x =
      chartPadding.left +
      (chartPoints.length <= 1 ? 0 : (index / (chartPoints.length - 1)) * innerWidth);
    const y =
      chartPadding.top + innerHeight - ((point.chartValue - yMin) / yRange) * innerHeight;

    return { ...point, x, y };
  });
  const polylinePoints = chartPointViews.map((point) => `${point.x},${point.y}`).join(" ");
  const latestSalary = latestPoint?.chartValue;
  const activePeriodCode = hoveredPeriodCode ?? selectedPeriodCode;
  const activePoint = chartPointViews.find((point) => point.periodCode === activePeriodCode);
  const activePeriodLabel = activePoint ? formatPeriodLabel(activePoint.periodLabel) : "";
  const preferredTooltipX = activePoint
    ? activePoint.x > chartWidth / 2
      ? activePoint.x - 204
      : activePoint.x + 18
    : 0;
  const activeTooltipX = activePoint
    ? Math.min(Math.max(preferredTooltipX, 8), chartWidth - 194)
    : 0;
  const activeTooltipY =
    activePoint && activePoint.y < chartPadding.top + 72
      ? activePoint.y + 18
      : activePoint
        ? activePoint.y - 78
        : 0;
  const yAxisTicks = buildSalaryTicks(yMin, yMax, tickStep).map((value) => {
    const y = chartPadding.top + innerHeight - ((value - yMin) / yRange) * innerHeight;

    return { value, y };
  });
  const xAxisTicks = getYearTicks(chartPoints);

  return (
    <section className="relative left-1/2 w-screen -translate-x-1/2 bg-[#fafafa] px-5 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
      <div className="mx-auto w-full max-w-7xl">
        <figure className="not-prose overflow-hidden rounded-[6px] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]" aria-labelledby={`${chartId}-title`} aria-describedby={`${chartId}-description`}>
        <header className="px-5 pt-6 sm:px-7 sm:pt-7">
          <div>
            <h2 id={`${chartId}-title`} className="m-0 text-balance font-serif text-[1.35rem] font-semibold leading-[1.08] tracking-[-0.025em] text-slate-950 sm:text-[2.15rem]">
              Utvikling i median {getSalaryPeriodLabel(salaryPeriod).toLowerCase()} i Norge
            </h2>
            <p id={`${chartId}-description`} className="mb-0 mt-2 text-xs leading-relaxed text-slate-600 sm:text-base">
              {getChartDescription(salaryPeriod)}
            </p>

            <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
              <div
                aria-label="Velg lønnsperiode"
                className="grid w-full grid-cols-3 gap-1 rounded-full border border-slate-200 bg-white p-1 sm:inline-flex sm:w-fit"
                role="group"
              >
                <ChartOptionButton
                  active={salaryPeriod === "annual"}
                  label="Årslønn"
                  onClick={() => setSalaryPeriod("annual")}
                />
                <ChartOptionButton
                  active={salaryPeriod === "monthly"}
                  label="Månedslønn"
                  onClick={() => setSalaryPeriod("monthly")}
                />
                <ChartOptionButton
                  active={salaryPeriod === "hourly"}
                  label="Timelønn"
                  onClick={() => setSalaryPeriod("hourly")}
                />
              </div>

              <div
                aria-label="Velg kroneverdi"
                className="grid w-full grid-cols-2 gap-1 rounded-full border border-slate-200 bg-white p-1 sm:inline-flex sm:w-fit"
                role="group"
              >
                <ChartOptionButton
                  active={chartMode === "nominal"}
                  label="Vanlig lønn"
                  onClick={() => setChartMode("nominal")}
                />
                <ChartOptionButton
                  active={chartMode === "adjusted"}
                  label="Inflasjonsjustert"
                  onClick={() => setChartMode("adjusted")}
                />
              </div>
            </div>
          </div>
        </header>
        <div className="overflow-hidden px-1 sm:px-3">
          <svg
            aria-label={`Interaktivt linjediagram som viser median ${getSalaryPeriodLabel(salaryPeriod).toLowerCase()} for alle yrker over tid. Velg et kvartal for å se lønnsnivået.`}
            className="block w-full touch-manipulation"
            role="group"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          >
            <rect fill="#ffffff" height={chartHeight} width={chartWidth} />
            {yAxisTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  stroke="#dbe3e8"
                  x1={chartPadding.left}
                  x2={chartWidth - chartPadding.right}
                  y1={tick.y}
                  y2={tick.y}
                />
                <text
                  fill="#64748b"
                  fontSize={useMobileChartLayout ? "11" : "13"}
                  fontWeight="650"
                  textAnchor="end"
                  x={chartPadding.left - 14}
                  y={tick.y + 4}
                >
                  {formatAxisSalary(tick.value, salaryPeriod)}
                </text>
              </g>
            ))}

            {xAxisTicks.map((tick) => {
              const x =
                chartPadding.left +
                (chartPoints.length <= 1 ? 0 : (tick.index / (chartPoints.length - 1)) * innerWidth);

              return (
                <g key={tick.year}>
                  <line stroke="#94a3b8" x1={x} x2={x} y1={chartPadding.top + innerHeight} y2={chartPadding.top + innerHeight + 6} />
                  <text
                    fill="#64748b"
                    fontSize={useMobileChartLayout ? "10" : "14"}
                    fontWeight="650"
                    textAnchor="middle"
                    x={x}
                    y={chartHeight - 30}
                  >
                    {useMobileChartLayout ? formatCompactChartYear(tick.year) : tick.year}
                  </text>
                </g>
              );
            })}

            <polyline
              fill="none"
              points={polylinePoints}
              stroke="#0b376d"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={useMobileChartLayout ? "3" : "4"}
            />

            {chartPointViews.map((point) => {
              return (
                <g
                  key={point.periodCode}
                  aria-label={`${formatPeriodLabel(point.periodLabel)}: ${formatSalary(point.chartValue, salaryPeriod)}`}
                  className="cursor-pointer outline-none focus-visible:stroke-[#f59e0b] focus-visible:stroke-2"
                  onBlur={() => setHoveredPeriodCode(null)}
                  onClick={() => setSelectedPeriodCode(point.periodCode)}
                  onFocus={() => setHoveredPeriodCode(point.periodCode)}
                  onKeyDown={(event) => handlePointKeyDown(event, point.periodCode, setSelectedPeriodCode)}
                  onMouseEnter={() => setHoveredPeriodCode(point.periodCode)}
                  onMouseLeave={() => setHoveredPeriodCode(null)}
                  role="button"
                  tabIndex={0}
                >
                  <circle cx={point.x} cy={point.y} fill="transparent" r="15" />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    fill="#0b376d"
                    r={
                      activePeriodCode === point.periodCode
                        ? useMobileChartLayout
                          ? "5"
                          : "6"
                        : useMobileChartLayout
                          ? "3.5"
                          : "4.5"
                    }
                    stroke="#ffffff"
                    strokeWidth={
                      activePeriodCode === point.periodCode
                        ? useMobileChartLayout
                          ? "2.5"
                          : "3"
                        : "2.5"
                    }
                  />
                </g>
              );
            })}

            {activePoint ? (
              <g pointerEvents="none">
                <line
                  stroke="#94a3b8"
                  strokeDasharray="4 5"
                  x1={activePoint.x}
                  x2={activePoint.x}
                  y1={activePoint.y}
                  y2={chartPadding.top + innerHeight}
                />
                <rect
                  fill="#ffffff"
                  height="64"
                  rx="6"
                  stroke="#dbe3e8"
                  width="186"
                  x={activeTooltipX}
                  y={activeTooltipY}
                />
                <text
                  fill="#64748b"
                  fontSize="12"
                  fontWeight="700"
                  x={activeTooltipX + 12}
                  y={activeTooltipY + 22}
                >
                  {activePeriodLabel}
                </text>
                <text
                  fill="#0b376d"
                  fontSize="16"
                  fontWeight="800"
                  x={activeTooltipX + 12}
                  y={activeTooltipY + 46}
                >
                  {formatSalary(activePoint.chartValue, salaryPeriod)}
                </text>
              </g>
            ) : null}

            {latestPoint ? (
              <g>
                <line
                  stroke="#94a3b8"
                  x1={chartWidth - chartPadding.right}
                  x2={chartWidth - chartPadding.right + (useMobileChartLayout ? 8 : 12)}
                  y1={
                    chartPadding.top +
                    innerHeight -
                    ((latestPoint.chartValue - yMin) / yRange) * innerHeight
                  }
                  y2={
                    chartPadding.top +
                    innerHeight -
                    ((latestPoint.chartValue - yMin) / yRange) * innerHeight
                  }
                />
                <text
                  fill="#0b376d"
                  fontSize={useMobileChartLayout ? "12" : "16"}
                  fontWeight="800"
                  x={chartWidth - chartPadding.right + (useMobileChartLayout ? 12 : 18)}
                  y={
                    chartPadding.top +
                    innerHeight -
                    ((latestPoint.chartValue - yMin) / yRange) * innerHeight -
                    8
                  }
                >
                  {formatSalary(latestSalary, salaryPeriod)}
                </text>
              </g>
            ) : null}
          </svg>
        </div>
        <figcaption className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs leading-relaxed text-slate-600 sm:px-7 sm:text-sm">
          {chartMode === "adjusted" ? (
          <p className="mt-2">
            Inflasjonsjustert lønn viser hva tidligere lønnsnivå tilsvarer i dagens
            kroneverdi i siste tilgjengelige kvartal. Når linjen stiger, har lønnen økt mer enn prisveksten. Når
            linjen faller, har kjøpekraften blitt svakere selv om lønnen i kroner kan
            ha gått opp.
          </p>
          ) : null}
          <p className="mt-2 font-bold text-slate-700">
            Kilde: Statistisk sentralbyrå, <a className="underline underline-offset-2 hover:text-[#0b376d]" href={`https://www.ssb.no/statbank/table/${purchasingPowerSeries.salaryTableId}`}>tabell {purchasingPowerSeries.salaryTableId}</a>
            {chartMode === "adjusted" ? <> og <a className="underline underline-offset-2 hover:text-[#0b376d]" href={`https://www.ssb.no/statbank/table/${purchasingPowerSeries.inflationTableId}`}>konsumprisindeksen, tabell {purchasingPowerSeries.inflationTableId}</a></> : null}.
          </p>
        </figcaption>
        </figure>
      </div>
    </section>
  );
}

function handlePointKeyDown(
  event: KeyboardEvent<SVGGElement>,
  periodCode: string,
  setSelectedPeriodCode: (periodCode: string) => void,
) {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  event.preventDefault();
  setSelectedPeriodCode(periodCode);
}

function ChartOptionButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={`min-h-10 min-w-0 rounded-full border border-transparent px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b376d] motion-reduce:transition-none sm:px-4 sm:text-sm ${
        active
          ? "bg-[#0b376d] text-white"
          : "bg-white text-[#0b376d] hover:bg-slate-50"
      }`}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function formatSalary(value: number | undefined, salaryPeriod: SalaryPeriod) {
  if (value === undefined) {
    return ":";
  }

  const suffix = salaryPeriod === "hourly" ? " kr/time" : " kr";
  return `${currencyFormatter.format(value)}${suffix}`;
}

function formatAxisSalary(value: number, salaryPeriod: SalaryPeriod) {
  const suffix = salaryPeriod === "hourly" ? " kr/t" : " kr";
  return `${value.toLocaleString("nb-NO", { maximumFractionDigits: 0 })}${suffix}`;
}

function formatPeriodLabel(label: string) {
  const quarterMatch = label.match(/^(\d{4})K([1-4])$/i);

  if (!quarterMatch) {
    return label;
  }

  const [, year, quarter] = quarterMatch;

  return `${quarter}. kvartal ${year}`;
}

function buildSalaryTicks(min: number, max: number, step: number) {
  const ticks: number[] = [];

  for (let value = min; value <= max; value += step) {
    ticks.push(value);
  }

  return ticks;
}

function convertMonthlySalary(value: number, salaryPeriod: SalaryPeriod) {
  if (salaryPeriod === "annual") {
    return value * 12;
  }

  if (salaryPeriod === "hourly") {
    return value / MONTHLY_WORK_HOURS;
  }

  return value;
}

function getSalaryTickStep(salaryPeriod: SalaryPeriod) {
  if (salaryPeriod === "annual") {
    return 50_000;
  }

  if (salaryPeriod === "hourly") {
    return 25;
  }

  return 5_000;
}

function getSalaryPeriodLabel(salaryPeriod: SalaryPeriod) {
  if (salaryPeriod === "annual") {
    return "Årslønn";
  }

  if (salaryPeriod === "hourly") {
    return "Timelønn";
  }

  return "Månedslønn";
}

function getChartDescription(salaryPeriod: SalaryPeriod) {
  if (salaryPeriod === "annual") {
    return "Diagrammet viser beregnet årslønn for alle yrker samlet, basert på månedslønn multiplisert med 12.";
  }

  if (salaryPeriod === "hourly") {
    return `Diagrammet viser estimert timelønn basert på ${MONTHLY_WORK_HOURS.toLocaleString("nb-NO")} arbeidstimer per måned.`;
  }

  return "Diagrammet viser månedslønn for alle yrker samlet.";
}

function getYearTicks(points: Array<{ periodLabel: string }>) {
  const seenYears = new Set<string>();

  return points.flatMap((point, index) => {
    const year = point.periodLabel.match(/^(\d{4})/)?.[1];

    if (!year || seenYears.has(year)) {
      return [];
    }

    seenYears.add(year);
    return [{ year, index }];
  });
}
