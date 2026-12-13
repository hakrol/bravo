import snapshot from "@/content/blog/data/postbud-lonn-2025.json";
import { BlogGenderSalaryExplorer } from "@/components/blog-gender-salary-explorer";
import { OccupationSalaryComparisonExplorer } from "@/components/occupation-salary-comparison-explorer";
import { RealWageGrowthExplorer } from "@/components/real-wage-growth-explorer";
import { SalaryGenderGapExplorer } from "@/components/salary-gender-gap-explorer";
import { WorkforceGrowthExplorer } from "@/components/workforce-growth-explorer";
import type { OccupationSalaryComparisonDataset } from "@/lib/occupation-salary-comparison";
import type { RealWageDataset } from "@/lib/real-wage-growth";
import type { SalaryGenderGapDataset } from "@/lib/salary-gender-gap";
import type { WorkforceGrowthDataset } from "@/lib/workforce-growth";

const comparison = snapshot.comparison satisfies OccupationSalaryComparisonDataset;
const realWage = snapshot.realWage satisfies RealWageDataset;
const genderGap = snapshot.genderGap satisfies SalaryGenderGapDataset;
const workforce = snapshot.workforce satisfies WorkforceGrowthDataset;

export function PostalWorkerGenderSalaryExplorer() {
  return <BlogGenderSalaryExplorer {...snapshot.genderSalary} />;
}

export function PostalWorkerOccupationSalaryComparisonExplorer() {
  return <OccupationSalaryComparisonExplorer dataset={comparison} selectedOccupationCode="4412" />;
}

export function PostalWorkerRealWageGrowthExplorer() {
  return <RealWageGrowthExplorer dataset={realWage} />;
}

export function PostalWorkerSalaryGenderGapExplorer() {
  return <SalaryGenderGapExplorer dataset={genderGap} />;
}

export function PostalWorkerWorkforceGrowthExplorer() {
  return <WorkforceGrowthExplorer dataset={workforce} />;
}
