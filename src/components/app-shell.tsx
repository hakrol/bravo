"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { MainFooter } from "@/components/main-footer";
import { MainHeader } from "@/components/main-header";
import { RentesjekkBar } from "@/components/rentesjekk-bar";
import { CalculatorAnalytics } from "@/components/calculator-analytics";

type AppShellProps = Readonly<{
  children: React.ReactNode;
}>;

function isImmersiveSpecialPath(pathname: string | null) {
  return pathname === "/spesial/i-disse-yrkene-oker-kvinneandelen-raskest";
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isProfessionDesign =
    pathname === "/flygere-lonn-test-design1" ||
    /^\/(?:yrke|yrke-test-design1)\/[^/]+\/?$/.test(pathname ?? "");
  const headerRegionRef = useRef<HTMLElement>(null);
  const adBarRegionRef = useRef<HTMLDivElement>(null);
  const mainRegionRef = useRef<HTMLElement>(null);
  const footerRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const regions = [adBarRegionRef.current, headerRegionRef.current, mainRegionRef.current, footerRegionRef.current].filter(
      (region): region is HTMLElement => region !== null,
    );

    const syncInertState = (region: HTMLElement) => {
      const isAriaHidden =
        region.getAttribute("aria-hidden") === "true" || region.dataset.ariaHidden === "true";

      if (isAriaHidden) {
        region.setAttribute("inert", "");
        return;
      }

      region.removeAttribute("inert");
    };

    const observer = new MutationObserver((mutations) => {
      const changedRegions = new Set<HTMLElement>();

      for (const mutation of mutations) {
        changedRegions.add(mutation.target as HTMLElement);
      }

      changedRegions.forEach(syncInertState);
    });

    regions.forEach((region) => {
      syncInertState(region);
      observer.observe(region, {
        attributes: true,
        attributeFilter: ["aria-hidden", "data-aria-hidden"],
      });
    });

    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <>
      <CalculatorAnalytics />
      {!isProfessionDesign ? (
        <div ref={adBarRegionRef} className="sticky top-0 z-[60] print:hidden">
          <RentesjekkBar />
        </div>
      ) : null}
      <MainHeader regionRef={headerRegionRef} />
      {isImmersiveSpecialPath(pathname) ? children : (
        <>
          <main ref={mainRegionRef} className="flex-1">
            {children}
          </main>
          <div ref={footerRegionRef} className="print:hidden">
            <MainFooter />
          </div>
        </>
      )}
    </>
  );
}
