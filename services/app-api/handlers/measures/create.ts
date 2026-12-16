import handler from "../../libs/handler-lib";
import { getMeasureFromTable, putMeasureToTable } from "../../storage/measures";
import {
  hasRolePermissions,
  hasStatePermissions,
} from "../../libs/authorization";
import { MeasureStatuses, UserRoles } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const createMeasure = handler(
  parseMeasureParameters,
  async (request) => {
    const { state, year, coreSet, measure } = request.parameters;

    // action limited to any admin type user and state users from corresponding state
    const isStateUser = hasRolePermissions(request.user, [
      UserRoles.STATE_USER,
    ]);
    if (isStateUser) {
      const isFromCorrespondingState = hasStatePermissions(request.user, state);
      if (!isFromCorrespondingState) {
        return {
          status: StatusCodes.UNAUTHORIZED,
          body: Errors.UNAUTHORIZED,
        };
      }
    } // if not state user, can safely assume admin type user due to baseline handler protections

    const existing = await getMeasureFromTable({
      state,
      year,
      coreSet,
      measure,
    });
    if (existing && !existing.placeholder && existing.userCreated) {
      return {
        status: StatusCodes.CONFLICT,
        body: "Cannot overwrite existing measure",
      };
    }

    const body = request.body as any;
    await putMeasureToTable({
      compoundKey: `${state}${year}${coreSet}`,
      state,
      year,
      coreSet,
      measure,
      createdAt: Date.now(),
      lastAltered: Date.now(),
      lastAlteredBy: request.user.identityId,
      status: MeasureStatuses.Incomplete,
      description: body.description ?? "",
      detailedDescription: body.detailedDescription ?? "",
      data: body.data,
      userCreated: body.userCreated,
      placeholder: body.placeholder,
    });

    return { status: StatusCodes.SUCCESS };
  }
);
