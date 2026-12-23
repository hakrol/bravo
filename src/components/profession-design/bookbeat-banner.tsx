"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { bookbeatTrackingUrl } from "../bookbeat-sidebar-ad";
import { observeBookbeatAd } from "@/lib/bookbeat-analytics";
import styles from "./profession-ads.module.css";

export function BookbeatBanner({ placement }: { placement: `profession-design-gap-${number}` }) {
  const pathname = usePathname();
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const link = ref.current;
    if (!link) return;
    const wide = matchMedia("(min-width: 720px)");
    const updateFormat = () => { link.dataset.adFormat = wide.matches ? "980x120" : "300x250"; };
    updateFormat();
    wide.addEventListener("change", updateFormat);
    const cleanup = observeBookbeatAd(link, { page_path: pathname, ad_placement: placement });
    return () => {
      wide.removeEventListener("change", updateFormat);
      cleanup();
    };
  }, [pathname, placement]);

  return <aside aria-label="Annonse for BookBeat" data-ad-placement={placement} className={styles.bookbeat}>
    <span>Annonse · BookBeat</span>
    <a ref={ref} href={bookbeatTrackingUrl} target="_blank" rel="sponsored noopener noreferrer">
      <picture>
        <source media="(min-width: 720px)" srcSet="/annonser/bookbeat/980x120.png" width="980" height="120" />
        <Image src="/annonser/bookbeat/300x250.png" width={300} height={250} unoptimized
          alt="BookBeat – nyt over 1 000 000 bøker. Lytt 60 dager gratis." />
      </picture>
      <span className="sr-only"> (åpnes i en ny fane)</span>
    </a>
  </aside>;
}
