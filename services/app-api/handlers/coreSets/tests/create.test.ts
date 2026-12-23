import { createCoreSet } from "../create";
import { testEvent } from "../../../test-util/testEvents";
import { measures } from "../../dynamoUtils/measureList";
import { CoreSet, CoreSetAbbr, UserRoles } from "@qmr/shared";
import { Errors } from "../../../utils/constants/constants";
import { StatusCodes } from "../../../libs/response-lib";
import {
  getCoreSetFromTable,
  putCoreSetToTable,
} from "../../../storage/coreSets";
import { putMeasureToTable } from "../../../storage/measures";
import { getUserFromEvent } from "../../../libs/authentication";
import { User } from "../../../types";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({
  role: UserRoles.STATE_USER,
  state: "FL",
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
    state: "FL",
    year: "2021",
    coreSet: CoreSetAbbr.ACS,
  },
};

describe("Testing the Create CoreSet Functions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Test unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await createCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test createCoreSet", async () => {
    jest.mocked(getCoreSetFromTable).mockResolvedValueOnce(undefined);
    const list = measures[2021].filter((measure) => measure.type === "A");
    const res = await createCoreSet(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
    expect(putMeasureToTable).toHaveBeenCalledTimes(list.length);
    expect(putCoreSetToTable).toHaveBeenCalledTimes(1);
    expect(putCoreSetToTable).toHaveBeenCalledWith(
      expect.objectContaining({
        compoundKey: "FL2021",
        state: "FL",
        year: 2021,
        coreSet: CoreSetAbbr.ACS,
      })
    );
  });

  test("Test createCoreSet but coreSet exists", async () => {
    jest.mocked(getCoreSetFromTable).mockResolvedValueOnce({} as CoreSet);
    const res = await createCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Conflict);
    expect(res.body).toContain(Errors.CORESET_ALREADY_EXISTS);
  });

  test("Test createCoreSet with missing path params", async () => {
    const mockEvent = structuredClone(event);
    mockEvent.pathParameters = null as any;
    const res = await createCoreSet(mockEvent);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test createCoreSet with invalid path params", async () => {
    const mockEvent = { ...event };
    mockEvent.pathParameters.year = "2019"; // invalid year
    const res = await createCoreSet(mockEvent);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });
});
