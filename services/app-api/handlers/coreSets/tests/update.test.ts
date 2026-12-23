import dynamodbLib from "../../../libs/dynamodb-lib";
import { testEvent } from "../../../test-util/testEvents";
import { editCoreSet } from "../update";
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
  state: "WA",
  fullName: "branchUser",
} as User);

jest.mock("../../../libs/dynamodb-lib", () => ({
  update: jest.fn(),
}));

const event = { ...testEvent };

describe("Testing Updating Core Set Functions", () => {
  beforeEach(() => {
    event.headers = { "cognito-identity-id": "branchUser" };
    event.body = JSON.stringify({
      submitted: false,
      status: "in progress",
    });
    event.pathParameters = {
      state: "WA",
      year: "2021",
      coreSet: CoreSetAbbr.ACS,
    };
  });

  test("Test unauthorized user attempt (incorrect state)", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test unauthorized user attempt (incorrect role)", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.ADMIN,
    } as User);
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test with missing path params", async () => {
    event.pathParameters = null;
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test with invalid path params", async () => {
    event.pathParameters = {
      state: "GR",
      year: "2010",
      coreSet: CoreSetAbbr.ACS,
    };
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test with cognito user id", async () => {
    Date.now = jest.fn(() => 20);
    const res = await editCoreSet(event);

    expect(dynamodbLib.update).toHaveBeenCalledWith({
      TableName: "local-coreSet",
      Key: { compoundKey: "WA2021", coreSet: "ACS" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":submitted": false,
        ":status": "in progress",
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
      },
    });
    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
  });

  test("Test with no user id", async () => {
    Date.now = jest.fn(() => 20);
    const res = await editCoreSet(event);

    expect(dynamodbLib.update).toHaveBeenCalledWith({
      TableName: "local-coreSet",
      Key: { compoundKey: "WA2021", coreSet: "ACS" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
        ":status": "in progress",
        ":submitted": false,
      },
    });
    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
  });
});
