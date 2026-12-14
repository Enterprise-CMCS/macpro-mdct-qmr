import handler from "../../libs/handler-lib";
import { updateCoreSetInTable } from "../../storage/coreSets";
import { canWriteStateData } from "../../libs/authorization";
import { Errors } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";
import { forbidden, ok } from "../../libs/response-lib";

export const editCoreSet = handler(parseCoreSetParameters, async (request) => {
  const { year, state, coreSet } = request.parameters;

  if (!canWriteStateData(request.user, state)) {
    return forbidden(Errors.UNAUTHORIZED);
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
  return ok();
});
