import handler from "../../libs/handler-lib";
import { putBannerToTable } from "../../storage/banners";
import { Banner, UserRoles } from "@qmr/shared";
import { Errors } from "../../utils/constants/constants";
import { parseBannerParameters } from "../../utils/parseParameters";
import { badRequest, created, forbidden } from "../../libs/response-lib";

export const createBanner = handler(parseBannerParameters, async (request) => {
  if (request.user.role !== UserRoles.ADMIN) {
    return forbidden(Errors.UNAUTHORIZED);
  }

  const payload = (request.body ?? {}) as Record<string, unknown>;
  const { title, description, startDate, endDate, link } = payload ?? {};
  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof startDate !== "number" ||
    typeof endDate !== "number" ||
    !(title && description && startDate && endDate) ||
    (link !== undefined && typeof link !== "string")
  ) {
    return badRequest(Errors.INVALID_DATA);
  }

  await putBannerToTable({
    ...(link !== undefined ? { link } : {}),
    title,
    description,
    startDate,
    endDate,
    key: request.parameters.bannerId as Banner["key"],
    createdAt: Date.now(),
    lastAltered: Date.now(),
    lastAlteredBy: request.user.identityId,
  });

  return created();
});
