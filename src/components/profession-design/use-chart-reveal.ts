"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { chartAnimationConfig as config } from "./chart-animation-config";

const svgNamespace = "http://www.w3.org/2000/svg";
type Snapshot = { viewBox: string; visual: SVGGElement };

export function useChartReveal({ containerRef, ready, dataKey, geometryKey }: {
  containerRef: RefObject<HTMLDivElement | null>;
  ready: boolean;
  dataKey: string;
  geometryKey: string;
}) {
  const played = useRef(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const entrance = useRef<Animation[]>([]);
  const transitions = useRef<Animation[]>([]);
  const overlay = useRef<SVGSVGElement | null>(null);
  const snapshot = useRef<Snapshot | null>(null);
  const previous = useRef({ dataKey, geometryKey });

  const clearEntrance = useCallback((markPlayed = true) => {
    if (markPlayed) played.current = true;
    observer.current?.disconnect();
    entrance.current.forEach((animation) => animation.cancel());
    entrance.current = [];
    const container = containerRef.current;
    if (!container) return;
    container.querySelectorAll<SVGRectElement>("[data-chart-clip]").forEach((rect) => {
      rect.style.removeProperty("transform");
      rect.style.removeProperty("transform-origin");
    });
    container.querySelectorAll<SVGElement | HTMLElement>("[data-chart-marker], [data-chart-tooltip], [data-chart-crosshair]").forEach((element) => element.style.removeProperty("opacity"));
    container.dataset.chartRevealState = "complete";
  }, [containerRef]);

  const clearTransition = useCallback(() => {
    transitions.current.forEach((animation) => animation.cancel());
    transitions.current = [];
    overlay.current?.remove();
    overlay.current = null;
  }, []);

  const completeReveal = useCallback(() => {
    if (played.current && !entrance.current.length && !transitions.current.length) return;
    clearTransition();
    clearEntrance();
  }, [clearEntrance, clearTransition]);

  // Behold et bilde av forrige faktiske datasett. Det gjør filterovergangen til
  // en crossfade uten interpolerte punkter, også når akser eller skala endres.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const svg = container.querySelector<SVGSVGElement>("[data-chart-svg]");
    const visual = svg?.querySelector<SVGGElement>("[data-chart-visual]");
    const changed = previous.current.dataKey !== dataKey;
    const resized = previous.current.geometryKey !== geometryKey;
    previous.current = { dataKey, geometryKey };

    if (changed && snapshot.current) {
      const old = snapshot.current;
      const canAnimate = ready && old && visual && typeof visual.animate === "function"
        && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let oldLayer: SVGSVGElement | null = null;
      if (canAnimate) {
        oldLayer = document.createElementNS(svgNamespace, "svg");
        oldLayer.setAttribute("viewBox", old.viewBox);
        oldLayer.setAttribute("aria-hidden", "true");
        oldLayer.setAttribute("data-chart-old", "");
        Object.assign(oldLayer.style, { position: "absolute", inset: "0", width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" });
        // Ved raske valg beholdes den synlige blandingen som utgangspunkt.
        if (overlay.current) {
          const earlier = document.createElementNS(svgNamespace, "g");
          earlier.style.opacity = getComputedStyle(overlay.current).opacity;
          for (const child of overlay.current.children) earlier.appendChild(child.cloneNode(true));
          oldLayer.appendChild(earlier);
        }
        const lastTarget = old.visual.cloneNode(true) as SVGGElement;
        lastTarget.style.opacity = transitions.current.length ? getComputedStyle(visual).opacity : "1";
        oldLayer.appendChild(lastTarget);
      }
      clearTransition();
      clearEntrance();
      if (oldLayer && visual) {
        try {
          container.appendChild(oldLayer);
          overlay.current = oldLayer;
          const options = { duration: config.filterDuration, easing: config.easing, fill: "both" as const };
          const running = [oldLayer.animate({ opacity: [1, 0] }, options), visual.animate({ opacity: [0, 1] }, options)];
          const tooltip = container.querySelector<HTMLElement>("[data-chart-tooltip]");
          if (tooltip) running.push(tooltip.animate({ opacity: [0, 1] }, options));
          transitions.current = running;
          void Promise.all(running.map((animation) => animation.finished)).then(() => {
            if (transitions.current === running) clearTransition();
          }).catch(() => { if (transitions.current === running) clearTransition(); });
        } catch { clearTransition(); }
      }
    } else if (resized && played.current) {
      clearTransition();
      clearEntrance();
    } else if (resized && container.dataset.chartRevealState === "pending") {
      container.querySelectorAll<SVGRectElement>("[data-chart-clip]").forEach((rect) => {
        rect.style.transformOrigin = `${rect.getAttribute("x")}px 0px`;
      });
    }

    if (svg && visual) {
      const copy = visual.cloneNode(true) as SVGGElement;
      copy.style.removeProperty("opacity");
      copy.querySelectorAll("[clip-path]").forEach((element) => element.removeAttribute("clip-path"));
      copy.querySelectorAll<SVGElement>("[data-chart-marker], [data-chart-crosshair]").forEach((element) => element.style.removeProperty("opacity"));
      snapshot.current = { viewBox: svg.getAttribute("viewBox")!, visual: copy };
    } else snapshot.current = null;
  }, [containerRef, ready, dataKey, geometryKey, clearEntrance, clearTransition]);

  useEffect(() => {
    const container = containerRef.current;
    if (!ready || !container) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => { if (motion.matches) completeReveal(); };
    motion.addEventListener("change", onMotionChange);
    const clips = [...container.querySelectorAll<SVGRectElement>("[data-chart-clip]")];
    const decorations = [...container.querySelectorAll<SVGElement | HTMLElement>("[data-chart-marker], [data-chart-tooltip], [data-chart-crosshair]")];

    if (played.current || motion.matches || !clips.length || typeof window.IntersectionObserver !== "function" || typeof container.animate !== "function") {
      clearEntrance();
    } else {
      container.dataset.chartRevealState = "pending";
      clips.forEach((rect) => {
        rect.style.transformOrigin = `${rect.getAttribute("x")}px 0px`;
        rect.style.transform = "scaleX(0)";
      });
      decorations.forEach((element) => { element.style.opacity = "0"; });
      const intersection = new IntersectionObserver((entries) => {
        if (played.current || !entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= config.threshold)) return;
        played.current = true;
        intersection.disconnect();
        container.dataset.chartRevealState = "running";
        const running: Animation[] = [];
        entrance.current = running;
        try {
          clips.forEach((rect) => {
            const index = Number(rect.dataset.chartClip) || 0;
            const delay = config.revealDelay + Math.min(index * config.stagger, config.maxStagger);
            const duration = Math.min(config.revealDuration, config.latestLineEnd - delay);
            const origin = rect.style.transformOrigin;
            rect.style.removeProperty("transform");
            running.push(rect.animate([{ transform: "scaleX(0)", transformOrigin: origin }, { transform: "scaleX(1)", transformOrigin: origin }], {
              duration, delay, easing: config.easing, fill: "both",
            }));
          });
          decorations.forEach((element) => {
            element.style.removeProperty("opacity");
            if (element.hasAttribute("data-chart-marker")) {
              const index = Number(element.dataset.chartSeriesIndex) || 0;
              const delay = Math.min(config.revealDelay + Math.min(index * config.stagger, config.maxStagger) + config.revealDuration, config.latestLineEnd);
              const origin = `${element.dataset.chartMarkerX}px ${element.dataset.chartMarkerY}px`;
              running.push(element.animate([{ opacity: 0, transform: `scale(${config.markerScale})`, transformOrigin: origin }, { opacity: 1, transform: "scale(1)", transformOrigin: origin }], {
                delay, duration: config.markerDuration, easing: config.easing, fill: "both",
              }));
            } else {
              const tooltip = element.hasAttribute("data-chart-tooltip");
              running.push(element.animate([{ opacity: 0, transform: tooltip ? `translateY(${config.tooltipOffset}px)` : "none" }, { opacity: 1, transform: "none" }], {
                delay: config.tooltipDelay, duration: config.tooltipDuration, easing: config.easing, fill: "both",
              }));
            }
          });
          void Promise.all(running.map((animation) => animation.finished)).then(() => {
            if (entrance.current === running) clearEntrance();
          }).catch(() => { if (entrance.current === running) clearEntrance(); });
        } catch { clearEntrance(); }
      }, { threshold: config.threshold });
      observer.current = intersection;
      intersection.observe(container);
    }
    return () => {
      motion.removeEventListener("change", onMotionChange);
      clearTransition();
      clearEntrance(false);
    };
  }, [containerRef, ready, clearEntrance, clearTransition, completeReveal]);

  return { completeReveal };
}
