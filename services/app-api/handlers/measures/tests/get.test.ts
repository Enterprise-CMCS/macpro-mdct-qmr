import {
  getMeasure,
  listMeasures,
  getMeasureListInfo,
  getReportingYears,
} from "../get";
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
} as User);

jest.mock("../../../libs/dynamodb-lib", () => ({
  get: jest.fn().mockResolvedValue("single measure"),
  queryAll: jest
    .fn()
    .mockResolvedValue([{ measure: "CSQ" }, { measure: "LBW-CH" }]),
}));

const event = { ...testEvent };

describe("Test Get Measure Handlers", () => {
  beforeEach(() => {
    event.headers = { "cognito-identity-id": "test" };
    event.body = `{"data": {}, "description": "sample desc"}`;
    event.pathParameters = {
      state: "IN",
      year: "2022",
      coreSet: "ACS",
      measure: "AAB-AD",
    };
  });

  test("Test getMeasure unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    const res = await getMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test Fetching a Measure", async () => {
    const res = await getMeasure(event);

    expect(res.statusCode).toBe(200);
    expect(res.body).toContain("single measure");
    expect(dbLib.get).toHaveBeenCalledWith({
      TableName: "local-measure",
      Key: { compoundKey: "IN2022ACS", measure: "AAB-AD" },
    });
  });

  test("Test Fetching a Measure with missing params", async () => {
    event.pathParameters = null;

    const res = await getMeasure(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test Fetching a Measure with invalid params", async () => {
    event.pathParameters = {
      state: "YA",
      year: "2020",
      coreSet: "YLTR",
      measure: "EEE-EE",
    };

    const res = await getMeasure(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test listMeasures unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);
    event.pathParameters = {
      state: "IN",
      year: "2022",
      coreSet: "ACS",
    };

    const res = await listMeasures(event);
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test Successfully Fetching a List of Measures", async () => {
    event.pathParameters = { coreSet: "ACS", state: "IN", year: "2021" };

    const res = await listMeasures(event);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toContain("CSQ");
    expect(res.body).toContain("LBW-CH");
    expect(dbLib.queryAll).toHaveBeenCalledWith({
      TableName: "local-measure",
      KeyConditionExpression: "compoundKey = :compoundKey",
      ExpressionAttributeValues: { ":compoundKey": "IN2021ACS" },
    });
  });

  test("Test fetching List of Measures with no Path Parameters", async () => {
    event.pathParameters = null;

    const res = await listMeasures(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test fetching List of Measures with invalid Path Parameters", async () => {
    event.pathParameters = {
      state: "YA",
      year: "2020",
      coreSet: "YLTR",
    };

    const res = await listMeasures(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test getReportingYears", async () => {
    event.body = `{ "year1": true, "year2": true, "year3": true }`;

    const res = await getReportingYears(event);
    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toBe('["2021","2022","2023","2024","2025","2026","2027"]');
  });

  test("Test getMeasureListInfo works when called with an empty object", async () => {
    event.body = `{}`;
    const res = await getMeasureListInfo(event);
    expect(res.statusCode).toBe(StatusCodes.Ok);
  });
});
