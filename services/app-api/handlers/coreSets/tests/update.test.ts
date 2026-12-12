import dynamodbLib from "../../../libs/dynamodb-lib";
import { testEvent } from "../../../test-util/testEvents";
import { editCoreSet } from "../update";
import { Errors, StatusCodes } from "../../../utils/constants/constants";
import { CoreSetAbbr } from "@qmr/shared";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn().mockResolvedValue({ fullName: "branchUser" }),
}));

jest.mock("../../../libs/dynamodb-lib", () => ({
  update: jest.fn(),
}));

const mockHasStatePermissions = jest.fn();
jest.mock("../../../libs/authorization", () => ({
  getUserNameFromJwt: jest.fn().mockReturnValue("branchUser"),
  hasStatePermissions: () => mockHasStatePermissions(),
}));

const event = { ...testEvent };

describe("Testing Updating Core Set Functions", () => {
  beforeEach(() => {
    mockHasStatePermissions.mockImplementation(() => true);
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
    mockHasStatePermissions.mockImplementation(() => false);
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.UNAUTHORIZED);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test with missing path params", async () => {
    event.pathParameters = null;

    mockHasStatePermissions.mockImplementation(() => false);
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test with invalid path params", async () => {
    event.pathParameters = {
      state: "GR",
      year: "2010",
      coreSet: CoreSetAbbr.ACS,
    };

    mockHasStatePermissions.mockImplementation(() => false);
    const res = await editCoreSet(event);
    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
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
    expect(res.statusCode).toBe(StatusCodes.SUCCESS);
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
    expect(res.statusCode).toBe(StatusCodes.SUCCESS);
    expect(res.body).toBeUndefined();
  });
});
