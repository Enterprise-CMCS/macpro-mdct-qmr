import {
  hasRolePermissions,
  hasStatePermissions,
} from "../../libs/authorization";
import handler from "../../libs/handler-lib";
import { getCombinedRatesFromTable } from "../../storage/combinedRates";
import { UserRoles } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const getRate = handler(parseMeasureParameters, async (request) => {
  const { year, state, coreSet, measure } = request.parameters;

  // action limited to any admin type user and state users from corresponding state
  const isStateUser = hasRolePermissions(request.user, [UserRoles.STATE_USER]);
  if (isStateUser) {
    const isFromCorrespondingState = hasStatePermissions(request.user, state);
    if (!isFromCorrespondingState) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }
  } // if not state user, can safely assume admin type user due to baseline handler protections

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
