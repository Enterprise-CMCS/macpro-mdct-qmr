import { validationTemplate } from "./validationTemplate";
import { DefaultFormData as FormData } from "shared/types/FormData";
import { testFormData } from "shared/globalValidations/testHelpers/_testFormData";
import {
  testComplexValidations,
  testMeasure,
  testOMSValidations,
  testValidations,
} from "shared/globalValidations/testHelpers/_testMeasure";
import * as DC from "dataConstants";
import { data as tscAd } from "./TSCAD/data";
import {
  generateOmsQualifierRateData,
  generatePmQualifierRateData,
} from "utils/testUtils/validationHelpers";

jest.mock("utils", () => ({
  ...jest.requireActual("utils"),
  isLegacyLabel: jest.fn().mockReturnValue(false),
}));

const defaultFormData = {
  ...(testFormData as FormData),
  [DC.DATA_SOURCE_SELECTIONS]: {},
  [DC.DEFINITION_DENOMINATOR_OTHER]: "mock other description",
};

describe("Test validationTemplate", () => {
  it("there are not validation errors", () => {
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: [...testValidations, ...testComplexValidations],
    };
    const error = validationTemplate(defaultFormData, modifiedTestMeasure);
    expect(error).toStrictEqual([]);
  });
  it("throws an error when a validation doesn't exist", () => {
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: ["NonExistentValidation"] as any,
    };
    expect(() =>
      validationTemplate(defaultFormData, modifiedTestMeasure)
    ).toThrow(
      `Validation function NonExistentValidation not recognized! See validationTemplate.tsx`
    );
  });
  it("validateEqualQualifierDenominatorsPM error", () => {
    const modifiedFormData = {
      ...defaultFormData,
      [DC.PERFORMANCE_MEASURE]: {
        [DC.RATES]: {
          qyic1D: [{ numberator: "2", denominator: "3", rate: "66.7" }],
        },
      },
    };
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: [...testValidations],
      override: {
        validateEqualQualifierDenominatorsPM: {
          category: true,
          errorMessage: true,
        },
        validateEqualCategoryDenominatorsPM: {
          qualifiers: testMeasure.performanceMeasure.qualifiers,
        },
      },
    };
    const error = validationTemplate(modifiedFormData, modifiedTestMeasure);
    expect(error).toStrictEqual([
      {
        errorLocation: "Performance Measure",
        errorMessage:
          "Should not have partially filled NDR sets for Ages 18 to 64.",
      },
    ]);
  });
  it("there are no oms validations errors", () => {
    const modifiedFormData = {
      ...defaultFormData,
      [DC.OMS]: { [DC.OPTIONS]: [], [DC.SELECTIONS]: {} },
    };
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: [...testOMSValidations],
    };
    const error = validationTemplate(modifiedFormData, modifiedTestMeasure);
    expect(error).toStrictEqual([]);
  });
  it("there are no complex validations errors", () => {
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: [...testValidations, ...testComplexValidations],
    };
    modifiedTestMeasure.performanceMeasure.measureName = "AIFHH";

    const AIFHHerror = validationTemplate(defaultFormData, modifiedTestMeasure);
    expect(AIFHHerror).toStrictEqual([]);

    modifiedTestMeasure.performanceMeasure.measureName = "IUHH";
    const IUHHerror = validationTemplate(defaultFormData, modifiedTestMeasure);
    expect(IUHHerror).toStrictEqual([]);
  });
  it("there are no PCRHH validations errors", () => {
    const modifiedFormData = {
      ...defaultFormData,
      [DC.OMS]: { [DC.OPTIONS]: [], [DC.SELECTIONS]: {} },
    };
    const modifiedTestMeasure = {
      ...testMeasure,
      validations: [...testValidations, ...testComplexValidations],
    };
    modifiedTestMeasure.performanceMeasure.measureName = "PCRHH";
    const error = validationTemplate(modifiedFormData, modifiedTestMeasure);
    expect(error).toStrictEqual([]);
  });

  it("compares TSC-AD denominators for both age groups in PM and OMS", () => {
    const { categories, qualifiers } = tscAd.performanceMeasure;
    const rates = ["20", "30", "20", "30"].map((denominator) => ({
      numerator: "1",
      denominator,
      rate: "5.0",
    }));
    const formData = {
      ...defaultFormData,
      ...generatePmQualifierRateData(tscAd.performanceMeasure, rates),
      [DC.OMS]: {
        [DC.OPTIONS]: ["RaceNonHispanic"],
        [DC.SELECTIONS]: {
          RaceNonHispanic: {
            [DC.SELECTIONS]: {
              White: {
                [DC.RATE_DATA]: generateOmsQualifierRateData(
                  categories!,
                  qualifiers!,
                  rates
                ),
              },
            },
          },
        },
      },
    };
    const errors = validationTemplate(formData, tscAd).filter((error) =>
      error.errorMessage.includes("denominator must be less than or equal")
    );
    // one error per age group, for both PM and OMS
    expect(errors).toHaveLength(4);
  });

  it("warns when TSC-AD is dual-eligible without 65+ data", () => {
    const formData: FormData = {
      ...defaultFormData,
      ...generatePmQualifierRateData(tscAd.performanceMeasure, [
        { numerator: "1", denominator: "20", rate: "5.0" },
        {},
        {},
        {},
      ]),
      [DC.DEFINITION_OF_DENOMINATOR]: [
        DC.DENOMINATOR_INC_MEDICAID_DUAL_ELIGIBLE,
      ],
    };
    // the check is skipped when Other Performance Measure rates exist
    delete (formData as Partial<FormData>)[DC.OPM_RATES];
    const errors = validationTemplate(formData, tscAd);
    expect(
      errors.filter((error) => error.errorMessage.includes("Age 65 and Older"))
    ).toHaveLength(1);
  });
});
