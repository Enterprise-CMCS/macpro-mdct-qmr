import handler from "../../libs/handler-lib";
import { deleteMeasureFromTable } from "../../storage/measures";
import { canWriteStateData } from "../../libs/authorization";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const deleteMeasure = handler(
  parseMeasureParameters,
  async (request) => {
    const { state, year, coreSet, measure } = request.parameters;

    if (!canWriteStateData(request.user, state)) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }

    await deleteMeasureFromTable({
      state,
      year,
      coreSet,
      measure,
    });

    return { status: StatusCodes.SUCCESS };
  }
);
