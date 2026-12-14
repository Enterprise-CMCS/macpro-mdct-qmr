process.env.MeasuresTable = "SAMPLE TABLE";

import { deleteMeasure } from "../delete";
import dbLib from "../../../libs/dynamodb-lib";
import { testEvent } from "../../../test-util/testEvents";
import { StatusCodes, Errors } from "../../../utils/constants/constants";
import { canWriteStateData } from "../../../libs/authorization";

jest.mock("../../../libs/authentication", () => ({
  getUserFromEvent: jest.fn().mockResolvedValue({}),
}));

jest.mock("../../../libs/authorization", () => ({
  canWriteStateData: jest.fn().mockResolvedValue(true),
}));

jest.mock("../../../libs/dynamodb-lib", () => ({
  delete: jest.fn(),
}));

const event = { ...testEvent };

describe("Test Delete Measure Handler", () => {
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

  test("Test unauthorized user attempt (incorrect state)", async () => {
    jest.mocked(canWriteStateData).mockReturnValueOnce(false);
    const res = await deleteMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.UNAUTHORIZED);
    expect(res.body).toContain(Errors.UNAUTHORIZED);
  });

  test("Test missing params", async () => {
    event.pathParameters = null;
    const res = await deleteMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test invalid params", async () => {
    event.pathParameters = {
      state: "YA",
      year: "2020",
      coreSet: "YLTR",
      measure: "EEE-EE",
    };
    const res = await deleteMeasure(event);
    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res.body).toContain(Errors.MISSING_DATA);
  });

  test("Test Successful Run of Measure Deletion", async () => {
    const res = await deleteMeasure(event);

    expect(res.statusCode).toBe(StatusCodes.SUCCESS);
    expect(res.body).toBeUndefined();
    expect(dbLib.delete).toHaveBeenCalledWith({
      TableName: "SAMPLE TABLE",
      Key: {
        compoundKey: "IN2022ACS",
        measure: "AAB-AD",
      },
    });
  });
});
