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

  it("does not report sum errors for blank rates", () => {
    const blankRates = validRates.map((category) =>
      category.map((field) => ({ ...field, numerator: "", denominator: "" }))
    );

    expect(validateNDRTotalsMatchSum(blankRates)).toEqual([]);
    expect(validateNDRTotalsMatchSum([[], [], []])).toEqual([]);
  });

  it("accepts correct totals when only Without COPD Diagnosis is filled in", () => {
    const rates = validRates.map((category, index) =>
      category.map((field, qualifierIndex) => ({
        ...field,
        numerator: qualifierIndex === 1 ? "" : ["1", "2", "3"][index],
        denominator: qualifierIndex === 1 ? "" : ["5", "5", "10"][index],
      }))
    );

    expect(validateNDRTotalsMatchSum(rates)).toEqual([]);
  });

  it("reports a missing combined total when both COPD groups are entered", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[2][0].numerator = "";
    rates[2][0].denominator = "";

    expect(validateNDRTotalsMatchSum(rates)).toEqual([
      {
        errorLocation: "Performance Measure",
        errorMessage:
          "The numerators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) numerator for Total (Ages 5 to 17).",
      },
      {
        errorLocation: "Performance Measure",
        errorMessage:
          "The denominators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) denominator for Total (Ages 5 to 17).",
      },
    ]);
  });

  it("reports missing totals when the entire total age group is absent", () => {
    const errors = validateNDRTotalsMatchSum([
      validRates[0],
      validRates[1],
      [],
    ]);

    expect(errors).toHaveLength(6);
    const blankTotals = validRates[2].map((rate) => ({
      ...rate,
      numerator: "",
      denominator: "",
    }));
    expect(
      validateNDRTotalsMatchSum([validRates[0], validRates[1], blankTotals])
    ).toEqual(errors);
    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The numerators for Ages 5 to 11 and Ages 12 to 17 should sum to the With COPD Diagnosis numerator.",
    });
    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The denominators for Ages 5 to 11 and Ages 12 to 17 should sum to the Without COPD Diagnosis denominator.",
    });
  });

  it("still checks entered parts when the other COPD group is blank", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[0][1].numerator = "";
    rates[0][1].denominator = "";
    rates[0][0].numerator = "3";

    expect(validateNDRTotalsMatchSum(rates)).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The numerators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) numerator for Ages 5 to 11.",
    });
  });

  it("does not treat an unfinished numerator or denominator as zero", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[0][1].numerator = "";

    const errors = validateNDRTotalsMatchSum(rates);
    expect(
      errors.some((error) => error.errorMessage.includes("numerators"))
    ).toBe(false);
  });

  it("checks zero values rather than treating them as blank", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field, numerator: "0" }))
    );
    expect(validateNDRTotalsMatchSum(rates)).toEqual([]);
    rates[0][0].numerator = "1";
    expect(validateNDRTotalsMatchSum(rates)).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The numerators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) numerator for Ages 5 to 11.",
    });
  });

  it("identifies the age group in a denominator error", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[1][0].denominator = "9";

    const errors = validateNDRTotalsMatchSum(rates);

    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The denominators for With COPD Diagnosis and Without COPD Diagnosis should sum to the Total (With and without COPD Diagnosis) denominator for Ages 12 to 17.",
    });
  });

  it("reports cross-age numerator and denominator mismatches", () => {
    const rates = validRates.map((category) =>
      category.map((field) => ({ ...field }))
    );
    rates[2][1].numerator = "3";
    rates[2][2].denominator = "9";

    const errors = validateNDRTotalsMatchSum(rates);
    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The numerators for Ages 5 to 11 and Ages 12 to 17 should sum to the With COPD Diagnosis numerator.",
    });
    expect(errors).toContainEqual({
      errorLocation: "Performance Measure",
      errorMessage:
        "The denominators for Ages 5 to 11 and Ages 12 to 17 should sum to the Without COPD Diagnosis denominator.",
    });
  });
});
