"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { formatSalary, formatSalaryDecimal, formatSalaryNumber } from "@/lib/profession-design";
import { buildGenderGapHistoryGeometry, type GenderGapUnit } from "@/lib/profession-design-gender-gap";
import type { GenderGapHistoryPoint } from "@/lib/profession-design-sections";
import { ChartRevealClip } from "./chart-reveal-clip";
import { SegmentedControl } from "./segmented-control";
import { useChartReveal } from "./use-chart-reveal";
import base from "./profession-design.module.css";
import styles from "./gender-gap-history.module.css";

function direction(point: GenderGapHistoryPoint) {
  return point.difference === null ? "Sammenlignbare tall er ikke tilgjengelige."
    : point.difference === 0 ? "Kvinner og menn har samme medianlønn."
      : `Kvinner har ${point.difference > 0 ? "lavere" : "høyere"} medianlønn enn menn.`;
}

const salary = (value: number | null) => value === null ? "Ikke tilgjengelig" : formatSalary(value);
const percent = (value: number | null) => value === null ? "Ikke tilgjengelig" : `${formatSalaryDecimal(value)} %`;
const genderColors = { men: "#6c94ba", women: "#00543b" };

export function GenderGapHistory({ points }: { points: GenderGapHistoryPoint[] }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState<GenderGapUnit>("percent");
  const [selection, setSelection] = useState<number | null>(null);
  const [size, setSize] = useState({ width: 640, height: 340, measured: false });
  const geometry = useMemo(() => buildGenderGapHistoryGeometry(points, size.width, size.height), [points, size.width, size.height]);
  const dataKey = useMemo(() => JSON.stringify({ points, unit }), [points, unit]);
  const { completeReveal } = useChartReveal({ containerRef: ref, ready: size.measured && geometry !== null, dataKey, geometryKey: `${size.width}:${size.height}` });
  const selected = selection === null ? undefined : points.find((point) => point.year === selection);
  const latest = points.at(-1);
  const first = points[0];
  const clipId = `${id}-reveal`;

  useEffect(() => {
    const container = ref.current;
    if (!container || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize((current) => current.measured && current.width === width && current.height === height ? current : { width, height, measured: true });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  function selectPointer(event: PointerEvent<SVGSVGElement>) {
    completeReveal();
    if (!geometry || !points.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - bounds.left) / bounds.width * size.width;
    setSelection(points.reduce((best, point) => Math.abs(geometry.x(point.year) - pointerX) < Math.abs(geometry.x(best.year) - pointerX) ? point : best).year);
  }

  function selectKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    completeReveal();
    if (event.key === "Escape") { event.preventDefault(); setSelection(null); return; }
    const current = selected ? points.indexOf(selected) : points.length - 1;
    const index = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1
      : event.key === "ArrowLeft" ? Math.max(0, current - 1)
        : event.key === "ArrowRight" ? Math.min(points.length - 1, current + 1) : null;
    if (index === null || !points[index]) return;
    event.preventDefault();
    setSelection(points[index].year);
  }

  return <div className={styles.history} data-gender-gap-history>
    <div className={styles.heading}>
      <h3 id={`${id}-heading`}>Hvordan har lønnsforskjellen utviklet seg?</h3>
      <SegmentedControl label="Vis lønnsforskjellen i" value={unit} onChange={(next) => { if (next !== unit) { setSelection(null); setUnit(next); } }} options={[
        { value: "percent", label: "Prosent" }, { value: "difference", label: "Kroner" },
      ]} />
    </div>
    <figure className={`${base.chartFigure} ${styles.figure}`} aria-labelledby={`${id}-heading`}>
      <div ref={ref} className={`${base.chart} ${base.comparisonChart}`} data-animated-chart="gender-gap" data-gap-unit={unit}
        role="group" tabIndex={0} aria-label={`Stablet diagram over median månedslønn med lønnsforskjellen markert i ${unit === "percent" ? "prosent" : "kroner"}`} aria-describedby={`${id}-help`}
        onFocus={completeReveal} onKeyDown={selectKeyboard} onBlur={() => setSelection(null)}>
        <p id={`${id}-help`} className={base.srOnly}>Årlige medianer med menns lønn som referanse. Bruk piltastene, Home og End for å velge år. Escape lukker tooltip. Manglende tall vises som hull. Alle verdiene finnes i tabellen under.</p>
        {geometry ? <svg data-chart-svg viewBox={`0 0 ${size.width} ${size.height}`} role="img" aria-labelledby={`${id}-title ${id}-description`}
          onPointerEnter={completeReveal} onPointerMove={selectPointer} onPointerDown={selectPointer}
          onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }}>
          <title id={`${id}-title`}>{`Lønnsforskjell i ${unit === "percent" ? "prosent" : "kroner"}, ${first.year}–${latest!.year}`}</title>
          <desc id={`${id}-description`}>Den lyse delen viser den laveste medianlønnen. Delen over viser forskjellen opp til den høyeste medianlønnen, med fargen til kjønnet som tjener mest. Medianene summeres ikke. Aksen viser kroner; valget Prosent eller Kroner gjelder etikettene over stolpene. Manglende tall eller år vises som tomme plasser.</desc>
          <defs><ChartRevealClip id={clipId} x={geometry.left - 4} width={geometry.plotWidth + 8} height={size.height} /></defs>
          <text x={geometry.left - 14} y="14" textAnchor="end" className={base.axisText}>kr</text>
          {geometry.ticks.map((tick) => <g key={tick}>
            <line x1={geometry.left} x2={size.width - geometry.right} y1={geometry.y(tick)} y2={geometry.y(tick)} className={tick === 0 ? styles.zero : base.gridline} />
            <text x={geometry.left - 14} y={geometry.y(tick)} dy=".35em" textAnchor="end" className={base.axisText}>{formatSalaryNumber(tick)}</text>
          </g>)}
          <g data-chart-visual>
            <g clipPath={`url(#${clipId})`}>
              {geometry.bars.map((bar) => {
                const highColor = bar.gap.higherGender ? genderColors[bar.gap.higherGender] : "#697b71";
                const lowColor = bar.gap.higherGender === "women" ? genderColors.men : genderColors.women;
                const showLabel = geometry.slotWidth >= (unit === "percent" ? 50 : 85) || bar.year === (selected?.year ?? latest?.year);
                return <g key={bar.year} data-gap-bar={bar.year}>
                  <rect data-segment="lower" x={bar.x} y={bar.lowY} width={bar.width} height={bar.baseHeight} fill={lowColor} fillOpacity="0.2" />
                  <rect data-segment="gap" x={bar.x} y={bar.highY} width={bar.width} height={bar.gapHeight} fill={highColor} />
                  <line x1={bar.x} x2={bar.x + bar.width} y1={bar.highY} y2={bar.highY} stroke={highColor} strokeWidth="2" />
                  {bar.gapHeight > 0 ? <g stroke={highColor} fill="none" strokeWidth="1" aria-hidden="true">
                    <line x1={bar.measureX} x2={bar.measureX} y1={bar.highY} y2={bar.lowY} />
                    <path d={`M${bar.measureX - bar.arrowSize},${bar.highY + bar.arrowSize}L${bar.measureX},${bar.highY}L${bar.measureX + bar.arrowSize},${bar.highY + bar.arrowSize} M${bar.measureX - bar.arrowSize},${bar.lowY - bar.arrowSize}L${bar.measureX},${bar.lowY}L${bar.measureX + bar.arrowSize},${bar.lowY - bar.arrowSize}`} />
                  </g> : null}
                  {showLabel ? <text data-gap-label x={geometry.x(bar.year)} y={bar.highY - 14} textAnchor="middle" fill={highColor} className={styles.gapLabel}>{unit === "percent" ? percent(bar.gap.percent) : salary(bar.gap.absoluteDifference)}</text> : null}
                </g>;
              })}
            </g>
          </g>
          {selected ? <>
            <line x1={geometry.x(selected.year)} x2={geometry.x(selected.year)} y1={geometry.top} y2={geometry.bottom} className={base.crosshair} />
          </> : null}
          {geometry.years.map((point) => <text key={point.year} x={geometry.x(point.year)} y={geometry.bottom + 29} textAnchor="middle" className={base.axisText}>{point.year}</text>)}
        </svg> : <p className={styles.noData}>Sammenlignbare historiske lønnstall er ikke tilgjengelige.</p>}
        {selected && geometry ? <div className={styles.tooltip} aria-hidden="true" style={{ left: `clamp(4px, ${(geometry.x(selected.year) - 126) / size.width * 100}%, calc(100% - 256px))` }}>
          <span>{selected.year}</span>
          <dl>
            <div><dt>Kvinner</dt><dd>{salary(selected.women)}</dd></div>
            <div><dt>Menn</dt><dd>{salary(selected.men)}</dd></div>
            <div><dt>Forskjell i kroner</dt><dd>{salary(selected.difference)}</dd></div>
            <div><dt>Forskjell i prosent</dt><dd>{percent(selected.percent)}</dd></div>
          </dl>
          <p>{direction(selected)}</p>
        </div> : null}
        <span className={base.srOnly} aria-live="polite" aria-atomic="true">{selected ? `${selected.year}. Kvinner: ${salary(selected.women)}. Menn: ${salary(selected.men)}. Forskjell: ${salary(selected.difference)}, ${percent(selected.percent)} med menns median som referanse. ${direction(selected)}` : ""}</span>
      </div>
      <div className={styles.legend} aria-label="Kjønnsfarger">
        <span><i style={{ backgroundColor: genderColors.men }} aria-hidden="true" />Menn</span>
        <span><i style={{ backgroundColor: genderColors.women }} aria-hidden="true" />Kvinner</span>
      </div>
      <details className={`${base.dataTable} ${styles.table}`}>
        <summary>Vis tallene i tabell</summary>
        <table>
          <caption>Lønnsforskjell basert på median månedslønn{first && latest ? `, ${first.year}–${latest.year}` : ""}. Positive forskjeller betyr lavere lønn for kvinner.</caption>
          <thead><tr><th scope="col">År</th><th scope="col">Kvinner</th><th scope="col">Menn</th><th scope="col">Forskjell (kr)</th><th scope="col">Forskjell (%)</th></tr></thead>
          <tbody>{points.map((point) => <tr key={point.year}><th scope="row">{point.year}</th><td>{salary(point.women)}</td><td>{salary(point.men)}</td><td>{salary(point.difference)}</td><td>{percent(point.percent)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  </div>;
}
