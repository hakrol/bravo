"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { chartAnimationConfig as config } from "./chart-animation-config";

// Bare de merkede søylene maskeres. Tekst, tall, spor og plasseringen i
// dokumentet er ferdig tegnet, også før JavaScript har startet.
export function AnimatedBarDiagram({ children, className, dataKey = "", name, ...attributes }: {
  children: ReactNode;
  className: string;
  dataKey?: string;
  name: string;
} & Omit<ComponentPropsWithoutRef<"div">, "children" | "className">) {
  const containerRef = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const entrance = useRef<Animation[]>([]);
  const widths = useRef<Map<HTMLElement, Animation>>(new Map());
  const previous = useRef({ dataKey, widths: new Map<string, string>() });

  const finishEntrance = useCallback((markPlayed = true) => {
    if (markPlayed) played.current = true;
    observer.current?.disconnect();
    entrance.current.forEach((animation) => animation.cancel());
    entrance.current = [];
    const container = containerRef.current;
    container?.querySelectorAll<HTMLElement>("[data-bar-reveal]").forEach((element) => {
      element.style.removeProperty("clip-path");
    });
    if (container) container.dataset.barMotionState = "complete";
  }, []);

  const finishWidths = useCallback(() => {
    widths.current.forEach((animation) => animation.cancel());
    widths.current.clear();
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const segments = [...container.querySelectorAll<HTMLElement>("[data-bar-width]")];
    const old = previous.current;
    const changed = dataKey !== old.dataKey;
    const next = new Map(segments.map((segment) => [segment.dataset.barWidth!, segment.style.width]));
    previous.current = { dataKey, widths: next };
    if (!changed) return;

    // Et filtervalg tar over med én gang, også før inngangen er ferdig.
    finishEntrance();
    const starts = new Map(segments.map((segment) => [segment,
      widths.current.has(segment) ? getComputedStyle(segment).width : old.widths.get(segment.dataset.barWidth!),
    ]));
    finishWidths();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const running = new Map<HTMLElement, Animation>();
    widths.current = running;
    try {
      segments.forEach((segment) => {
        const from = starts.get(segment);
        if (!from || from === segment.style.width || typeof segment.animate !== "function") return;
        running.set(segment, segment.animate([{ width: from }, { width: segment.style.width }], {
          duration: config.filterDuration, easing: config.easing, fill: "both",
        }));
      });
      void Promise.all([...running.values()].map((animation) => animation.finished))
        .then(() => { if (widths.current === running) finishWidths(); })
        .catch(() => { if (widths.current === running) finishWidths(); });
    } catch { finishWidths(); }
  }, [dataKey, finishEntrance, finishWidths]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = [...container.querySelectorAll<HTMLElement>("[data-bar-reveal]")];
    const onMotionChange = () => {
      if (!motion.matches) return;
      finishEntrance();
      finishWidths();
    };
    motion.addEventListener("change", onMotionChange);
    const supportsClip = typeof window.CSS?.supports === "function" && window.CSS.supports("clip-path", "inset(0 100% 0 0)");

    if (played.current || motion.matches || !targets.length || typeof window.IntersectionObserver !== "function"
      || typeof container.animate !== "function" || !supportsClip) {
      finishEntrance();
    } else {
      container.dataset.barMotionState = "pending";
      targets.forEach((target) => { target.style.clipPath = "inset(0 100% 0 0)"; });
      try {
        const intersection = new IntersectionObserver((entries) => {
          if (played.current || !entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= config.threshold)) return;
          played.current = true;
          intersection.disconnect();
          container.dataset.barMotionState = "running";
          const running: Animation[] = [];
          entrance.current = running;
          try {
            targets.forEach((target) => {
              const index = Number(target.dataset.barReveal) || 0;
              const delay = config.revealDelay + Math.min(index * config.stagger, config.maxStagger);
              target.style.removeProperty("clip-path");
              running.push(target.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], {
                duration: Math.min(config.revealDuration, config.latestLineEnd - delay),
                delay, easing: config.easing, fill: "both",
              }));
            });
            void Promise.all(running.map((animation) => animation.finished))
              .then(() => { if (entrance.current === running) finishEntrance(); })
              .catch(() => { if (entrance.current === running) finishEntrance(); });
          } catch { finishEntrance(); }
        }, { threshold: config.threshold });
        observer.current = intersection;
        // IO tar clip-path med i synlighetsmålingen. Observer den umaskerte
        // beholderen, ellers kan en skjult søyle aldri utløse sin egen reveal.
        intersection.observe(container);
      } catch { finishEntrance(); }
    }

    return () => {
      motion.removeEventListener("change", onMotionChange);
      finishEntrance(false);
      finishWidths();
    };
  }, [finishEntrance, finishWidths]);

  return <div {...attributes} ref={containerRef} className={className} data-animated-bar-diagram={name}>{children}</div>;
}
