import { editMeasure } from "../update";
import dbLib from "../../../libs/dynamodb-lib";
import { testEvent } from "../../../test-util/testEvents";
import { Errors } from "../../../utils/constants/constants";
import { StatusCodes } from "../../../libs/response-lib";
import { getUserFromEvent } from "../../../libs/authentication";
import { UserRoles } from "@qmr/shared";
import { User } from "../../../types";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({
  role: UserRoles.STATE_USER,
  state: "IN",
  fullName: "branchUser",
} as User);

jest.mock("../../../libs/dynamodb-lib", () => ({
  __esModule: true,
  default: {
    update: jest.fn(),
    get: jest.fn(),
  },
}));

const event = { ...testEvent };

describe("Test Update Measure Handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    event.headers = { "cognito-identity-id": "test" };
    event.body = `{"data": {}, "status": "status"}`;
    event.pathParameters = {
      state: "IN",
      year: "2022",
      coreSet: "ACS",
      measure: "AAB-AD",
    };
  });

  test("Test request with missing path params", async () => {
    event.pathParameters = null;
    const res = await editMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test request with invalid path params", async () => {
    event.pathParameters = {
      state: "YA",
      year: "2020",
      coreSet: "YLTR",
      measure: "EEE-EE",
    };
    const res = await editMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test unauthorized user attempt (wrong state)", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await editMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test unauthorized user attempt (wrong role)", async () => {
    mockGetUser.mockResolvedValueOnce({ role: UserRoles.ADMIN } as User);
    const res = await editMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test Successful Run of Measure Update with Cognito ID", async () => {
    Date.now = jest.fn(() => 20);

    const res = await editMeasure(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
    expect(dbLib.update).toHaveBeenCalledWith({
      TableName: "local-measure",
      Key: { compoundKey: "IN2022ACS", measure: "AAB-AD" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":status": "status",
        ":reporting": null,
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
        ":data": {},
      },
    });
  });

  test("Test Successful Run of Measure Update without Cognito ID", async () => {
    event.headers = {};
    Date.now = jest.fn(() => 20);

    const res = await editMeasure(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBeUndefined();
    expect(dbLib.update).toHaveBeenCalledWith({
      TableName: "local-measure",
      Key: { compoundKey: "IN2022ACS", measure: "AAB-AD" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":status": "status",
        ":reporting": null,
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
        ":data": {},
      },
    });
  });

  test("Test updating a measure should update core set status too", async () => {
    const mockEvent = {
      ...testEvent,
      body: JSON.stringify({ data: {}, status: "incomplete" }),
      pathParameters: {
        state: "IN",
        year: "2026",
        coreSet: "ACS",
        measure: "AAB-AD",
      },
    };
    (dbLib.get as jest.Mock).mockResolvedValueOnce({ status: "submitted" });
    Date.now = jest.fn(() => 20);

    const res = await editMeasure(mockEvent);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(dbLib.update).toHaveBeenCalledWith({
      TableName: "local-measure",
      Key: { compoundKey: "IN2026ACS", measure: "AAB-AD" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":status": "incomplete",
        ":reporting": null,
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
        ":data": {},
      },
    });
    expect(dbLib.update).toHaveBeenCalledWith({
      TableName: "local-coreSet",
      Key: { coreSet: "ACS", compoundKey: "IN2026" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":submitted": false,
        ":status": "in progress",
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
      },
    });
  });

  test("Test param creation for convertToDynamoExpression", async () => {
    event.headers = {};
    event.body = `{"data": {}, "status": "status", "reporting": "yes", "description": "sample desc", "detailedDescription": "sample detailed desc"}`;
    Date.now = jest.fn(() => 20);

    await editMeasure(event);

    expect(dbLib.update).toHaveBeenCalledWith({
      TableName: "local-measure",
      Key: { compoundKey: "IN2022ACS", measure: "AAB-AD" },
      UpdateExpression: expect.any(String),
      ExpressionAttributeNames: expect.any(Object),
      ExpressionAttributeValues: {
        ":description": "sample desc",
        ":detailedDescription": "sample detailed desc",
        ":status": "status",
        ":reporting": "yes",
        ":lastAltered": 20,
        ":lastAlteredBy": "branchUser",
        ":data": {},
      },
    });
  });
});
