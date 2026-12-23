import { RateFields } from "shared/types";
import { FormRateField } from "shared/types/TypeValidations";
export function validateNDRTotalsMatchSum(
  performanceMeasureArray: FormRateField[][]
) {
  const errorArray: FormError[] = [];

  const flatRates = performanceMeasureArray.flat().filter(Boolean);
  const hasCategorySpecificData = flatRates.some((rate) =>
    rate.category?.includes(":")
  );

  if (!hasCategorySpecificData) {
    const missingTotals = {
      numerator: new Set<FormRateField>(),
      denominator: new Set<FormRateField>(),
    };
    const addError = (
      parts: FormRateField[],
      total: FormRateField,
      partLabel: string,
      totalLabel: string,
      category?: string
    ) => {
      for (const field of ["numerator", "denominator"] as const) {
        const otherField = field === "numerator" ? "denominator" : "numerator";
        const enteredParts = parts.filter(
          (part) => part[field] || part[otherField]
        );
        const errorMessage = `The ${field}s for ${partLabel} should sum to the ${totalLabel} ${field}${category ? ` for ${category}` : ""}.`;
        if (!total[field] && enteredParts.some((part) => part[field])) {
          if (!missingTotals[field].has(total)) {
            missingTotals[field].add(total);
            errorArray.push({
              errorLocation: "Performance Measure",
              errorMessage,
            });
          }
          continue;
        }
        if (
          !total[field] ||
          enteredParts.length === 0 ||
          enteredParts.some((part) => !part[field])
        ) {
          continue;
        }

        const totalValue = Number(total[field]);
        const values = enteredParts.map((part) => Number(part[field]));
        if (
          Number.isFinite(totalValue) &&
          values.every(Number.isFinite) &&
          totalValue !== values.reduce((sum, value) => sum + value, 0)
        ) {
          errorArray.push({
            errorLocation: "Performance Measure",
            errorMessage,
          });
        }
      }
    };

    for (const ndrSet of performanceMeasureArray) {
      const total = ndrSet.find((rate) => rate.isTotal);
      if (!total) continue;
      const parts = ndrSet.filter((rate) => !rate.isTotal);
      addError(
        parts,
        total,
        parts
          .map((rate) => rate.label)
          .filter(Boolean)
          .join(" and "),
        total.label ?? "Total",
        total.category
      );
    }

    const totalCategory = performanceMeasureArray.at(-1);
    if (totalCategory) {
      const qualifierCount = Math.max(
        ...performanceMeasureArray.map((ndrSet) => ndrSet.length)
      );
      for (
        let qualifierIndex = 0;
        qualifierIndex < qualifierCount;
        qualifierIndex++
      ) {
        const total = totalCategory[qualifierIndex] ?? {};
        const parts = performanceMeasureArray
          .slice(0, -1)
          .map((ndrSet) => ndrSet[qualifierIndex])
          .filter(Boolean) as FormRateField[];
        if (parts.length > 0) {
          addError(
            parts,
            total,
            [
              ...new Set(parts.map((rate) => rate.category).filter(Boolean)),
            ].join(" and "),
            total.label ?? parts[0].label ?? "Total"
          );
        }
      }
    }

    return errorArray;
  }

  const allRates = Object.values(performanceMeasureArray)
    .filter((arr): arr is RateFields[] => arr !== undefined)
    .flat();

  const requiredFields = [
    "numerator",
    "denominator",
    "label",
    "category",
  ] as const;
  type CompletedRate = RateFields &
    Required<Pick<RateFields, (typeof requiredFields)[number]>>;
  const isCompleted = (rate: RateFields): rate is CompletedRate =>
    requiredFields.every((field) => rate[field]) &&
    rate.category!.includes(":");

  const groupKeyOf = (rate: CompletedRate) => {
    const [categoryType, _subCategory] = rate.category.split(":");
    return `${categoryType} - ${rate.label}`;
  };

  const groups: Record<string, CompletedRate[]> = {};
  for (let rate of allRates) {
    if (!isCompleted(rate)) continue;
    const groupKey = groupKeyOf(rate);
    groups[groupKey] = [...(groups[groupKey] ?? []), rate];
  }

  for (let group of Object.values(groups)) {
    let totalRate = group.find((rate) => rate.isTotal);
    let otherRates = group.filter((rate) => !rate.isTotal);
    if (!totalRate) continue;

    const numeratorSum = otherRates
      .map((rate) => parseInt(rate.numerator))
      .reduce((sum, num) => sum + num, 0);
    if (parseInt(totalRate.numerator) !== numeratorSum) {
      errorArray.push({
        errorLocation: "Performance Measure",
        errorMessage:
          "The numerators for each diagnosis cohort should sum to the total SUD numerator.",
      });
    }

    const denominatorSum = otherRates
      .map((rate) => parseInt(rate.denominator))
      .reduce((sum, num) => sum + num, 0);
    if (parseInt(totalRate.denominator) !== denominatorSum) {
      errorArray.push({
        errorLocation: "Performance Measure",
        errorMessage:
          "The denominators for each diagnosis cohort should sum to the total SUD denominator.",
      });
    }
  }

  return errorArray;
}
