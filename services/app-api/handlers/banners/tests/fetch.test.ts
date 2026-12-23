import { fetchBanner } from "../fetch";
import { APIGatewayProxyEvent, User } from "../../../types";
import dynamoDb from "../../../libs/dynamodb-lib";
import { Errors } from "../../../utils/constants/constants";
import { getUserFromEvent } from "../../../libs/authentication";
import { StatusCodes } from "../../../libs/response-lib";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({} as User);

jest.mock("../../../libs/dynamodb-lib", () => ({
  get: jest.fn().mockResolvedValue({
    title: "test banner",
    description: "test description",
    link: "https://www.example.com",
    startDate: 1000,
    endDate: 2000,
    createdAt: Date.now(),
    lastAltered: Date.now(),
  }),
}));

const testEvent = {
  headers: { "cognito-identity-id": "test" },
  pathParameters: { bannerId: "admin-banner-id" },
  body: null,
  queryStringParameters: {},
} as APIGatewayProxyEvent;

describe("Test fetchBanner API method", () => {
  test("Test Successful empty Banner Fetch", async () => {
    (dynamoDb.get as jest.Mock).mockResolvedValueOnce({
      Item: undefined,
    });
    const res = await fetchBanner(testEvent);
    expect(res.statusCode).toBe(StatusCodes.Ok);
  });

  test("Test Successful Banner Fetch", async () => {
    const res = await fetchBanner(testEvent);
    expect(res.statusCode).toBe(StatusCodes.Ok);
    const parsedBody = JSON.parse(res.body!);
    expect(parsedBody.title).toEqual("test banner");
    expect(parsedBody.description).toEqual("test description");
    expect(parsedBody.startDate).toEqual(1000);
    expect(parsedBody.endDate).toEqual(2000);
    expect(parsedBody.link).toEqual("https://www.example.com");
  });

  test("Test bannerKey not provided throws bad request error", async () => {
    testEvent.pathParameters = {};
    const res = await fetchBanner(testEvent);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test bannerKey empty throws bad request error", async () => {
    testEvent.pathParameters = { bannerId: "" };
    const res = await fetchBanner(testEvent);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test bannerKey invalid throws bad request error", async () => {
    testEvent.pathParameters = { bannerId: "key-that-doesnt-exist" };
    const res = await fetchBanner(testEvent);

    expect(res.statusCode).toBe(StatusCodes.BadRequest);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });
});
