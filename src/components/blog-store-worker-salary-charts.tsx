import snapshot from "@/content/blog/data/butikkmedarbeider-lonn-2025.json";
import { BlogGenderSalaryExplorer } from "@/components/blog-gender-salary-explorer";
import { OccupationSalaryComparisonExplorer } from "@/components/occupation-salary-comparison-explorer";
import { RealWageGrowthExplorer } from "@/components/real-wage-growth-explorer";
import { SalaryGenderGapExplorer } from "@/components/salary-gender-gap-explorer";
import { WorkforceGrowthExplorer } from "@/components/workforce-growth-explorer";
import type { OccupationSalaryComparisonDataset } from "@/lib/occupation-salary-comparison";
import type { RealWageDataset } from "@/lib/real-wage-growth";
import type { SalaryGenderGapDataset } from "@/lib/salary-gender-gap";
import type { WorkforceGrowthDataset } from "@/lib/workforce-growth";

export function StoreWorkerGenderSalaryExplorer() {
  return <BlogGenderSalaryExplorer {...snapshot.genderSalary} />;
}

export function StoreWorkerOccupationSalaryComparisonExplorer() {
  return (
    <OccupationSalaryComparisonExplorer
      dataset={snapshot.comparison satisfies OccupationSalaryComparisonDataset}
      selectedOccupationCode="5223"
    />
  );
}

export function StoreWorkerSalaryGenderGapExplorer() {
  return <SalaryGenderGapExplorer dataset={snapshot.genderGap satisfies SalaryGenderGapDataset} />;
}

export function StoreWorkerRealWageGrowthExplorer() {
  return <RealWageGrowthExplorer dataset={snapshot.realWage satisfies RealWageDataset} />;
}

export function StoreWorkerWorkforceGrowthExplorer() {
  return <WorkforceGrowthExplorer dataset={snapshot.workforce satisfies WorkforceGrowthDataset} />;
}
