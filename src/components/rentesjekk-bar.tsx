"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { getRentesjekkTrackingUrl } from "@/lib/rentesjekk";
import { observeRentesjekkAd, trackRentesjekkAd } from "@/lib/rentesjekk-analytics";
import styles from "./rentesjekk-bar.module.css";

const DISMISSED_KEY = "lonnsinnsikt:rentesjekk-top-bar-dismissed";
const DISMISSED_EVENT = "rentesjekk-top-bar-dismissed";
let dismissedInMemory = false;

function getDismissed() {
  if (dismissedInMemory) return true;

  try {
    return window.sessionStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeToDismissal(onChange: () => void) {
  window.addEventListener(DISMISSED_EVENT, onChange);
  return () => window.removeEventListener(DISMISSED_EVENT, onChange);
}

// Vent på nettleserens øktvalg, så en lukket annonse ikke blinker ved oppdatering.
function getServerDismissed() {
  return true;
}

export function RentesjekkBar() {
  const pathname = usePathname();
  const preview = pathname === "/dev/rentesjekk";
  const dismissed = useSyncExternalStore(subscribeToDismissal, getDismissed, getServerDismissed);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const bar = barRef.current;
    if (dismissed || !bar) return;
    let previousHeight = -1;

    function updateHeight() {
      if (!bar) return;
      const height = Math.ceil(bar.getBoundingClientRect().height);
      if (height === previousHeight) return;
      previousHeight = height;
      root.style.setProperty("--site-ad-bar-height", height + "px");
      window.dispatchEvent(new Event("site-ad-bar-resize"));
    }

    const observer = new ResizeObserver(updateHeight);
    observer.observe(bar);
    updateHeight();
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-ad-bar-height");
      window.dispatchEvent(new Event("site-ad-bar-resize"));
    };
  }, [dismissed]);

  useEffect(() => {
    if (dismissed || preview || !linkRef.current) return;
    return observeRentesjekkAd(linkRef.current, {
      page_path: pathname,
      ad_placement: "site-top-bar",
      ad_format: "top-bar",
    });
  }, [pathname, dismissed, preview]);

  function dismiss() {
    if (getDismissed()) return;

    dismissedInMemory = true;
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Husk fortsatt lukkingen under navigasjon hvis nettleseren blokkerer lagring.
    }
    window.dispatchEvent(new Event(DISMISSED_EVENT));

    if (!preview) {
      trackRentesjekkAd("close", {
        page_path: pathname,
        ad_placement: "site-top-bar",
        ad_format: "top-bar",
      });
    }
  }

  if (dismissed) return null;

  return (
    <aside ref={barRef} className={styles.bar} aria-label="Annonse for Rentesjekk" data-ad-placement="site-top-bar">
      <div className={styles.inner}>
        <span className={styles.advertiser}>
          Annonse · Rentesjekk
        </span>
        <a
          ref={linkRef}
          href={getRentesjekkTrackingUrl(pathname, "site-top-bar", "top-bar")}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className={styles.offer}
          data-ad-format="top-bar"
        >
          <span className={styles.copy}>
            <span className={styles.headline}>Ta en sjekk om du kan få bedre rente hos opptil 15 banker – gratis og uforpliktende!</span>
            <span className={styles.cost}>
              Eksempel: 100 000 kr over 5 år · Eff. rente 14,13 % · Kostnad 37 412 kr · Totalt 137 412 kr.
              {" "}Formidles av Zen Finans AS.
            </span>
          </span>
          <span className={styles.cta}>Sjekk renten <span aria-hidden="true">→</span></span>
          <span className="sr-only"> (åpnes i en ny fane)</span>
        </a>
        <button type="button" onClick={dismiss} className={styles.close} aria-label="Lukk annonsebaren">
          <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
