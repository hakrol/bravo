"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { observeBookbeatAd, type BookbeatSidebarPlacement } from "@/lib/bookbeat-analytics";

export type { BookbeatSidebarPlacement } from "@/lib/bookbeat-analytics";

export const bookbeatTrackingUrl = "https://ion.bookbeat.com/t/t?a=1676153482&as=2113271977&t=2&tk=1";

type BookbeatSidebarAdProps = {
  placement: BookbeatSidebarPlacement;
  className?: string;
};

export function BookbeatSidebarAd({ placement, className = "" }: BookbeatSidebarAdProps) {
  const pathname = usePathname();
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (pathname.startsWith("/dev/") || !linkRef.current) return;
    return observeBookbeatAd(linkRef.current, {
      page_path: pathname,
      ad_placement: placement,
    });
  }, [pathname, placement]);

  return (
    <aside
      aria-label="Annonse for BookBeat"
      data-ad-placement={placement}
      className={["not-prose mx-auto hidden w-[160px] max-w-full xl:block print:hidden", className].join(" ")}
    >
      <p className="mb-2 text-center text-xs leading-4 text-slate-500">Annonse · BookBeat</p>
      <a
        ref={linkRef}
        href={bookbeatTrackingUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
      >
        <Image
          src="/annonser/bookbeat/160x600.png"
          alt="BookBeat – nyt over 1 000 000 bøker. Lytt 60 dager gratis."
          width={160}
          height={600}
          unoptimized
          className="block h-auto w-full"
        />
        <span className="sr-only"> (åpnes i en ny fane)</span>
      </a>
    </aside>
  );
}
