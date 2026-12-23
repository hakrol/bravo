"use client";

import { useCallback, useEffect, useRef } from "react";

// Alle tider er i millisekunder. Tallrullingen styres fortsatt av AnimatedNumber.
export const distributionMotion = {
  threshold: 0.25,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  fadeDuration: 350,
  markerDuration: 350,
  rangeDuration: 700,
  delays: { track: 0, range: 100, lower: 250, median: 400, upper: 550, labels: 650 },
} as const;

const fade = [{ opacity: 0 }, { opacity: 1 }];

export function useSalaryDistributionMotion(available: boolean) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLParagraphElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const entranceAnimations = useRef<Animation[]>([]);
  const textAnimation = useRef<Animation | null>(null);
  const played = useRef(false);

  const showImmediately = useCallback(() => {
    played.current = true;
    observerRef.current?.disconnect();
    entranceAnimations.current.forEach((animation) => animation.cancel());
    entranceAnimations.current = [];
    const body = bodyRef.current;
    if (!body) return;
    body.querySelectorAll<HTMLElement>("[data-distribution-reveal]").forEach((element) => {
      element.style.removeProperty("opacity");
    });
    body.dataset.entranceState = "complete";
  }, []);

  useEffect(() => {
    const body = bodyRef.current;
    if (!available || !body) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onMotionChange = () => {
      if (!motion.matches) return;
      showImmediately();
      textAnimation.current?.cancel();
    };
    motion.addEventListener("change", onMotionChange);

    if (played.current || motion.matches || typeof window.IntersectionObserver !== "function" || typeof body.animate !== "function") {
      showImmediately();
    } else {
      // Progressive enhancement: server-HTML og visningen uten JavaScript er synlig.
      // Opacity endrer verken geometri, tastaturtilgang eller tilgjengelig tekst.
      body.dataset.entranceState = "pending";
      body.querySelectorAll<HTMLElement>("[data-distribution-reveal]").forEach((element) => {
        element.style.opacity = "0";
      });

      const observer = new IntersectionObserver((entries) => {
        if (played.current || !entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= distributionMotion.threshold)) return;
        observer.disconnect();
        played.current = true;
        body.dataset.entranceState = "running";
        body.querySelectorAll<HTMLElement>("[data-distribution-reveal]").forEach((element) => element.style.removeProperty("opacity"));

        const play = (part: string, keyframes: Keyframe[], duration: number, delay: number) => {
          const element = body.querySelector<HTMLElement>(`[data-distribution-part="${part}"]`);
          if (!element) return;
          entranceAnimations.current.push(element.animate(keyframes, {
            duration, delay, easing: distributionMotion.easing, fill: "both",
          }));
        };
        const { delays, fadeDuration, markerDuration, rangeDuration } = distributionMotion;
        play("track", fade, fadeDuration, delays.track);
        play("range", [{ transform: "scaleX(0)", transformOrigin: "left" }, { transform: "scaleX(1)", transformOrigin: "left" }], rangeDuration, delays.range);
        for (const part of ["lower", "median", "upper"] as const) {
          const scale = part === "median" ? "0.84" : "0.9";
          // Behold ankeret når scale kombineres med eksisterende translate(-50%).
          play(part, [{ opacity: 0, scale, transformOrigin: "0 0" }, { opacity: 1, scale: "1", transformOrigin: "0 0" }], markerDuration, delays[part]);
          play(`${part}-value`, fade, fadeDuration, delays[part]);
        }
        play("labels", fade, fadeDuration, delays.labels);
        void Promise.all(entranceAnimations.current.map((animation) => animation.finished))
          .then(showImmediately).catch(() => { /* Avbrutt ved filtervalg, redusert bevegelse eller unmount. */ });
      }, { threshold: distributionMotion.threshold });
      observerRef.current = observer;
      observer.observe(body);
    }

    return () => {
      motion.removeEventListener("change", onMotionChange);
      observerRef.current?.disconnect();
      entranceAnimations.current.forEach((animation) => animation.cancel());
      entranceAnimations.current = [];
      textAnimation.current?.cancel();
      body.querySelectorAll<HTMLElement>("[data-distribution-reveal]").forEach((element) => element.style.removeProperty("opacity"));
      body.dataset.entranceState = "complete";
    };
  }, [available, showImmediately]);

  const onFilterChange = useCallback((animateText = true) => {
    showImmediately();
    if (!animateText) return;
    const intro = introRef.current;
    if (!intro || typeof intro.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // En ny verdi vises med én gang. Raske valg fortsetter samme diskrete fade.
    if (textAnimation.current?.playState === "running") return;
    textAnimation.current = intro.animate([{ opacity: 0.8 }, { opacity: 1 }], {
      duration: distributionMotion.fadeDuration, easing: distributionMotion.easing,
    });
  }, [showImmediately]);

  return { bodyRef, introRef, onFilterChange };
}
