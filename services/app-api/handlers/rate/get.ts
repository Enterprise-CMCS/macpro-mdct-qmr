import { canReadStateData } from "../../libs/authorization";
import handler from "../../libs/handler-lib";
import { getCombinedRatesFromTable } from "../../storage/combinedRates";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const getRate = handler(parseMeasureParameters, async (request) => {
  const { year, state, coreSet, measure } = request.parameters;

  if (!canReadStateData(request.user, state)) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  const rates = await getCombinedRatesFromTable({
    year,
    state,
    coreSet,
    measure,
  });

  return {
    status: StatusCodes.SUCCESS,
    body: rates,
  };
});
