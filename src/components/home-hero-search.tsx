"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import styles from "./home-hero-search.module.css";

type HomeOccupationSearchFieldProps = {
  query: string;
  onQueryChange: (query: string) => void;
};

export function HomeHeroSearch() {
  return (
    <section aria-labelledby="home-hero-heading" className={styles.heroSection}>
      <div className={styles.heroInner}>
        <h1 className={styles.heading} id="home-hero-heading">
          <span>Få oversikt over lønn</span>
          <span>og <span className={styles.highlight}>utvikling i arbeidslivet</span></span>
        </h1>
        <p className={styles.description}>
          Sammenlign yrker, se lønnsutvikling og få oppdatert innsikt
          <br className={styles.desktopBreak} /> om lønn, arbeidsvilkår og trender i Norge.
        </p>
        <div className={styles.heroActions}>
          <Link className={styles.primaryAction} href="/yrker">
            Utforsk yrker <span aria-hidden="true">→</span>
          </Link>
          <Link className={styles.secondaryAction} href="/lonnsjekk">
            Sjekk din lønn
          </Link>
        </div>
      </div>
      <svg className={styles.waves} aria-hidden="true" viewBox="0 0 1672 360" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="home-wave-back" x1="836" y1="0" x2="836" y2="360" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D8F0E2" stopOpacity="0.35" />
            <stop offset="1" stopColor="#EEF9F2" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="home-wave-front" x1="836" y1="180" x2="836" y2="360" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D9F2E4" stopOpacity="0.65" />
            <stop offset="1" stopColor="#EDF9F2" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <path d="M0 105C310 90 472 340 836 320C1240 310 1360 85 1672 0V360H0Z" fill="url(#home-wave-back)" />
        <path d="M0 200C330 110 480 305 836 320C1170 340 1430 245 1672 220V360H0Z" fill="url(#home-wave-front)" />
      </svg>
    </section>
  );
}
export function HomeOccupationSearchField({
  query,
  onQueryChange,
}: HomeOccupationSearchFieldProps) {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = query.trim();
    const destination = trimmedQuery
      ? `/yrker?q=${encodeURIComponent(trimmedQuery)}`
      : "/yrker";

    router.push(destination);
  }

  return (
    <div className={`${styles.searchWrap} ${styles.directorySearch}`} id="yrke-sok">
      <form className={styles.directorySearchForm} onSubmit={handleSubmit}>
        <label className={styles.directorySearchLabel} htmlFor="occupation-search">
          <span className="sr-only">Søk etter yrke</span>
          <span className={styles.searchField}>
            <SearchIcon className={styles.searchIcon} />
            <input
              id="occupation-search"
              name="q"
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Søk etter yrke, for eksempel regnskapsfører"
              type="search"
              value={query}
            />
          </span>
        </label>

        <Link className={styles.directorySearchAction} href="/yrker">
          Se alle yrker
          <span aria-hidden="true">&gt;</span>
        </Link>
      </form>
    </div>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="m20 20-4.5-4.5m2-5A7 7 0 1 1 3.5 10.5a7 7 0 0 1 14 0Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}
