import handler from "../../libs/handler-lib";
import { getBannerFromTable } from "../../storage/banners";
import { StatusCodes } from "../../utils/constants/constants";
import { parseBannerParameters } from "../../utils/parseParameters";

export const fetchBanner = handler(parseBannerParameters, async (request) => {
  const response = await getBannerFromTable(request.parameters.bannerId);

  const status = StatusCodes.SUCCESS;
  return { status: status, body: response };
});
