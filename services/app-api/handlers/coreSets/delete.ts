import handler from "../../libs/handler-lib";
import { deleteCoreSetFromTable } from "../../storage/coreSets";
import {
  deleteMeasureFromTable,
  getMeasuresFromTable,
} from "../../storage/measures";
import { hasStatePermissions } from "../../libs/authorization";
import { CoreSetIdentifier } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";

export const deleteCoreSet = handler(
  parseCoreSetParameters,
  async (request) => {
    const { state, year, coreSet } = request.parameters;

    // action limited to state users from corresponding state
    if (!hasStatePermissions(request.user, state)) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }

    await deleteCoreSetFromTable({ state, year, coreSet });
    await deleteDependentMeasures(state, year, coreSet);

    return {
      status: StatusCodes.SUCCESS,
    };
  }
);

const deleteDependentMeasures = async (
  state: string,
  year: number,
  coreSet: CoreSetIdentifier
) => {
  const measures = await getMeasuresFromTable({ state, year, coreSet });

  for await (const { measure } of measures) {
    await deleteMeasureFromTable({ state, year, coreSet, measure });
  }
};
