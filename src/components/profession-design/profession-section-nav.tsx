"use client";

import { track } from "@vercel/analytics";
import { useEffect, useRef, useState } from "react";
import base from "./profession-design.module.css";
import styles from "./profession-section-nav.module.css";

type ProfessionSectionNavItem = { href: string; label: string };

type ProfessionSectionNavProps = {
  items: readonly ProfessionSectionNavItem[];
  analytics?: {
    occupationCode: string;
    occupationLabel: string;
    occupationSlug: string;
  };
};

const legacyAnchors: Record<string, string> = {
  "#lonn": "#pilot-salary-heading",
  "#lonnsestimat": "#pilot-salary-heading",
  "#lonnsfordeling": "#salary-distribution-heading",
  "#lonnsutvikling": "#salary-growth-heading",
  "#tillegg": "#salary-composition-heading",
  "#reallonn": "#purchasing-power-heading",
  "#arbeidsmarked": "#labor-market-heading",
  "#relaterte-jobber": "#related-occupations-heading",
  "#vanlige-sporsmal": "#profession-faq-heading",
  "#artikler": "#related-content-heading",
  "#nyheter": "#related-content-heading",
};

export function ProfessionSectionNav({ items, analytics }: ProfessionSectionNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeHref, setActiveHref] = useState(items[0]?.href ?? "");

  useEffect(() => {
    const nav = navRef.current;
    const page = nav?.closest<HTMLElement>("[data-profession-design]");
    if (!nav || !page) return;

    const targets = items.flatMap((item) => {
      const element = document.getElementById(item.href.slice(1));
      return element ? [{ href: item.href, heading: element, section: element.closest("section") ?? element }] : [];
    });
    let frame = 0;

    const updateActive = () => {
      frame = 0;
      // Bruk den faktisk synlige flaten under menyen, også når mobilheaderen
      // er skjult. Lange seksjoner må ikke kreve mer enn 25 % av denne flaten.
      const viewportTop = Math.max(0, nav.getBoundingClientRect().bottom);
      const viewportHeight = Math.max(0, window.innerHeight - viewportTop);
      const hash = legacyAnchors[window.location.hash] ?? window.location.hash;
      let current = targets[0]?.href ?? "";
      for (const target of targets) {
        const bounds = target.section.getBoundingClientRect();
        // Behold sist passerte seksjon gjennom annonsefelt og mellomrom.
        const requiredHeight = Math.min(bounds.height, viewportHeight) * 0.25;
        if (bounds.top > window.innerHeight - requiredHeight) break;
        if (requiredHeight > 0) current = target.href;
        // En kort seksjon kan dele skjermen med den neste etter et ankerhopp.
        if (target.href === hash) {
          const offset = parseFloat(getComputedStyle(target.heading).scrollMarginTop);
          if (Math.abs(target.heading.getBoundingClientRect().top - offset) < 2) break;
        }
      }
      if (window.scrollY <= 0) {
        current = targets[0]?.href ?? current;
      } else if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        current = targets.at(-1)?.href ?? current;
      }
      setActiveHref((previous) => previous === current ? previous : current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(updateActive);
    };
    const measure = () => {
      page.style.setProperty("--section-nav-height", `${nav.getBoundingClientRect().height}px`);
      schedule();
    };
    const handleHash = () => {
      const alias = legacyAnchors[window.location.hash];
      const target = alias && targets.find(({ href }) => href === alias);
      if (target) {
        target.heading.focus({ preventScroll: true });
        target.heading.scrollIntoView({ block: "start", behavior: "instant" });
      }
      schedule();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    observer.observe(page);
    targets.forEach(({ section }) => observer.observe(section));
    nav.addEventListener("transitionend", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("site-ad-bar-resize", schedule);
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("popstate", schedule);
    window.addEventListener("load", schedule);
    measure();
    handleHash();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      nav.removeEventListener("transitionend", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("site-ad-bar-resize", schedule);
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("popstate", schedule);
      window.removeEventListener("load", schedule);
      page.style.removeProperty("--section-nav-height");
    };
  }, [items]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const link = scroller?.querySelector<HTMLElement>(`a[href="${activeHref}"]`);
    if (!scroller || !link) return;
    if (link.offsetLeft >= scroller.scrollLeft && link.offsetLeft + link.offsetWidth <= scroller.scrollLeft + scroller.clientWidth) return;
    scroller.scrollTo({
      left: Math.max(0, link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [activeHref]);

  if (!items.length) return null;

  function trackSectionClick(item: ProfessionSectionNavItem) {
    if (!analytics) return;
    track("Occupation detail section clicked", {
      occupation_code: analytics.occupationCode,
      occupation_label: analytics.occupationLabel,
      occupation_slug: analytics.occupationSlug,
      page_type: "occupation_detail",
      section_id: item.href.slice(1),
      section_label: item.label,
    });
  }

  return <nav ref={navRef} className={styles.sectionNav} aria-label="Seksjoner på yrkessiden" data-profession-nav>
    <div className={base.container}>
      <div ref={scrollerRef} className={styles.scroller} data-profession-nav-scroll>
        <div className={styles.links}>
          {items.map((item) => <a key={item.href} href={item.href} onClick={() => trackSectionClick(item)}
            aria-current={activeHref === item.href ? "location" : undefined}>{item.label}</a>)}
        </div>
      </div>
    </div>
  </nav>;
}
