"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { formatChartQuarter, formatSalaryChange, formatSalaryDecimal, formatSalaryNumber, formatStatisticsPeriod } from "@/lib/profession-design";
import { quarterIndex } from "@/lib/quarterly-real-wage";
import type { SalaryGender } from "@/lib/profession-design";
import { chartGenderStyles } from "./chart-gender-palette";
import { ChartRevealClip } from "./chart-reveal-clip";
import { useChartReveal } from "./use-chart-reveal";
import base from "./profession-design.module.css";
import styles from "./quarterly.module.css";

export type QuarterlyMetric = "purchasingPower" | "workers" | "age" | "hours";
export type QuarterlyPlotPoint = { periodCode: string; value: number | null; nominal?: number | null; inflation?: number | null };

export const quarterPosition = quarterIndex;

export function formatQuarterlyValue(value: number | null | undefined, metric: QuarterlyMetric) {
  if (value == null) return "Ikke tilgjengelig";
  if (metric === "purchasingPower") return formatSalaryChange(value);
  if (metric === "workers") return `${formatSalaryNumber(value)} personer`;
  return `${formatSalaryDecimal(value)} ${metric === "age" ? "år" : "timer per uke"}`;
}

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(value, 0.01)));
  return ([1, 2, 2.5, 5, 10].find((step) => step * magnitude >= value) ?? 10) * magnitude;
}

export function QuarterlyChart({ points, metric, label, gender = "all" }: { points: QuarterlyPlotPoint[]; metric: QuarterlyMetric; label: string; gender?: SalaryGender }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const clipId = `${id}-reveal`;
  const [{ width, measured }, setMeasurement] = useState({ width: 720, measured: false });
  const dataKey = useMemo(() => JSON.stringify({ points, metric, gender }), [points, metric, gender]);
  const selectionIdentity = useMemo(() => ({ dataKey }), [dataKey]);
  const [selection, setSelection] = useState<{ identity: typeof selectionIdentity; period: string; exploring: boolean } | null>(null);
  const selectedPeriod = selection?.identity === selectionIdentity ? selection.period : null;
  const exploring = selection?.identity === selectionIdentity && selection.exploring;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = entry.contentRect.width;
      if (nextWidth > 0) setMeasurement((current) => current.measured && current.width === nextWidth ? current : { width: nextWidth, measured: true });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const values = points.flatMap((point) => point.value === null ? [] : [point.value]);
  const bars = metric === "purchasingPower";
  const low = values.length ? Math.min(...values, ...(bars ? [0] : [])) : 0;
  const high = values.length ? Math.max(...values, ...(bars ? [0] : [])) : 1;
  const step = niceStep(Math.max(high - low, Math.abs(high) * 0.08, 0.1) / 4);
  const min = Number.isFinite(low) ? (bars ? Math.floor((low - step * 0.2) / step) : Math.max(0, Math.floor((low - step * 0.2) / step))) * step : 0;
  const max = Number.isFinite(high) ? Math.max(min + step, Math.ceil((high + step * 0.2) / step) * step) : 1;
  const height = 350;
  const left = width < 440 ? 52 : 70;
  const right = 22;
  const top = 24;
  const bottom = height - 48;
  const plotWidth = Math.max(1, width - left - right);
  const first = points[0];
  const last = points.at(-1);
  const firstPosition = first ? quarterPosition(first.periodCode) : 0;
  const lastPosition = last ? quarterPosition(last.periodCode) : firstPosition;
  const span = Math.max(1, lastPosition - firstPosition + 1);
  const x = (period: string) => left + (quarterPosition(period) - firstPosition + 0.5) / span * plotWidth;
  const y = (value: number) => top + (max - value) / (max - min) * (bottom - top);
  const selectedIndex = Math.max(0, points.findIndex((point) => point.periodCode === (selectedPeriod ?? last?.periodCode)));
  const selected = points[selectedIndex];
  const ticks = Array.from({ length: Math.min(12, Math.round((max - min) / step) + 1) }, (_, index) => min + index * step);
  const labelCount = width < 440 ? 3 : 5;
  const labelPoints = points.filter((point, index) => index === 0 || index === points.length - 1 || (quarterPosition(point.periodCode) - firstPosition) % Math.max(1, Math.ceil(span / labelCount)) === 0)
    .filter((point, index) => index === 0 || point === last || Math.abs(x(point.periodCode) - x(last!.periodCode)) > 55)
    .filter((point, index, candidates) => index === 0 || Math.abs(x(point.periodCode) - x(candidates[index - 1].periodCode)) > 52);
  const path = points.map((point, index) => {
    const position = quarterPosition(point.periodCode);
    if (point.value === null) return "";
    const previous = points[index - 1];
    const command = previous?.value != null && position === quarterPosition(previous.periodCode) + 1 ? "L" : "M";
    return `${command}${x(point.periodCode)},${y(point.value)}`;
  }).join(" ");
  const { completeReveal } = useChartReveal({
    containerRef: ref,
    ready: measured && values.some(Number.isFinite),
    dataKey,
    geometryKey: `${width}-${height}`,
  });

  function selectPointer(event: PointerEvent<SVGSVGElement>) {
    completeReveal();
    if (!points.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - bounds.left) / bounds.width * width;
    const closest = points.reduce((best, point) => Math.abs(x(point.periodCode) - pointerX) < Math.abs(x(best.periodCode) - pointerX) ? point : best);
    setSelection({ identity: selectionIdentity, period: closest.periodCode, exploring: true });
  }

  function selectKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    completeReveal();
    const index = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1
      : event.key === "ArrowLeft" ? Math.max(0, selectedIndex - 1)
        : event.key === "ArrowRight" ? Math.min(points.length - 1, selectedIndex + 1) : null;
    if (index === null || !points[index]) return;
    event.preventDefault();
    setSelection({ identity: selectionIdentity, period: points[index].periodCode, exploring: true });
  }

  const valueText = (value: number | null | undefined) => formatQuarterlyValue(value, metric);
  const selectedText = selected ? `${formatStatisticsPeriod(selected.periodCode)}: ${valueText(selected.value)}${bars ? `, lønnsvekst ${formatQuarterlyValue(selected.nominal, "purchasingPower")}, prisvekst ${formatQuarterlyValue(selected.inflation, "purchasingPower")}` : ""}` : "Ingen data er tilgjengelige.";

  return <figure className={styles.figure} style={chartGenderStyles[gender]} data-chart-gender={gender}>
    <div ref={ref} className={styles.chart} role="group" tabIndex={0} aria-label={label} aria-describedby={`${id}-help`} data-animated-chart={bars ? "bars" : "line"}
      onPointerEnter={completeReveal} onFocus={completeReveal} onKeyDown={selectKeyboard} onBlur={() => setSelection(null)}>
      <p id={`${id}-help`} className={base.srOnly}>Kvartalsdata. Bruk piltastene, Home og End for å utforske grafen. Manglende tall vises som hull. Alle verdiene finnes i tabellen under.</p>
      {values.length ? <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`${id}-title ${id}-description`} data-chart-svg
        onPointerMove={selectPointer} onPointerDown={selectPointer}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }}>
        <title id={`${id}-title`}>{label}</title>
        <desc id={`${id}-description`}>{bars ? `Stolpene viser reallønnsendring mot samme kvartal året før. Stolper over null viser økt kjøpekraft; stolper under null viser redusert kjøpekraft${gender === "all" ? " i rødt" : " med en mørkere nyanse"}.` : "Linjen viser kvartalsvise observasjoner. Linjen brytes der data mangler."} {first ? formatStatisticsPeriod(first.periodCode) : ""} til {last ? formatStatisticsPeriod(last.periodCode) : ""}.</desc>
        <defs><ChartRevealClip id={clipId} x={left - 4} width={plotWidth + 8} height={height} /></defs>
        {ticks.map((tick) => <g key={tick}>
          <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} className={base.gridline} />
          <text x={left - 10} y={y(tick)} dy=".35em" textAnchor="end" className={styles.axis}>{metric === "workers" ? formatSalaryNumber(tick) : formatSalaryDecimal(tick)}{bars ? " %" : ""}</text>
        </g>)}
        {bars ? <line x1={left} x2={width - right} y1={y(0)} y2={y(0)} className={styles.zero} /> : null}
        <g data-chart-visual style={chartGenderStyles[gender]}>
          <g clipPath={`url(#${clipId})`}>
            {bars ? points.map((point) => point.value === null ? null : <rect key={point.periodCode} x={x(point.periodCode) - Math.min(30, plotWidth / span * .64) / 2}
              width={Math.min(30, plotWidth / span * .64)} y={Math.min(y(point.value), y(0))} height={Math.max(point.value === 0 ? 1.5 : 0, Math.abs(y(point.value) - y(0)))}
              rx="1.5" fill={point.value < 0 ? "var(--chart-series-negative)" : "var(--chart-series)"} opacity={exploring && point.periodCode !== selected?.periodCode ? .5 : 1} />) : <>
              <path d={path} className={base.chartLine} />
              {points.map((point) => point.value === null || point === last ? null : <circle key={point.periodCode} cx={x(point.periodCode)} cy={y(point.value)} r={point === selected && exploring ? 5.5 : 2.3} className={base.chartDot} />)}
            </>}
          </g>
          {!bars && last?.value != null && Number.isFinite(last.value) ? <g data-chart-marker data-chart-series-index="0" data-chart-marker-x={x(last.periodCode)} data-chart-marker-y={y(last.value)}>
            <circle cx={x(last.periodCode)} cy={y(last.value)} r={5.5} className={base.chartDot} />
          </g> : null}
        </g>
        {exploring && selected ? <line x1={x(selected.periodCode)} x2={x(selected.periodCode)} y1={top} y2={bottom} className={base.crosshair} /> : null}
        {labelPoints.map((point) => <text key={point.periodCode} x={x(point.periodCode)} y={bottom + 28} textAnchor="middle" className={styles.axis}>{formatChartQuarter(point.periodCode)}</text>)}
      </svg> : <p className={styles.noData}>Tall er ikke tilgjengelige for dette utvalget.</p>}
      {exploring && selected ? <div className={styles.tooltip} aria-hidden="true" style={{ left: `clamp(4px, ${(x(selected.periodCode) / width * 100)}%, calc(100% - 216px))` }}>
        <span>{formatChartQuarter(selected.periodCode)}</span>
        {bars ? <dl><div><dt>Lønnsvekst</dt><dd>{formatQuarterlyValue(selected.nominal, "purchasingPower")}</dd></div><div><dt>Prisvekst</dt><dd>{formatQuarterlyValue(selected.inflation, "purchasingPower")}</dd></div><div><dt>Reallønnsvekst</dt><dd>{valueText(selected.value)}</dd></div></dl> : <strong>{valueText(selected.value)}</strong>}
      </div> : null}
      <span className={base.srOnly} aria-live="polite" aria-atomic="true">{selectedText}</span>
    </div>
    <details className={`${base.dataTable} ${styles.table}`}>
      <summary>Vis tallene i tabell</summary>
      <table><caption>{label}{bars ? ". Endring mot samme kvartal året før." : ""}</caption>
        <thead><tr><th scope="col">Kvartal</th>{bars ? <><th scope="col">Lønnsvekst</th><th scope="col">Prisvekst</th></> : null}<th scope="col">{bars ? "Reallønnsvekst" : metric === "workers" ? "Arbeidstakere" : metric === "age" ? "Snittalder" : "Timer per uke"}</th></tr></thead>
        <tbody>{points.map((point) => <tr key={point.periodCode}><th scope="row">{formatChartQuarter(point.periodCode)}</th>{bars ? <><td>{formatQuarterlyValue(point.nominal, "purchasingPower")}</td><td>{formatQuarterlyValue(point.inflation, "purchasingPower")}</td></> : null}<td>{valueText(point.value)}</td></tr>)}</tbody>
      </table>
    </details>
  </figure>;
}
