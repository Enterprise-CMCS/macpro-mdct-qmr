import handlerLib from "../handler-lib";
import { testEvent } from "../../test-util/testEvents";
import * as logger from "../debug-lib";
import { emptyParser } from "../../utils/parseParameters";
import { User } from "../../types";
import { getUserFromEvent } from "../authentication";
import { ok, StatusCodes } from "../response-lib";

jest.mock("../debug-lib", () => ({
  ...jest.requireActual("../debug-lib"),
  init: jest.fn(),
  debug: jest.fn(),
  error: jest.fn(),
  flush: jest.fn(),
}));

jest.mock("../authentication", () => ({
  getUserFromEvent: jest.fn(),
}));
const mockUser = {} as User;
jest.mocked(getUserFromEvent).mockResolvedValue(mockUser);

describe("Test Lambda Handler Lib", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Test successful authorized lambda workflow", async () => {
    const testFunc = jest.fn().mockResolvedValue(ok("test"));
    const handler = handlerLib(emptyParser, testFunc);

    const res = await handler(testEvent);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(res.body).toContain("test");
    expect(logger.init).toHaveBeenCalled();
    expect(logger.debug).toHaveBeenCalledWith(
      "API event: %O",
      expect.objectContaining({
        body: testEvent.body,
        pathParameters: testEvent.pathParameters,
        queryStringParameters: testEvent.queryStringParameters,
      })
    );
    expect(logger.flush).toHaveBeenCalled();
    expect(testFunc).toHaveBeenCalledWith({
      body: {},
      parameters: { allParamsValid: true },
      user: mockUser,
    });
  });

  test("Test Errored lambda workflow", async () => {
    const err = new Error("Test Error");
    const testFunc = jest.fn().mockImplementation(() => {
      throw err;
    });
    const handler = handlerLib(emptyParser, testFunc);

    const res = await handler(testEvent);

    expect(logger.error).toHaveBeenCalledWith("Error: %O", err);
    expect(logger.flush).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.InternalServerError);
    expect(res.body).toBe("Test Error");
    expect(testFunc).toHaveBeenCalledWith({
      body: {},
      parameters: { allParamsValid: true },
      user: mockUser,
    });
  });
});
