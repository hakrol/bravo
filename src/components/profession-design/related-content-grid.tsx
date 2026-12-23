"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Tider i millisekunder. Kun kort som blir synlige samtidig får litt stagger.
const relatedContentAnimationConfig = {
  threshold: 0.15,
  duration: 560,
  stagger: 80,
  maxStagger: 160,
  offset: 12,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

/** Innholdet i children rendres på serveren; bare inngangsanimasjonen kjører her. */
export function RelatedContentGrid({ children, className }: { children: ReactNode; className: string }) {
  const containerRef = useRef<HTMLUListElement>(null);
  const played = useRef(new WeakSet<HTMLElement>());

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cards = [...container.querySelectorAll<HTMLElement>("[data-related-content-card]")];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<HTMLElement, Animation>();
    let observer: IntersectionObserver | undefined;

    function finish(card: HTMLElement, markPlayed = true) {
      if (markPlayed) played.current.add(card);
      observer?.unobserve(card);
      animations.get(card)?.cancel();
      animations.delete(card);
      const target = card.querySelector("article");
      target?.style.removeProperty("opacity");
      target?.style.removeProperty("transform");
      card.dataset.contentMotion = "complete";
    }

    function finishAll() {
      observer?.disconnect();
      cards.forEach((card) => finish(card));
    }

    function onMotionChange() {
      if (motion.matches) finishAll();
    }

    function onFocus(event: FocusEvent) {
      const card = event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-related-content-card]") : null;
      if (card) finish(card);
    }

    motion.addEventListener("change", onMotionChange);
    container.addEventListener("focusin", onFocus);

    if (motion.matches || typeof window.IntersectionObserver !== "function" || typeof container.animate !== "function") {
      finishAll();
    } else {
      try {
        observer = new IntersectionObserver((entries) => {
          const visible = entries.filter((entry) => entry.isIntersecting && entry.intersectionRatio >= relatedContentAnimationConfig.threshold);
          visible.forEach((entry, index) => {
            const card = entry.target as HTMLElement;
            if (played.current.has(card)) return;
            played.current.add(card);
            observer?.unobserve(card);
            const target = card.querySelector("article");
            if (!target) return;
            card.dataset.contentMotion = "running";
            target.style.removeProperty("opacity");
            target.style.removeProperty("transform");
            try {
              const animation = target.animate([
                { opacity: 0, transform: `translateY(${relatedContentAnimationConfig.offset}px)` },
                { opacity: 1, transform: "translateY(0)" },
              ], {
                duration: relatedContentAnimationConfig.duration,
                delay: Math.min(index * relatedContentAnimationConfig.stagger, relatedContentAnimationConfig.maxStagger),
                easing: relatedContentAnimationConfig.easing,
                fill: "both",
              });
              animations.set(card, animation);
              void animation.finished.then(() => finish(card)).catch(() => finish(card));
            } catch { finish(card); }
          });
        }, { threshold: relatedContentAnimationConfig.threshold });

        cards.forEach((card) => {
          if (played.current.has(card)) return;
          const target = card.querySelector("article");
          if (!target) return;
          card.dataset.contentMotion = "pending";
          target.style.opacity = "0";
          target.style.transform = `translateY(${relatedContentAnimationConfig.offset}px)`;
          // Den umaskerte li-beholderen bestemmer synlighet, ikke det animerte kortet.
          observer?.observe(card);
        });
      } catch { finishAll(); }
    }

    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", onMotionChange);
      container.removeEventListener("focusin", onFocus);
      cards.forEach((card) => finish(card, false));
    };
  }, []);

  return <ul ref={containerRef} className={className} data-related-content-grid>{children}</ul>;
}
