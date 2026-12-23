import { canReadStateData } from "../../libs/authorization";
import handler from "../../libs/handler-lib";
import { forbidden, ok } from "../../libs/response-lib";
import { getCombinedRatesFromTable } from "../../storage/combinedRates";
import { Errors } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const getRate = handler(parseMeasureParameters, async (request) => {
  const { year, state, coreSet, measure } = request.parameters;

  if (!canReadStateData(request.user, state)) {
    return forbidden(Errors.UNAUTHORIZED);
  }

  const rates = await getCombinedRatesFromTable({
    year,
    state,
    coreSet,
    measure,
  });

  return ok(rates);
});
