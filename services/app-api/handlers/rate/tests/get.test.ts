import { getRate } from "./../get";
import { testEvent } from "../../../test-util/testEvents";
import dynamodbLib from "../../../libs/dynamodb-lib";
import { Errors } from "../../../utils/constants/constants";
import { getUserFromEvent } from "../../../libs/authentication";
import { UserRoles } from "@qmr/shared";
import { User } from "../../../types";
import { StatusCodes } from "../../../libs/response-lib";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({
  role: UserRoles.STATE_USER,
  state: "MA",
} as User);

jest.mock("../../../libs/dynamodb-lib", () => ({
  get: jest.fn().mockResolvedValue("single rate"),
}));

const event = { ...testEvent };

describe("Test Get Rate Handler", () => {
  beforeEach(() => {
    event.pathParameters = {
      state: "MA",
      year: "2024",
      coreSet: "ACS",
      measure: "AAB-AD",
    };
  });

  it("Test Fetching a Rate", async () => {
    const res = await getRate(event);

    expect(dynamodbLib.get).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.Ok);
  });

  it("should reject unauthorized requests", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);

    const res = await getRate(event);

    expect(dynamodbLib.get).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
  });

  it("should reject unauthorized requests", async () => {
    mockGetUser.mockResolvedValueOnce({
      role: UserRoles.STATE_USER,
      state: "CO",
    } as User);

    const res = await getRate(event);

    expect(dynamodbLib.get).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.Forbidden);
  });

  it("Test Fetching a Rate with missing path params", async () => {
    event.pathParameters = null;

    const res = await getRate(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  it("Test Fetching a Rate with invalid path params", async () => {
    event.pathParameters = {
      state: "MA",
      year: "2024",
      coreSet: "ACS",
      measure: "EEE-TT", // invalid measure name
    };

    const res = await getRate(event);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });
});
