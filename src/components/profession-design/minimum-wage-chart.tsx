"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { MinimumWageCategoryData } from "@/lib/profession-design-minimum-wage";
import { buildMinimumWageStepPath, findMinimumWagePeriodIndex, formatMinimumWageDate, formatMinimumWageRate, minimumWagePeriodEnd, minimumWageTimestamp } from "@/lib/profession-design-minimum-wage-chart";
import { ChartRevealClip } from "./chart-reveal-clip";
import { useChartReveal } from "./use-chart-reveal";
import base from "./profession-design.module.css";
import styles from "./minimum-wage.module.css";

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(value, 0.01)));
  return ([1, 2, 2.5, 5, 10].find((step) => step * magnitude >= value) ?? 10) * magnitude;
}

export function MinimumWageChart({ category, asOf, industryLabel, identity }: { category: MinimumWageCategoryData; asOf: string; industryLabel: string; identity: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [{ width, measured }, setSize] = useState({ width: 720, measured: false });
  const dataKey = useMemo(() => JSON.stringify({ identity, periods: category.periods, asOf }), [identity, category.periods, asOf]);
  const [selection, setSelection] = useState<{ key: string; index: number } | null>(null);
  const index = selection?.key === dataKey ? selection.index : null;
  const selected = index === null ? null : category.periods[index];
  const periods = category.periods;
  const values = periods.flatMap((period) => period.hourlyRate !== null && Number.isFinite(period.hourlyRate) ? [period.hourlyRate] : []);
  const height = 350;
  const left = width < 440 ? 46 : 60;
  const right = 18;
  const top = 28;
  const bottom = height - 42;
  const plotWidth = Math.max(1, width - left - right);
  const start = minimumWageTimestamp(periods[0]?.effectiveFrom ?? asOf);
  const end = minimumWageTimestamp(asOf);
  const x = (time: number) => left + (end === start ? .5 : (time - start) / Math.max(1, end - start)) * plotWidth;
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const step = niceStep(Math.max(high - low, high * .08, 1) / 4);
  const min = Math.max(0, Math.floor((low - step * .2) / step) * step);
  const max = Math.max(min + step, Math.ceil((high + step * .2) / step) * step);
  const y = (value: number) => top + (max - value) / (max - min) * (bottom - top);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, item) => min + item * step);
  const path = buildMinimumWageStepPath(periods, asOf, x, y);
  const { completeReveal } = useChartReveal({ containerRef: ref, ready: measured && values.length > 0, dataKey, geometryKey: `${width}:${height}` });
  const label = `${industryLabel}: ${category.label}, historisk sats per time`;
  const firstYear = Number((periods[0]?.effectiveFrom ?? asOf).slice(0, 4));
  const lastYear = Number(asOf.slice(0, 4));
  const every = Math.max(1, Math.ceil((lastYear - firstYear) / (width < 440 ? 3 : 5)));
  const dateTicks = firstYear === lastYear
    ? [...new Set([periods[0]?.effectiveFrom, ...periods.slice(1).map((period) => period.effectiveFrom), asOf].filter((date): date is string => Boolean(date)))].filter((_, item, dates) => item === 0 || item === dates.length - 1 || dates.length <= 3)
    : [...new Set([periods[0]?.effectiveFrom ?? asOf, ...Array.from({ length: lastYear - firstYear }, (_, item) => `${firstYear + item + 1}-01-01`).filter((date) => Number(date.slice(0, 4)) < lastYear && Number(date.slice(0, 4)) % every === firstYear % every), asOf])];
  const visibleDateTicks = dateTicks.filter((date, item, dates) => item === 0 || item === dates.length - 1 || (x(end) - x(minimumWageTimestamp(date)) > 48 && x(minimumWageTimestamp(date)) - x(start) > 48));
  const lastPeriod = periods.at(-1);
  const marker = lastPeriod?.hourlyRate !== null && lastPeriod?.hourlyRate !== undefined && Number.isFinite(lastPeriod.hourlyRate) ? lastPeriod : null;
  const validity = selected ? `Fra ${formatMinimumWageDate(selected.effectiveFrom)}${selected.effectiveTo ? ` til ${formatMinimumWageDate(selected.effectiveTo)}` : ""}` : "";

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width;
      if (next > 0) setSize((current) => current.measured && current.width === next ? current : { width: next, measured: true });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function explorePointer(event: PointerEvent<SVGSVGElement>) {
    completeReveal();
    const bounds = event.currentTarget.getBoundingClientRect();
    const local = (event.clientX - bounds.left) / Math.max(1, bounds.width) * width;
    const time = start + Math.max(0, Math.min(1, (local - left) / plotWidth)) * (end - start);
    const match = findMinimumWagePeriodIndex(periods, asOf, time);
    setSelection(match < 0 ? null : { key: dataKey, index: match });
  }

  function exploreKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    completeReveal();
    if (event.key === "Escape") { setSelection(null); return; }
    const current = index ?? periods.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? periods.length - 1
      : event.key === "ArrowLeft" ? Math.max(0, current - 1) : event.key === "ArrowRight" ? Math.min(periods.length - 1, current + 1) : null;
    if (next === null || !periods[next]) return;
    event.preventDefault();
    setSelection({ key: dataKey, index: next });
  }

  return <figure className={styles.figure}>
    <div ref={ref} className={styles.chart} role="group" tabIndex={0} aria-label={label} aria-describedby={`${id}-help`} data-animated-chart="minimum-wage"
      onFocus={completeReveal} onKeyDown={exploreKeyboard} onBlur={() => setSelection(null)}>
      <p id={`${id}-help`} className={base.srOnly}>Bruk piltastene for å velge satsperiode, Home for første, End for siste og Escape for å lukke. Alle satsperiodene finnes i tabellen under.</p>
      {values.length ? <svg viewBox={`0 0 ${width} ${height}`} data-chart-svg role="img" aria-labelledby={`${id}-title ${id}-description`}
        onPointerEnter={completeReveal} onPointerMove={explorePointer} onPointerDown={explorePointer}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }}>
        <title id={`${id}-title`}>{label}</title>
        <desc id={`${id}-description`}>Trappelinjen følger de dokumenterte ikrafttredelsesdatoene og gyldighetsperiodene. Manglende satser vises som hull. Fra {formatMinimumWageDate(periods[0].effectiveFrom)} til {formatMinimumWageDate(asOf)}.</desc>
        <defs><ChartRevealClip id={`${id}-reveal`} x={left - 5} width={plotWidth + 10} height={height} /></defs>
        {ticks.map((tick) => <g key={tick}><line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} className={base.gridline} /><text x={left - 10} y={y(tick)} dy=".35em" textAnchor="end" className={styles.axis}>{tick.toLocaleString("nb-NO", { maximumFractionDigits: 1 })}</text></g>)}
        <g data-chart-visual>
          <g clipPath={`url(#${id}-reveal)`}>
            <path d={path} className={base.chartLine} data-minimum-wage-path />
            {periods.map((period) => period.hourlyRate === null || !Number.isFinite(period.hourlyRate) ? null : <circle key={period.effectiveFrom} cx={x(minimumWageTimestamp(period.effectiveFrom))} cy={y(period.hourlyRate)} r="2.5" className={base.chartDot} data-minimum-wage-point-date={period.effectiveFrom} />)}
          </g>
          {marker ? <g data-chart-marker data-chart-series-index="0" data-chart-marker-x={x(minimumWagePeriodEnd(marker, asOf))} data-chart-marker-y={y(marker.hourlyRate!)}><circle cx={x(minimumWagePeriodEnd(marker, asOf))} cy={y(marker.hourlyRate!)} r="5.5" className={base.chartDot} /></g> : null}
        </g>
        {selected ? <line x1={x(minimumWageTimestamp(selected.effectiveFrom))} x2={x(minimumWageTimestamp(selected.effectiveFrom))} y1={top} y2={bottom} className={base.crosshair} /> : null}
        {visibleDateTicks.map((date, item) => <text key={date} x={x(minimumWageTimestamp(date))} y={bottom + 28} textAnchor={item === 0 ? "start" : item === visibleDateTicks.length - 1 ? "end" : "middle"} className={styles.axis}>{firstYear === lastYear ? new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", timeZone: "UTC" }).format(minimumWageTimestamp(date)) : date.slice(0, 4)}</text>)}
      </svg> : <p className={styles.empty}>Historiske satser er ikke tilgjengelige for denne satsgruppen.</p>}
      {selected ? <div className={styles.tooltip} data-minimum-wage-tooltip aria-hidden="true" style={{ left: `clamp(4px, ${x(minimumWageTimestamp(selected.effectiveFrom)) / width * 100}%, calc(100% - 232px))` }}><span>{category.label}</span><strong>{formatMinimumWageRate(selected.hourlyRate)}{selected.hourlyRate === null ? "" : "/time"}</strong><small>{validity}</small></div> : null}
      <span className={base.srOnly} aria-live="polite" aria-atomic="true">{selected ? `${category.label}: ${formatMinimumWageRate(selected.hourlyRate)} per time. ${validity}.` : ""}</span>
    </div>
    <details className={`${base.dataTable} ${styles.table}`}>
      <summary>Vis satsene i tabell</summary>
      <table><caption>{label}</caption><thead><tr><th scope="col">Gjeldende fra</th><th scope="col">Til og med</th><th scope="col">Kr/time</th></tr></thead><tbody>{periods.map((period) => <tr key={period.effectiveFrom}><th scope="row">{formatMinimumWageDate(period.effectiveFrom)}</th><td>{period.effectiveTo ? formatMinimumWageDate(period.effectiveTo) : "Fortsatt gjeldende"}</td><td>{formatMinimumWageRate(period.hourlyRate)}</td></tr>)}</tbody></table>
    </details>
  </figure>;
}
