"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { observeCalculatorInteractions } from "@/lib/calculator-analytics";

export function CalculatorAnalytics() {
  const pathname = usePathname();

  useEffect(() => observeCalculatorInteractions(pathname), [pathname]);

  return null;
}
