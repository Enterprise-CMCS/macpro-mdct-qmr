import {
  pmaNumeratorInitiationSum,
  pmaDenominatorInitiationSum,
  pmaNumeratorEngagementSum,
  pmaDenominatorEngagementSum,
  pmaCorrectSums,
} from "./validationHelpers";
import { validateNDRTotalsMatchSum } from ".";
import { FormRateField } from "shared/types/TypeValidations";

describe("Testing PM Total vs Sum validations", () => {
  it("should return no errors - all sums match total values", () => {
    const bothNumDenCorrect = validateNDRTotalsMatchSum(pmaCorrectSums);
    expect(bothNumDenCorrect.length).toBe(0);
  });

  it("should return numerator sum error - sums do not match totals for initiation values", () => {
    const valNumerator = validateNDRTotalsMatchSum(pmaNumeratorInitiationSum);
    expect(valNumerator.length).toBe(1);

    const result = valNumerator[0];
    expect(result.errorLocation).toBe("Performance Measure");
    expect(result.errorMessage).toBe(
      "The numerators for each diagnosis cohort should sum to the total SUD numerator."
    );
  });

  it("should return numerator sum error - sums do not match totals for engagement values", () => {
    const valNumerator = validateNDRTotalsMatchSum(pmaNumeratorEngagementSum);
    expect(valNumerator.length).toBe(1);

    const result = valNumerator[0];
    expect(result.errorLocation).toBe("Performance Measure");
    expect(result.errorMessage).toBe(
      "The numerators for each diagnosis cohort should sum to the total SUD numerator."
    );
  });

  it("should return denominator sum error - sums do not match totals for intiation values", () => {
    const valDenominators = validateNDRTotalsMatchSum(
      pmaDenominatorInitiationSum
    );
    expect(valDenominators.length).toBe(1);

    const result = valDenominators[0];
    expect(result.errorLocation).toBe("Performance Measure");
    expect(result.errorMessage).toBe(
      "The denominators for each diagnosis cohort should sum to the total SUD denominator."
    );
  });

  it("should return denominator sum error - sums do not match totals for engagement values", () => {
    const valDenominators = validateNDRTotalsMatchSum(
      pmaDenominatorEngagementSum
    );
    expect(valDenominators.length).toBe(1);

    const result = valDenominators[0];
    expect(result.errorLocation).toBe("Performance Measure");
    expect(result.errorMessage).toBe(
      "The denominators for each diagnosis cohort should sum to the total SUD denominator."
    );
  });
});

describe("Testing grouped NDR totals", () => {
  const rate = (
    numerator: string,
    denominator: string,
    label: string,
    category: string,
    isTotal = false
  ): FormRateField => ({ numerator, denominator, label, category, isTotal });

  const validRates: FormRateField[][] = [
    [
      rate(
        "2",
        "6",
        "Total (With and without COPD Diagnosis)",
        "Ages 5 to 11",
        true
      ),
      rate("1", "3", "With COPD Diagnosis", "Ages 5 to 11"),
      rate("1", "3", "Without COPD Diagnosis", "Ages 5 to 11"),
    ],
    [
      rate(
        "2",
        "4",
        "Total (With and without COPD Diagnosis)",
        "Ages 12 to 17",
        true
      ),
      rate("1", "2", "With COPD Diagnosis", "Ages 12 to 17"),
      rate("1", "2", "Without COPD Diagnosis", "Ages 12 to 17"),
    ],
    [
      rate(
        "4",
        "10",
        "Total (With and without COPD Diagnosis)",
        "Total (Ages 5 to 17)",
        true
      ),
      rate("2", "5", "With COPD Diagnosis", "Total (Ages 5 to 17)"),
      rate("2", "5", "Without COPD Diagnosis", "Total (Ages 5 to 17)"),
    ],
  ];

  it("should return no errors", () => {
    expect(validateNDRTotalsMatchSum(validRates)).toHaveLength(0);
  });

  it("should return an age-group denominator error", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[2][0].denominator = "9";

    const errors = validateNDRTotalsMatchSum(rates);

    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The denominators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) denominator.",
    });
  });

  it("should return a cross-age numerator error", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[2][1].numerator = "3";

    const errors = validateNDRTotalsMatchSum(rates);

    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The numerators for Ages 5 to 11 and Ages 12 to 17 should sum to the With COPD Diagnosis numerator.",
    });
  });
});
