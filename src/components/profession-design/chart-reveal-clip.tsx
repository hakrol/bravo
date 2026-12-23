export function ChartRevealClip({ id, x, width, height, series = 0 }: {
  id: string;
  x: number;
  width: number;
  height: number;
  series?: number;
}) {
  // Fullt åpen i server-HTML og uten JavaScript. Bare masken animeres.
  return <clipPath id={id} clipPathUnits="userSpaceOnUse">
    <rect x={x} y={0} width={Math.max(1, width)} height={height} data-chart-clip={series} />
  </clipPath>;
}
