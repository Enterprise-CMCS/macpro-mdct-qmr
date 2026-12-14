import { deleteCoreSet } from "../delete";
import db from "../../../libs/dynamodb-lib";
import { testEvent, testMeasure } from "../../../test-util/testEvents";
import { Errors } from "../../../utils/constants/constants";
import { StatusCodes } from "../../../libs/response-lib";
import { CoreSetAbbr, UserRoles } from "@qmr/shared";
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

jest.mock("../../../libs/dynamodb-lib", () => ({
  delete: jest.fn(),
  queryAll: jest.fn(),
}));

jest.mock("../../../libs/updateCoreProgress", () => ({
  __esModule: true,
  updateCoreSetProgress: jest.fn(),
}));

const event = { ...testEvent };

describe("Testing Delete Core Set Functions", () => {
  beforeEach(() => {
    (db.queryAll as jest.Mock).mockReset();
    (db.delete as jest.Mock).mockReset();
    event.pathParameters = {
      state: "FL",
      year: "2021",
      coreSet: CoreSetAbbr.ACS,
    };
  });

  test("Test deleteCoreSet with missing path params", async () => {
    event.pathParameters = null;
    const res = await deleteCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test deleteCoreSet with invalid path params", async () => {
    event.pathParameters = {
      state: "FL",
      year: "2021",
      coreSet: "BCS", // invalid coreset
    };
    const res = await deleteCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test unauthorized user attempt (incorrect state)", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await deleteCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test unauthorized user attempt (incorrect role)", async () => {
    mockGetUser.mockResolvedValueOnce({ role: UserRoles.ADMIN } as User);
    const res = await deleteCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test deleteCoreSet with associated measures", async () => {
    (db.queryAll as jest.Mock).mockReturnValue([
      testMeasure,
      testMeasure,
      testMeasure,
    ]);

    const res = await deleteCoreSet(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
    expect(db.queryAll).toHaveBeenCalled();
    expect(db.delete).toHaveBeenCalledTimes(4);
  });

  test("Test deleteCoreSet with no associated measures", async () => {
    (db.queryAll as jest.Mock).mockReturnValue([]);

    const res = await deleteCoreSet(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
    expect(db.queryAll).toHaveBeenCalled();
    expect(db.delete).toHaveBeenCalled();
  });
});
