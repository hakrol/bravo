"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Varighet og forsinkelser i millisekunder. Ingen ventetid før første medalje.
const awardsAnimationConfig = {
  threshold: 0.25,
  duration: 560,
  stagger: 80,
  maxStagger: 240,
  offset: 8,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

/** Medaljene er synlige i serverens HTML; bare inngangen krever JavaScript. */
export function ProfessionAwardsMotion({ children, className }: {
  children: ReactNode;
  className: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const played = useRef(false);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const awards = [...list.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<HTMLElement, Animation>();
    let observer: IntersectionObserver | undefined;

    function finish(award: HTMLElement) {
      const animation = animations.get(award);
      animations.delete(award);
      animation?.cancel();
      award.style.removeProperty("opacity");
      award.style.removeProperty("transform");
      if (animations.size === 0 && played.current) list!.dataset.awardsMotion = "complete";
    }

    function finishAll(markPlayed = true) {
      if (markPlayed) played.current = true;
      observer?.disconnect();
      awards.forEach(finish);
      list!.dataset.awardsMotion = "complete";
    }

    function reveal() {
      if (played.current) return;
      played.current = true;
      observer?.disconnect();
      list!.dataset.awardsMotion = "running";
      awards.forEach((award, index) => {
        try {
          const animation = award.animate([
            { opacity: 0, transform: `translateY(${awardsAnimationConfig.offset}px)` },
            { opacity: 1, transform: "translateY(0)" },
          ], {
            duration: awardsAnimationConfig.duration,
            delay: Math.min(index * awardsAnimationConfig.stagger, awardsAnimationConfig.maxStagger),
            easing: awardsAnimationConfig.easing,
            fill: "both",
          });
          animations.set(award, animation);
          void animation.finished.then(() => finish(award)).catch(() => finish(award));
        } catch { finish(award); }
      });
    }

    function onMotionChange() {
      if (motion.matches) finishAll();
    }
    function onInteraction() { finishAll(); }

    motion.addEventListener("change", onMotionChange);
    list.addEventListener("focusin", onInteraction);
    list.addEventListener("pointerdown", onInteraction);

    if (played.current || motion.matches || typeof window.IntersectionObserver !== "function" || typeof list.animate !== "function") {
      finishAll();
    } else {
      try {
        observer = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= awardsAnimationConfig.threshold)) reveal();
        }, { threshold: awardsAnimationConfig.threshold });
        list.dataset.awardsMotion = "pending";
        awards.forEach((award) => {
          award.style.opacity = "0";
          award.style.transform = `translateY(${awardsAnimationConfig.offset}px)`;
        });
        // Listen beholder dimensjonene sine mens de enkelte medaljene animeres.
        observer.observe(list);
      } catch { finishAll(); }
    }

    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", onMotionChange);
      list.removeEventListener("focusin", onInteraction);
      list.removeEventListener("pointerdown", onInteraction);
      finishAll(false);
    };
  }, []);

  return <ul ref={listRef} className={className} data-profession-awards-motion>{children}</ul>;
}
