import { deleteBanner } from "../delete";
import { proxyEvent } from "./proxyEvent";
import { Errors, StatusCodes } from "../../../utils/constants/constants";
import { getUserFromEvent } from "../../../libs/authentication";
import { UserRoles } from "@qmr/shared";
import { User } from "../../../types";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockGetUser = jest.mocked(getUserFromEvent);
mockGetUser.mockResolvedValue({ role: UserRoles.ADMIN } as User);

const event = { ...proxyEvent, httpMethod: "DEL" };

jest.mock("../../../libs/dynamodb-lib", () => ({
  delete: jest.fn().mockResolvedValue("DELETED"),
}));

describe("Test deleteBanner API method", () => {
  test("Test Successful Banner Deletion", async () => {
    const res = await deleteBanner(event);
    expect(res.statusCode).toBe(StatusCodes.SUCCESS);
    expect(res.body).toBeUndefined();
  });

  test("Test unauthorized user attempt", async () => {
    mockGetUser.mockResolvedValueOnce({ role: UserRoles.STATE_USER } as User);
    const res = await deleteBanner(event);
    expect(res.statusCode).toBe(StatusCodes.UNAUTHORIZED);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test bannerKey not provided throws bad request error", async () => {
    event.pathParameters = {};
    const res = await deleteBanner(event);

    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test bannerKey empty throws bad request error", async () => {
    event.pathParameters = { bannerId: "" };
    const res = await deleteBanner(event);

    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test bannerKey invalid throws bad request error", async () => {
    event.pathParameters = { bannerId: "hi-how-are-you" };
    const res = await deleteBanner(event);

    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });
});
