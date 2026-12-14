import handler from "../../libs/handler-lib";
import { ok } from "../../libs/response-lib";
import { getBannerFromTable } from "../../storage/banners";
import { parseBannerParameters } from "../../utils/parseParameters";

export const fetchBanner = handler(parseBannerParameters, async (request) => {
  const banner = await getBannerFromTable(request.parameters.bannerId);
  return ok(banner);
});
