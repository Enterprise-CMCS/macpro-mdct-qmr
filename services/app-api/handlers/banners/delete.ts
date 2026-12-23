import handler from "../../libs/handler-lib";
import { deleteBannerFromTable } from "../../storage/banners";
import { UserRoles } from "@qmr/shared";
import { Errors } from "../../utils/constants/constants";
import { parseBannerParameters } from "../../utils/parseParameters";
import { forbidden, ok } from "../../libs/response-lib";

export const deleteBanner = handler(parseBannerParameters, async (request) => {
  if (request.user.role !== UserRoles.ADMIN) {
    return forbidden(Errors.UNAUTHORIZED);
  }

  await deleteBannerFromTable(request.parameters.bannerId);
  return ok();
});
