"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { convertMonthlySalary, formatSalary, formatSalaryNumber, getSalaryChartPaths } from "@/lib/profession-design";
import type { SalaryGender, SalarySeriesPoint, SalaryUnit } from "@/lib/profession-design";
import { chartGenderStyles } from "./chart-gender-palette";
import { ChartRevealClip } from "./chart-reveal-clip";
import { useChartReveal } from "./use-chart-reveal";
import styles from "./profession-design.module.css";

type SalaryChartProps = {
  points: SalarySeriesPoint[];
  label: string;
  occupationLabel: string;
  unit?: SalaryUnit;
  comparison?: boolean;
  gender?: SalaryGender;
};

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, value)));
  return ([1, 2, 2.5, 5, 10].find((step) => step * magnitude >= value) ?? 10) * magnitude;
}

export function SalaryChart({ points, label, occupationLabel, unit = "month", comparison = false, gender = "all" }: SalaryChartProps) {
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 640, height: comparison ? 340 : 460, measured: false });
  const hasPoints = points.length > 0;
  const availablePoints = points.filter((point) => point.value !== null);
  const hasValues = availablePoints.length >= 2;
  const dataKey = useMemo(() => JSON.stringify({ points, unit, comparison, gender }), [points, unit, comparison, gender]);
  const [interaction, setInteraction] = useState<{ dataKey: string; year: number | null; exploring: boolean }>({ dataKey, year: null, exploring: false });
  const currentInteraction = interaction.dataKey === dataKey;
  const selectedYear = currentInteraction ? interaction.year : null;
  const exploring = currentInteraction && interaction.exploring;
  if (!currentInteraction) setInteraction({ dataKey, year: null, exploring: false });
  const { completeReveal } = useChartReveal({
    containerRef,
    ready: size.measured && hasValues,
    dataKey,
    geometryKey: `${size.width}:${size.height}`,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height, measured: true });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [hasPoints]);

  if (!points.length) return <p>Ingen lønnsdata er tilgjengelige for perioden.</p>;

  const values = points.flatMap((point) => [
    ...(point.value !== null ? [convertMonthlySalary(point.value, unit)] : []),
    ...(comparison && point.comparison != null ? [convertMonthlySalary(point.comparison, unit)] : []),
  ]);
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const step = niceStep(Math.max(high - low, high * 0.08) / 4);
  const minimum = Math.max(0, Math.floor(low / step) * step);
  const maximum = Math.max(minimum + step, Math.ceil(high / step) * step);
  const left = unit === "year" ? (size.width < 440 ? 76 : 92) : size.width < 440 ? 57 : 76;
  const right = 19;
  const top = 34;
  const bottom = size.height - 43;
  const plotWidth = size.width - left - right;
  const first = points[0];
  const latest = points[points.length - 1];
  const selectedIndex = Math.max(0, points.findIndex((point) => point.year === (selectedYear ?? latest.year)));
  const selected = points[selectedIndex];
  const x = (year: number) => left + (latest.year === first.year ? 0.5 : (year - first.year) / (latest.year - first.year)) * plotWidth;
  const y = (value: number) => top + (maximum - convertMonthlySalary(value, unit)) / (maximum - minimum) * (bottom - top);
  const ticks = Array.from({ length: Math.round((maximum - minimum) / step) + 1 }, (_, index) => minimum + index * step);
  const labelEvery = Math.max(1, Math.ceil((latest.year - first.year) / (size.width < 440 ? 3 : 5)));

  const primaryPaths = getSalaryChartPaths(points, "value", x, y, bottom);
  const comparisonPaths = comparison ? getSalaryChartPaths(points, "comparison", x, y, bottom) : null;
  const isolatedPoints = (field: "value" | "comparison") => points.filter((point, index) => point[field] != null
    && point.year !== latest.year
    && !(points[index - 1]?.year === point.year - 1 && points[index - 1][field] != null)
    && !(points[index + 1]?.year === point.year + 1 && points[index + 1][field] != null));
  const formattedValue = (value: number | null | undefined) => value == null ? "Ikke tilgjengelig" : formatSalary(convertMonthlySalary(value, unit));
  const firstAvailable = availablePoints.at(0);
  const lastAvailable = availablePoints.at(-1);
  const description = `Medianlønn fra ${first.year} til ${latest.year}. ${occupationLabel}: ${firstAvailable && lastAvailable ? `${formattedValue(firstAvailable.value)} i ${firstAvailable.year} til ${formattedValue(lastAvailable.value)} i ${lastAvailable.year}.` : "Ingen tilgjengelige medianverdier."} ${comparison ? "Blå linje viser medianen for alle yrker på samme statistiske grunnlag." : "Linjen viser årlige observasjoner fra SSB. Manglende verdier bryter linjen."}`;

  function explorePointer(event: PointerEvent<SVGSVGElement>) {
    completeReveal();
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - bounds.left) / bounds.width * size.width;
    const closest = points.reduce((best, point) =>
      Math.abs(x(point.year) - pointerX) < Math.abs(x(best.year) - pointerX) ? point : best,
    );
    setInteraction({ dataKey, year: closest.year, exploring: true });
  }

  function exploreKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    completeReveal();
    if (event.key === "Escape") {
      setInteraction({ dataKey, year: null, exploring: false });
      return;
    }
    const index = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1
      : event.key === "ArrowLeft" ? Math.max(0, selectedIndex - 1)
        : event.key === "ArrowRight" ? Math.min(points.length - 1, selectedIndex + 1) : null;
    if (index === null) return;
    event.preventDefault();
    setInteraction({ dataKey, year: points[index].year, exploring: true });
  }

  const showTooltip = hasValues && (!comparison || exploring);
  const tooltipWidth = comparison ? 190 : 154;
  const tooltipLeft = Math.max(left, Math.min(x(selected.year) - tooltipWidth + 12, size.width - tooltipWidth - 4));
  const tooltipTop = Math.min(bottom - (comparison ? 110 : 76), Math.max(top + 6, selected.value === null ? top + 20 : y(selected.value) + 30));

  return (
    <figure className={styles.chartFigure} style={chartGenderStyles[gender]} data-chart-gender={gender}>
      {comparison ? <div className={styles.legend} aria-hidden="true">
        <span><i />{occupationLabel}</span>
        {points.some((point) => point.comparison != null) ? <span><i className={styles.blueSwatch} />Alle yrker</span> : null}
      </div> : null}
      <div ref={containerRef} className={`${styles.chart} ${comparison ? styles.comparisonChart : styles.overviewChart}`}
        data-animated-chart={comparison ? "comparison" : "annual"}
        data-chart-data-state={hasValues ? "available" : "unavailable"}
        role="group" tabIndex={0} aria-label={label} aria-describedby={`${id}-instructions`}
        onFocus={completeReveal}
        onKeyDown={exploreKeyboard}
        onBlur={() => setInteraction({ dataKey, year: null, exploring: false })}>
        <p id={`${id}-instructions`} className={styles.srOnly}>
          Årlige medianverdier. Bruk piltastene for å velge år, Home for første og End for siste år. Alle verdiene finnes også i tabellen nedenfor.
        </p>
        {hasValues ? <svg data-chart-svg viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-labelledby={`${id}-title ${id}-description`}
          onPointerEnter={completeReveal}
          onPointerMove={explorePointer} onPointerDown={explorePointer}
          onPointerLeave={(event) => { if (event.pointerType === "mouse") setInteraction({ dataKey, year: null, exploring: false }); }}>
          <title id={`${id}-title`}>{label}</title>
          <desc id={`${id}-description`}>{description}</desc>
          <defs>
            <ChartRevealClip id={`${id}-primary-reveal`} x={left - 4} width={plotWidth + 8} height={size.height} />
            {comparison ? <ChartRevealClip id={`${id}-comparison-reveal`} x={left - 4} width={plotWidth + 8} height={size.height} series={1} /> : null}
            {/* Stabile fargedefinisjoner beholder forrige gradient under filterets crossfade. */}
            {(["all", "women", "men"] as const).map((key) => <linearGradient key={key} id={`${id}-${key}-fill`} data-chart-gradient-gender={key} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={chartGenderStyles[key]["--chart-series"]} stopOpacity="0.22" />
              <stop offset="100%" stopColor={chartGenderStyles[key]["--chart-series"]} stopOpacity="0.02" />
            </linearGradient>)}
          </defs>
          {ticks.map((tick) => {
            const position = top + (maximum - tick) / (maximum - minimum) * (bottom - top);
            return <g key={tick}>
              <line x1={left} x2={size.width - right} y1={position} y2={position} className={styles.gridline} />
              <text x={left - 14} y={position} dy="0.35em" textAnchor="end" className={styles.axisText}>{formatSalaryNumber(tick)}</text>
            </g>;
          })}
          <g data-chart-visual style={chartGenderStyles[gender]}>
            {!comparison ? <g clipPath={`url(#${id}-primary-reveal)`}>
              <path d={primaryPaths.area} fill={`url(#${id}-${gender}-fill)`} />
            </g> : null}
            {showTooltip ? <line data-chart-crosshair x1={x(selected.year)} x2={x(selected.year)} y1={top} y2={bottom} className={styles.crosshair} /> : null}
            {comparison ? <g clipPath={`url(#${id}-comparison-reveal)`}>
              <path d={comparisonPaths!.line} className={`${styles.chartLine} ${styles.blueLine}`} />
              {isolatedPoints("comparison").map((point) => <circle key={point.year} cx={x(point.year)} cy={y(point.comparison!)} r="4" className={`${styles.chartDot} ${styles.blueDot}`} />)}
            </g> : null}
            <g clipPath={`url(#${id}-primary-reveal)`}>
              <path d={primaryPaths.line} className={styles.chartLine} />
              {isolatedPoints("value").map((point) => <circle key={point.year} cx={x(point.year)} cy={y(point.value!)} r="4" className={styles.chartDot} />)}
            </g>
            {latest.value !== null ? <g data-chart-marker data-chart-series-index="0" data-chart-marker-x={x(latest.year)} data-chart-marker-y={y(latest.value)}>
              {!comparison ? <circle cx={x(latest.year)} cy={y(latest.value)} r="16" fill="var(--chart-series)" fillOpacity="0.07" /> : null}
              <circle cx={x(latest.year)} cy={y(latest.value)} r="6.5" className={styles.chartDot} />
            </g> : null}
            {comparison && latest.comparison != null ? <g data-chart-marker data-chart-series-index="1" data-chart-marker-x={x(latest.year)} data-chart-marker-y={y(latest.comparison)}>
              <circle cx={x(latest.year)} cy={y(latest.comparison)} r="6.5" className={`${styles.chartDot} ${styles.blueDot}`} />
            </g> : null}
            {showTooltip && selected.year !== latest.year ? <>
              {selected.value !== null ? <g data-chart-marker data-chart-series-index="0" data-chart-marker-x={x(selected.year)} data-chart-marker-y={y(selected.value)}>
                <circle cx={x(selected.year)} cy={y(selected.value)} r="6" className={styles.chartDot} />
              </g> : null}
              {comparison && selected.comparison != null ? <g data-chart-marker data-chart-series-index="1" data-chart-marker-x={x(selected.year)} data-chart-marker-y={y(selected.comparison)}>
                <circle cx={x(selected.year)} cy={y(selected.comparison)} r="6" className={`${styles.chartDot} ${styles.blueDot}`} />
              </g> : null}
            </> : null}
          </g>
          {points.filter((point) => point.year === first.year || point.year === latest.year || (point.year - first.year) % labelEvery === 0).map((point) => <g key={point.year}>
            <line x1={x(point.year)} x2={x(point.year)} y1={bottom} y2={bottom + 7} className={styles.gridline} />
            <text x={x(point.year)} y={bottom + 29} textAnchor="middle" className={styles.axisText}>{point.year}</text>
          </g>)}
        </svg> : <p role="status">{firstAvailable
          ? `Kun ${firstAvailable.year} har publisert medianlønn i dette utvalget (${formattedValue(firstAvailable.value)}). Det trengs minst to år for å vise utviklingen.`
          : `Ingen lønnsdata er tilgjengelige for dette utvalget i perioden ${first.year}–${latest.year}.`}</p>}
        {showTooltip ? <div data-chart-tooltip className={styles.tooltip} style={{
          left: `clamp(4px, ${tooltipLeft / size.width * 100}%, calc(100% - ${tooltipWidth + 4}px))`,
          top: tooltipTop, width: tooltipWidth,
        }} aria-hidden="true">
          <span>{selected.year}</span>
          {comparison ? <small>{occupationLabel}</small> : null}
          <strong>{formattedValue(selected.value)}</strong>
          {comparison && selected.comparison != null ? <><small>Alle yrker</small><strong className={styles.blueValue}>{formattedValue(selected.comparison)}</strong></> : null}
        </div> : null}
        <span className={styles.srOnly} aria-live="polite" aria-atomic="true">
          {selected.year}: {occupationLabel} {formattedValue(selected.value)}{comparison && selected.comparison != null ? `, alle yrker ${formattedValue(selected.comparison)}` : ""}.
        </span>
      </div>
      <details className={styles.dataTable}>
        <summary>Vis tallene i tabell</summary>
        <table>
          <caption>{label} · {unit === "year" ? "beregnet årslønn" : unit === "hour" ? "beregnet timelønn" : "median månedslønn"}</caption>
          <thead><tr><th scope="col">År</th><th scope="col">{occupationLabel}</th>{comparison ? <th scope="col">Alle yrker</th> : null}</tr></thead>
          <tbody>{points.map((point) => <tr key={point.year}><th scope="row">{point.year}</th><td>{formattedValue(point.value)}</td>{comparison ? <td>{formattedValue(point.comparison)}</td> : null}</tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
