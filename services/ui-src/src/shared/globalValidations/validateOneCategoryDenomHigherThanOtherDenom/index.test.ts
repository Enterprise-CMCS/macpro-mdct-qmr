import {
  validateOneCategoryDenomHigherThanOtherDenomPM as validatePM,
  validateOneCategoryDenomHigherThanOtherDenomOMS as validateOMS,
} from ".";
import { PerformanceMeasureData } from "shared/commonQuestions/PerformanceMeasure/data";

describe("validateOneCategoryDenomHigherThanOtherDenom", () => {
  const labelData = {
    categories: [
      { label: "Testing", id: "123" },
      { label: "Treatment", id: "456" },
    ],
    qualifiers: [
      { label: "Children", id: "abc" },
      { label: "Adults", id: "def" },
    ],
  } as PerformanceMeasureData;
  const formData = {
    PerformanceMeasure: {
      rates: {
        "123": [
          { uid: "123.abc", denominator: "30" }, // children tested
          { uid: "123.def", denominator: "80" }, // adults tested
        ],
        "456": [
          { uid: "456.abc", denominator: "10" }, // children treated
          { uid: "456.def", denominator: "25" }, // adults treated
        ],
      },
    },
  };

  it("should not return errors if the designated denominator is high enough", () => {
    const errors = validatePM(formData, labelData, "123", "456");
    expect(errors).toEqual([]);
  });

  it("should return an error if the designated denominator is too low", () => {
    const badFormData = JSON.parse(JSON.stringify(formData));
    badFormData.PerformanceMeasure.rates["123"][0].denominator = "5"; // children tested
    const errors = validatePM(badFormData, labelData, "123", "456");
    expect(errors).toEqual([
      {
        errorLocation: "Performance Measure",
        errorMessage:
          "Treatment denominator must be less than or equal to Testing denominator for Children.",
      },
    ]);
  });

  it("should test every qualifier", () => {
    const badFormData = JSON.parse(JSON.stringify(formData));
    badFormData.PerformanceMeasure.rates["123"][0].denominator = "5"; // children tested
    badFormData.PerformanceMeasure.rates["123"][1].denominator = "5"; // adults tested
    const errors = validatePM(badFormData, labelData, "123", "456");
    expect(errors.length).toBe(2);
  });

  it("should validate OMS data", () => {
    const omsData = {
      rates: {
        "123": {
          abc: [{ uid: "123.abc", denominator: "5" }], // children tested
          def: [{ uid: "123.def", denominator: "80" }], // adults tested
        },
        "456": {
          abc: [{ uid: "456.abc", denominator: "10" }], // children treated
          def: [{ uid: "456.def", denominator: "25" }], // adults treated
        },
      },
    };
    const omsValidator = validateOMS("123", "456");
    const errors = omsValidator({
      rateData: omsData,
      categories: labelData.categories!,
      qualifiers: labelData.qualifiers!,
      label: ["mock label"],
      locationDictionary: (x) => x[0],
      isOPM: false,
    });
    expect(errors).toEqual([
      {
        errorLocation: "Optional Measure Stratification: mock label",
        errorMessage:
          "Treatment denominator must be less than or equal to Testing denominator for Children.",
      },
    ]);
  });
});
