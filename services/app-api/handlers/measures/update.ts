import handler from "../../libs/handler-lib";
import {
  getCoreSetFromTable,
  updateCoreSetInTable,
} from "../../storage/coreSets";
import { updateMeasureInTable } from "../../storage/measures";
import { hasStatePermissions } from "../../libs/authorization";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";
import { calculateAndPutRate } from "../rate/rateCalculations";

export const editMeasure = handler(parseMeasureParameters, async (request) => {
  const { state, year, coreSet, measure } = request.parameters;

  // action limited to state users from corresponding state
  if (!hasStatePermissions(request.user, state)) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  const {
    data,
    status,
    reporting = null,
    description,
    detailedDescription,
  } = request.body as any;

  const lastAltered = Date.now();
  const lastAlteredBy = request.user.fullName;

  const descriptionParams =
    description && detailedDescription
      ? {
          description,
          detailedDescription,
        }
      : {};
  await updateMeasureInTable({
    compoundKey: `${state}${year}${coreSet}`,
    measure,
    ...descriptionParams,
    status,
    reporting,
    lastAltered,
    lastAlteredBy,
    data,
  });

  //in 2024 and onward, we added a new feature called combined rates which requires rate calculations to the rates table
  if (year >= 2024) {
    //after updating the database with the latest values for the measure, we run the combine rates calculations for said measure
    await calculateAndPutRate({
      state,
      year,
      coreSet,
      measure,
    });
  }

  // If the measure is incomplete, ensure its containing core set is incomplete.
  if (status === "incomplete") {
    const coreSetObject = await getCoreSetFromTable({ state, year, coreSet });

    if (!coreSetObject) {
      throw new Error(
        `Cannot check status of coreset ${state}${year}${coreSet}; it does not exist`
      );
    }

    if (coreSetObject.status !== "in progress") {
      await updateCoreSetInTable({
        compoundKey: `${state}${year}`,
        coreSet,
        submitted: false,
        status: "in progress",
        lastAltered,
        lastAlteredBy,
      });
    }
  }

  return { status: StatusCodes.SUCCESS };
});
