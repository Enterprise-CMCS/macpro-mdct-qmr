import handler from "../../libs/handler-lib";
import { deleteMeasureFromTable } from "../../storage/measures";
import { canWriteStateData } from "../../libs/authorization";
import { Errors } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";
import { forbidden, ok } from "../../libs/response-lib";

export const deleteMeasure = handler(
  parseMeasureParameters,
  async (request) => {
    const { state, year, coreSet, measure } = request.parameters;

    if (!canWriteStateData(request.user, state)) {
      return forbidden(Errors.UNAUTHORIZED);
    }

    await deleteMeasureFromTable({
      state,
      year,
      coreSet,
      measure,
    });

    return ok();
  }
);
