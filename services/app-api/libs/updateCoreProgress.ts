import { CoreSet, MeasureStatuses } from "@qmr/shared";
import { getMeasuresFromTable } from "../storage/measures";

export const updateCoreSetProgress = async (
  state: string,
  year: number,
  coreSets: CoreSet[]
) => {
  for (const coreSet of coreSets) {
    const measuresList = await getMeasuresFromTable({
      state,
      year,
      coreSet: coreSet.coreSet,
    });

    const completedAmount = measuresList?.filter(
      (measure) =>
        measure.status === MeasureStatuses.Complete &&
        measure.measure !== "CSQ" &&
        !measure.placeholder
    ).length;

    const availableAmount = measuresList?.filter(
      (measure) => !measure.placeholder && measure.measure !== "CSQ"
    ).length;

    coreSet.progress.numComplete =
      completedAmount ?? coreSet.progress.numComplete;

    coreSet.progress.numAvailable =
      availableAmount ?? coreSet.progress.numAvailable;
  }
};
