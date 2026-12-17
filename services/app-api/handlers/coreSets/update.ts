import handler from "../../libs/handler-lib";
import { updateCoreSetInTable } from "../../storage/coreSets";
import { hasStatePermissions } from "../../libs/authorization";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";

export const editCoreSet = handler(parseCoreSetParameters, async (request) => {
  const { year, state, coreSet } = request.parameters;

  // action limited to state users from corresponding state
  if (!hasStatePermissions(request.user, state)) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  const { submitted, status } = request.body as any;
  await updateCoreSetInTable({
    compoundKey: `${state}${year}`,
    coreSet,
    submitted,
    status,
    lastAltered: Date.now(),
    lastAlteredBy: request.user.fullName,
  });
  return { status: StatusCodes.SUCCESS };
});
