import { createCoreSet } from "../create";
import { testEvent } from "../../../test-util/testEvents";
import { measures } from "../../dynamoUtils/measureList";
import { CoreSet, CoreSetAbbr } from "@qmr/shared";
import { Errors, StatusCodes } from "../../../utils/constants/constants";
import { hasStatePermissions } from "../../../libs/authorization";
import {
  getCoreSetFromTable,
  putCoreSetToTable,
} from "../../../storage/coreSets";
import { putMeasureToTable } from "../../../storage/measures";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn().mockResolvedValue({}),
}));

jest.mock("../../../storage/coreSets", () => ({
  getCoreSetFromTable: jest.fn(),
  getCoreSetsFromTable: jest.fn().mockResolvedValue([]),
  putCoreSetToTable: jest.fn(),
}));

jest.mock("../../../storage/measures", () => ({
  getMeasuresFromTable: jest.fn(),
  putMeasureToTable: jest.fn(),
}));

jest.mock("../../../libs/authorization", () => ({
  hasRolePermissions: jest.fn().mockReturnValue(true),
  hasStatePermissions: jest.fn().mockReturnValue(true),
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

  test("Test unauthorized user attempt (incorrect state)", async () => {
    jest.mocked(hasStatePermissions).mockReturnValueOnce(false);
    const res = await createCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.UNAUTHORIZED);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test createCoreSet", async () => {
    jest.mocked(getCoreSetFromTable).mockResolvedValueOnce(undefined);
    const list = measures[2021].filter((measure) => measure.type === "A");
    const res = await createCoreSet(event);

    expect(res.statusCode).toBe(StatusCodes.SUCCESS);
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
    expect(res.statusCode).toBe(StatusCodes.CONFLICT);
    expect(res.body).toContain(Errors.CORESET_ALREADY_EXISTS);
  });

  test("Test createCoreSet with missing path params", async () => {
    const mockEvent = structuredClone(event);
    mockEvent.pathParameters = null as any;
    const res = await createCoreSet(mockEvent);

    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test createCoreSet with invalid path params", async () => {
    const mockEvent = { ...event };
    mockEvent.pathParameters.year = "2019"; // invalid year
    const res = await createCoreSet(mockEvent);

    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });
});
