"use client";

import { memo, useMemo } from "react";
import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import type { Format } from "@number-flow/react";
import styles from "./animated-number.module.css";

export const DEFAULT_NUMBER_ANIMATION_DURATION = 600;

const integerFormat: Format = { maximumFractionDigits: 0 };
const easing = "cubic-bezier(0.22, 1, 0.36, 1)";

type AnimatedNumberProps = Readonly<{
  value: number;
  format?: Format;
  locales?: Intl.LocalesArgument;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
  animated?: boolean;
}>;

/**
 * Serverrenderer sluttverdien og ruller bare sifrene ved senere verdiendringer.
 * Bruk format for valuta, prosent og desimaler; prefix/suffix blir stående oppreist.
 * NumberFlow håndterer sifferretning, avbrudd, bredde og én tilgjengelig sluttverdi.
 */
export const AnimatedNumber = memo(function AnimatedNumber({
  value,
  format = integerFormat,
  locales = "nb-NO",
  prefix,
  suffix,
  className,
  duration = DEFAULT_NUMBER_ANIMATION_DURATION,
  animated = true,
}: AnimatedNumberProps) {
  const reducedMotion = usePrefersReducedMotion();
  const timing = useMemo(() => ({ duration, easing }), [duration]);

  return <NumberFlow
    value={value}
    locales={locales}
    format={format}
    prefix={prefix}
    suffix={suffix}
    className={[styles.number, className].filter(Boolean).join(" ")}
    transformTiming={timing}
    spinTiming={timing}
    opacityTiming={timing}
    animated={animated && duration > 0 && !reducedMotion}
    respectMotionPreference
    data-animated-number
    data-value={value}
  />;
});
