"use client";

import { usePathname } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef } from "react";
import {
  getRentesjekkTrackingUrl,
  type RentesjekkAdFormat,
  type RentesjekkPlacement,
} from "@/lib/rentesjekk";
import { observeRentesjekkAd } from "@/lib/rentesjekk-analytics";
import { shouldShowRentesjekk } from "@/lib/rentesjekk-routes";
import styles from "./rentesjekk-ad.module.css";

type RentesjekkAdProps = {
  placement?: RentesjekkPlacement;
  className?: string;
};

export function RentesjekkAd({ placement = "blog-after-content", className = "" }: RentesjekkAdProps) {
  const pathname = usePathname();
  const sidebar = placement.endsWith("sidebar");
  const visible = shouldShowRentesjekk(pathname);
  const adRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (pathname.startsWith("/dev/")) return;
    const banners = adRef.current?.querySelectorAll<HTMLAnchorElement>("a[data-ad-format]");
    const cleanups = Array.from(banners ?? [], (element) => observeRentesjekkAd(element, {
      page_path: pathname,
      ad_placement: placement,
      ad_format: element.dataset.adFormat as RentesjekkAdFormat,
    }));
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [pathname, placement]);

  if (!visible) return null;

  function banner(format: Exclude<RentesjekkAdFormat, "top-bar">) {
    const variant = format === "160x600" ? styles.vertical : format === "980x120" ? styles.horizontal : styles.compact;
    return (
      <div className={`${styles.banner} ${variant}`}>
        <a
          href={getRentesjekkTrackingUrl(pathname, placement, format)}
          rel="sponsored noopener noreferrer"
          target="_blank"
          data-ad-format={format}
          className={styles.mainLink}
        >
          <LimeBanner horizontal={format === "980x120"} />
          <span className="sr-only"> (åpnes i en ny fane)</span>
        </a>
        <div className={styles.details}>
          {sidebar ? (
            <p className={styles.costExample}>
              <strong>Eksempel:</strong> Eff. rente 14,13 %. 100 000 kr over 5 år.
              Kostnad 37 412 kr. Totalt 137 412 kr. Formidles av Zen Finans AS.
            </p>
          ) : (
            <p className={styles.costExample}>
              <strong>Eksempel på lånekostnad:</strong> Eff. rente 14,13 %, 100 000 kr over 5 år.
              Nom. rente 11,70 %, etablering 990 kr. Kostnad 37 412 kr. Totalt 137 412 kr.
              Renten settes individuelt. Formidles av Zen Finans AS.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <aside
      ref={adRef}
      aria-label="Annonse for Rentesjekk"
      data-ad-placement={placement}
      className={["not-prose w-full min-w-0 print:hidden", sidebar ? "hidden xl:block" : "", className].join(" ")}
    >
      {sidebar ? banner("160x600") : (
        <div className={styles.container}>
          {banner("300x250")}
          {banner("980x120")}
        </div>
      )}
    </aside>
  );
}

function LimeBanner({ horizontal }: { horizontal: boolean }) {
  const src = "/annonser/rentesjekk/rentesjekk-lime.png";
  if (horizontal) return <Image src={src} width={2172} height={724} sizes="(min-width: 1060px) 980px, 100vw"
    alt="Annonse · Rentesjekk. Kan du få lavere rente? Sjekk hos opptil 15 banker. Sjekk renten." />;

  return <>
    <span className={styles.limeHeader}>
      <Image src="/annonser/rentesjekk/rentesjekk-logo-hvit.png" alt="Rentesjekk" width={126} height={32} />
      Annonse
    </span>
    <span className={styles.limeMessage}>
      <strong>Kan du få<br /><em>lavere rente?</em></strong>
      <Image src={src} width={2172} height={724} sizes="420px" alt="" />
    </span>
    <span>Sjekk hos opptil 15 banker.</span>
    <span className={styles.cta}>Sjekk renten <span aria-hidden="true">→</span></span>
  </>;
}
