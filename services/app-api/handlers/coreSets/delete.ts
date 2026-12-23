import handler from "../../libs/handler-lib";
import { deleteCoreSetFromTable } from "../../storage/coreSets";
import {
  deleteMeasureFromTable,
  getMeasuresFromTable,
} from "../../storage/measures";
import { canWriteStateData } from "../../libs/authorization";
import { CoreSetIdentifier } from "@qmr/shared";
import { Errors } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";
import { forbidden, ok } from "../../libs/response-lib";

export const deleteCoreSet = handler(
  parseCoreSetParameters,
  async (request) => {
    const { state, year, coreSet } = request.parameters;

    if (!canWriteStateData(request.user, state)) {
      return forbidden(Errors.UNAUTHORIZED);
    }

    await deleteCoreSetFromTable({ state, year, coreSet });
    await deleteDependentMeasures(state, year, coreSet);

    return ok();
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
