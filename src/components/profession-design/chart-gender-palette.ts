import type { CSSProperties } from "react";
import type { SalaryGender } from "@/lib/profession-design";
import { salaryGrowthSeriesDefinitions } from "@/lib/salary-growth-series";

// Gjenbruk nettstedets kjønnsfarger. Alle beholder testsidens grønne palett.
const womenColor = salaryGrowthSeriesDefinitions.find((series) => series.key === "women")!.color;
const menColor = salaryGrowthSeriesDefinitions.find((series) => series.key === "men")!.color;

type ChartGenderStyle = CSSProperties & Record<`--chart-${string}`, string>;

export const chartGenderStyles: Record<SalaryGender, ChartGenderStyle> = {
  all: {
    "--chart-series": "#009f63",
    "--chart-series-strong": "#00543b",
    "--chart-series-text": "#008751",
    "--chart-series-light": "#6c94ba",
    "--chart-range-track": "#d3efe1",
    "--chart-composition-track": "#dce9e3",
    "--chart-series-negative": "#bc5149",
  },
  women: {
    "--chart-series": womenColor,
    "--chart-series-strong": "#a3124e",
    "--chart-series-text": "#bf185b",
    "--chart-series-light": "#f59abd",
    "--chart-range-track": "#fbe3ed",
    "--chart-composition-track": "#fbe3ed",
    "--chart-series-negative": "#a3124e",
  },
  men: {
    "--chart-series": menColor,
    "--chart-series-strong": "#1e40af",
    "--chart-series-text": "#1d4ed8",
    "--chart-series-light": "#93b4f5",
    "--chart-range-track": "#dfe9fc",
    "--chart-composition-track": "#dfe9fc",
    "--chart-series-negative": "#1e40af",
  },
};
