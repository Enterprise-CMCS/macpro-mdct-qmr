import { getMeasuresFromTable } from "../../storage/measures";
import { testCoreSet, testMeasure } from "../../test-util/testEvents";
import { MeasureStatuses } from "@qmr/shared";
import { updateCoreSetProgress } from "../updateCoreProgress";

jest.mock("../../storage/measures", () => ({
  getMeasuresFromTable: jest.fn(),
}));
const mockGetMeasures = jest.mocked(getMeasuresFromTable);

describe("Test the Update Core Set Progress", () => {
  test("Test updateCoreSetProgress with length 0", async () => {
    await updateCoreSetProgress("CO", 2026, []);
    // No exception - we're all good here.
  });

  describe("Test the updateCoreSetProgress with length > 0", () => {
    test("Test measure.status === complete", async () => {
      const coreSet = JSON.parse(JSON.stringify(testCoreSet));
      mockGetMeasures.mockResolvedValue([
        { ...testMeasure, status: MeasureStatuses.Complete },
      ]);
      await updateCoreSetProgress("CO", 2026, [coreSet]);
      expect(coreSet).toEqual(
        expect.objectContaining({
          progress: {
            numComplete: 1,
            numAvailable: 1,
          },
        })
      );
    });

    test("Test measure.status !== complete", async () => {
      const coreSet = JSON.parse(JSON.stringify(testCoreSet));
      mockGetMeasures.mockResolvedValue([
        { ...testMeasure, status: MeasureStatuses.Incomplete },
      ]);
      await updateCoreSetProgress("CO", 2026, [coreSet]);

      expect(coreSet).toEqual(
        expect.objectContaining({
          progress: {
            numComplete: 0,
            numAvailable: 1,
          },
        })
      );
    });

    test("Test coreSet exists but no associated measures", async () => {
      const coreSet = JSON.parse(JSON.stringify(testCoreSet));
      mockGetMeasures.mockResolvedValue([]);
      await updateCoreSetProgress("CO", 2026, [coreSet]);
      expect(coreSet).toEqual(
        expect.objectContaining({
          progress: {
            numComplete: 0,
            numAvailable: 0,
          },
        })
      );
    });
  });
});
