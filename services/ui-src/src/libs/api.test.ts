import { del, get, post, put } from "aws-amplify/api";
import { AdminBannerData } from "types";
import {
  createCoreSet,
  createMeasure,
  deleteCoreSet,
  deleteMeasure,
  editCoreSet,
  editMeasure,
  getAllCoreSets,
  getCoreSet,
  getMeasure,
  getMeasureListInfo,
  getPDF,
  getRate,
  getReportingYears,
  getBanner,
  listMeasures,
  deleteBanner,
  writeBanner,
} from "./api";

jest.mock("aws-amplify/api", () => ({
  del: jest.fn().mockReturnValue({
    response: Promise.resolve({ body: { text: () => Promise.resolve("") } }),
  }),
  get: jest.fn().mockReturnValue({
    response: Promise.resolve({ body: { text: () => Promise.resolve("") } }),
  }),
  post: jest.fn().mockReturnValue({
    response: Promise.resolve({ body: { text: () => Promise.resolve("") } }),
  }),
  put: jest.fn().mockReturnValue({
    response: Promise.resolve({ body: { text: () => Promise.resolve("") } }),
  }),
}));

jest.mock("aws-amplify/auth", () => ({
  fetchAuthSession: jest.fn().mockResolvedValue({}),
  signOut: jest.fn(),
}));

const input = {
  state: "AL",
  year: "2027",
  coreSet: "ACS",
  coreSetId: "ACS-ID",
  measure: "CDF-AD",
  body: { example: true },
};

const bannerData = { key: "test-banner" } as AdminBannerData;

describe("API resource paths", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    {
      name: "listMeasures",
      operation: () => listMeasures(input),
      request: get,
      path: "/coreset/AL/2027/ACS/measures",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getReportingYears",
      operation: () => getReportingYears(input),
      request: get,
      path: "/coreset/reportingyears",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getMeasureListInfo",
      operation: () => getMeasureListInfo(input),
      request: get,
      path: "/coreset/measureListInfo",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getMeasure",
      operation: () => getMeasure(input),
      request: get,
      path: "/coreset/AL/2027/ACS/measures/CDF-AD",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "createMeasure",
      operation: () => createMeasure(input),
      request: post,
      path: "/coreset/AL/2027/ACS/measures/CDF-AD",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "editMeasure",
      operation: () => editMeasure(input),
      request: put,
      path: "/coreset/AL/2027/ACS/measures/CDF-AD",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "deleteMeasure",
      operation: () => deleteMeasure(input),
      request: del,
      path: "/coreset/AL/2027/ACS/measures/CDF-AD",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getAllCoreSets",
      operation: () => getAllCoreSets(input),
      request: get,
      path: "/coreset/AL/2027",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getCoreSet",
      operation: () => getCoreSet(input),
      request: get,
      path: "/coreset/AL/2027/ACS-ID",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "createCoreSet",
      operation: () => createCoreSet(input),
      request: post,
      path: "/coreset/AL/2027/ACS",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "editCoreSet",
      operation: () => editCoreSet(input),
      request: put,
      path: "/coreset/AL/2027/ACS",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "deleteCoreSet",
      operation: () => deleteCoreSet(input),
      request: del,
      path: "/coreset/AL/2027/ACS",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getRate",
      operation: () => getRate(input),
      request: get,
      path: "/coreset/AL/2027/ACS/combinedrates/CDF-AD",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getPDF",
      operation: () => getPDF(input),
      request: post,
      path: "/coreset/AL/2027/ACS/pdf",
      options: { headers: { "x-api-key": undefined }, body: input.body },
    },
    {
      name: "getBanner",
      operation: () => getBanner(bannerData.key),
      request: get,
      path: "/banners/test-banner",
      options: { headers: { "x-api-key": undefined } },
    },
    {
      name: "writeBanner",
      operation: () => writeBanner(bannerData),
      request: post,
      path: "/banners/test-banner",
      options: { headers: { "x-api-key": undefined }, body: bannerData },
    },
    {
      name: "deleteBanner",
      operation: () => deleteBanner(bannerData.key),
      request: del,
      path: "/banners/test-banner",
      options: { headers: { "x-api-key": undefined } },
    },
  ])(
    "$name uses the resource path and HTTP method",
    async ({ operation, request, path, options }) => {
      await operation();

      expect(request).toHaveBeenCalledWith({
        apiName: "coreSet",
        path,
        options,
      });
    }
  );
});
