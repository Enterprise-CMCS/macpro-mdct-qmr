import { getCoreSet, getAllCoreSets } from "../get";
import { testEvent } from "../../../test-util/testEvents";
import {
  CoreSet,
  CoreSetAbbr,
  Measure,
  MeasureStatuses,
  UserRoles,
} from "@qmr/shared";
import {
  getCoreSetFromTable,
  getCoreSetsFromTable,
  putCoreSetToTable,
} from "../../../storage/coreSets";
import { getMeasuresFromTable } from "../../../storage/measures";
import { Errors } from "../../../utils/constants/constants";
import { StatusCodes } from "../../../libs/response-lib";
import { getUserFromEvent } from "../../../libs/authentication";
import { User } from "../../../types";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({
  role: UserRoles.STATE_USER,
  state: "AL",
} as User);

jest.mock("../../../storage/coreSets", () => ({
  getCoreSetFromTable: jest.fn(),
  getCoreSetsFromTable: jest.fn().mockResolvedValue([]),
  putCoreSetToTable: jest.fn(),
}));

jest.mock("../../../storage/measures", () => ({
  getMeasuresFromTable: jest.fn(),
  putMeasureToTable: jest.fn(),
}));

const event = {
  ...testEvent,
  pathParameters: {
    state: "AL",
    year: "2021",
    coreSet: CoreSetAbbr.ACS,
  },
};

const coreSet = {
  state: "AL",
  year: 2021,
  coreSet: CoreSetAbbr.ACS,
  createdAt: Date.now(),
} as CoreSet;

describe("Test Get Core Set Functions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Test getCoreSet unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await getCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test getCoreSet with missing path params", async () => {
    const noParamEvent = { ...event, pathParameters: null };
    const res = await getCoreSet(noParamEvent);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test getCoreSet with invalid path params", async () => {
    const badParamEvent = structuredClone(event);
    badParamEvent.pathParameters.coreSet = "THC" as any; // invalid coreset;
    const res = await getCoreSet(badParamEvent);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test getCoreSet", async () => {
    jest.mocked(getCoreSetFromTable).mockResolvedValueOnce(coreSet);
    const res = await getCoreSet(event);
    expect(JSON.parse(res.body!)).toEqual(coreSet);
  });

  test("Test getAllCoreSets unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await getAllCoreSets(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test getAllCoreSets should autopopulate combined Adult for AL in 2023", async () => {
    const mockEvent = structuredClone(event);
    mockEvent.pathParameters.state = "AL";
    mockEvent.pathParameters.year = "2023";
    jest.mocked(getCoreSetsFromTable).mockResolvedValueOnce([]);
    const res = await getAllCoreSets(mockEvent);
    expect(putCoreSetToTable).toHaveBeenCalledWith(
      expect.objectContaining({ coreSet: CoreSetAbbr.ACS })
    );
    expect(putCoreSetToTable).not.toHaveBeenCalledWith(
      expect.objectContaining({ coreSet: CoreSetAbbr.ACSM })
    );
    expect(res.statusCode).toBe(200);
  });

  test("Test getAllCoreSets should autopopulate separated Adult for AL in 2024", async () => {
    const mockEvent = structuredClone(event);
    mockEvent.pathParameters.state = "AL";
    mockEvent.pathParameters.year = "2024";
    jest.mocked(getCoreSetsFromTable).mockResolvedValueOnce([]);
    const res = await getAllCoreSets(mockEvent);
    expect(putCoreSetToTable).not.toHaveBeenCalledWith(
      expect.objectContaining({ coreSet: CoreSetAbbr.ACS })
    );
    expect(putCoreSetToTable).toHaveBeenCalledWith(
      expect.objectContaining({ coreSet: CoreSetAbbr.ACSM })
    );
    expect(res.statusCode).toBe(200);
  });

  test("Test getAllCoreSets with existing core sets and updateCoreSetProgress successful", async () => {
    jest
      .mocked(getCoreSetsFromTable)
      .mockResolvedValueOnce([
        { coreSet: CoreSetAbbr.ACS, progress: {} } as CoreSet,
        { coreSet: CoreSetAbbr.CCS, progress: {} } as CoreSet,
      ]);
    jest
      .mocked(getMeasuresFromTable)
      .mockResolvedValueOnce([{ status: MeasureStatuses.Complete } as Measure])
      .mockResolvedValueOnce([{ status: MeasureStatuses.Complete } as Measure]);

    const res = await getAllCoreSets(event);
    expect(res.statusCode).toBe(200);
    expect(getCoreSetsFromTable).toHaveBeenCalledTimes(1);
    expect(getMeasuresFromTable).toHaveBeenCalledTimes(2);
    expect(JSON.parse(res.body!)).toEqual({
      Items: [
        expect.objectContaining({
          coreSet: CoreSetAbbr.ACS,
          progress: { numAvailable: 1, numComplete: 1 },
        }),
        expect.objectContaining({
          coreSet: CoreSetAbbr.CCS,
          progress: { numAvailable: 1, numComplete: 1 },
        }),
      ],
    });
  });
});
