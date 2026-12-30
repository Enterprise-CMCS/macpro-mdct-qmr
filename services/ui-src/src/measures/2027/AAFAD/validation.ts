import { FormRateField } from "shared/types/TypeValidations";
import { categories, qualifiers } from "./data";

const validateSum = (
  parts: (FormRateField | undefined)[],
  total: FormRateField | undefined,
  description: string
): FormError[] => {
  const errors: FormError[] = [];

  for (const field of ["numerator", "denominator"] as const) {
    const values = parts
      .map((part) => part?.[field])
      .filter((value): value is string => value !== undefined && value !== "");
    const totalValue = total?.[field];
    if (values.length === 0) continue;

    if (
      !totalValue ||
      Number(totalValue) !==
        values.reduce((sum, value) => sum + Number(value), 0)
    ) {
      errors.push({
        errorLocation: "Performance Measure",
        errorMessage: `The ${description} ${field} must equal the sum of the corresponding ${field}s.`,
      });
    }
  }
  return errors;
};

export const validateAAFTotals = (rates: FormRateField[][]): FormError[] => {
  const ageTotals = qualifiers.flatMap((qualifier, index) =>
    validateSum(
      [rates[0]?.[index], rates[1]?.[index]],
      rates[2]?.[index],
      `total (Ages 18 to 64) ${qualifier.label}`
    )
  );
  const diagnosisTotals = categories.flatMap((category, index) => {
    const categoryRates = rates[index] ?? [];
    return validateSum(
      [categoryRates[1], categoryRates[2]],
      categoryRates[0],
      `${category.label} combined COPD diagnosis`
    );
  });

  return [...ageTotals, ...diagnosisTotals];
};
