import handler from "../../libs/handler-lib";
import { getMeasureFromTable, putMeasureToTable } from "../../storage/measures";
import { canReadStateData } from "../../libs/authorization";
import { MeasureStatuses } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseMeasureParameters } from "../../utils/parseParameters";

export const createMeasure = handler(
  parseMeasureParameters,
  async (request) => {
    const { state, year, coreSet, measure } = request.parameters;

    // Generally, CMS and internal users are not allowed to write state data.
    // However, only read permissions are required for measure creation.
    if (!canReadStateData(request.user, state)) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }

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
