// Tider i millisekunder. Senere serier får litt kortere tegnetid slik at
// både linjer, sluttmarkører og tooltip er ferdige innen 1 500 ms.
export const chartAnimationConfig = {
  threshold: 0.25,
  revealDuration: 1100,
  revealDelay: 100,
  stagger: 150,
  maxStagger: 300,
  latestLineEnd: 1250,
  markerDuration: 250,
  markerScale: 0.7,
  tooltipDelay: 1250,
  tooltipDuration: 250,
  tooltipOffset: 5,
  filterDuration: 400,
  easing: "cubic-bezier(0.25, 0.1, 0.35, 1)",
} as const;
