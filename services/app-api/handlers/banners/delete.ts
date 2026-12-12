import handler from "../../libs/handler-lib";
import { deleteBannerFromTable } from "../../storage/banners";
import { hasRolePermissions } from "../../libs/authorization";
import { UserRoles } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseBannerParameters } from "../../utils/parseParameters";

export const deleteBanner = handler(parseBannerParameters, async (request) => {
  // action limited to admin users
  if (!hasRolePermissions(request.user, [UserRoles.ADMIN])) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  await deleteBannerFromTable(request.parameters.bannerId);
  return { status: StatusCodes.SUCCESS };
});
