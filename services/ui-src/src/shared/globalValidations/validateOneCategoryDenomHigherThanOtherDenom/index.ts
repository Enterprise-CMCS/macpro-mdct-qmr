import * as Types from "shared/types";
import {
  OmsValidationCallback,
  UnifiedValFuncProps as UVFP,
} from "../../types/TypeValidations";
import {
  convertOmsDataToRateArray,
  getPerfMeasureRateArray,
} from "../dataDrivenTools";

interface ValProps extends UVFP {
  higherCategory: string;
  lowerCategory: string;
}

const _validation = ({
  location,
  categories,
  qualifiers,
  rateData,
  higherCategory,
  lowerCategory,
}: ValProps) => {
  if (!qualifiers) return [];
  if (rateData.flat().some((rate) => !rate.uid)) return [];
  const errorArray: FormError[] = [];

  for (const qualifier of qualifiers) {
    const rates = rateData
      .flat()
      .filter((rate) => rate.uid!.split(".")[1] === qualifier.id);
    const highRate = rates.find(
      (rate) => rate.uid!.split(".")[0] === higherCategory
    );
    const lowRate = rates.find(
      (rate) => rate.uid!.split(".")[0] === lowerCategory
    );

    if (
      highRate &&
      lowRate &&
      highRate.denominator &&
      lowRate.denominator &&
      parseFloat(highRate.denominator) < parseFloat(lowRate.denominator)
    ) {
      const highLabel = categories?.find((c) => c.id === higherCategory)?.label;
      const lowLabel = categories?.find((c) => c.id === lowerCategory)?.label;
      errorArray.push({
        errorLocation: location,
        errorMessage: `${lowLabel} denominator must be less than or equal to ${highLabel} denominator for ${qualifier.label}.`,
      });
    }
  }

  return errorArray;
};

/**
 * Validates that one category's denominator is higher than the other specified category's denominator
 * @note this function returns the oms validation function
 *
 * @param higherCategory which category ID should have the higher denominator
 * @param lowerCategory which category ID should have the lower denominator
 */
export const validateOneCategoryDenomHigherThanOtherDenomOMS = (
  higherCategory: string,
  lowerCategory: string
): OmsValidationCallback => {
  return ({
    rateData,
    categories,
    qualifiers,
    label,
    locationDictionary,
    isOPM,
  }) => {
    if (isOPM) return [];
    return _validation({
      categories,
      qualifiers,
      higherCategory,
      lowerCategory,
      location: `Optional Measure Stratification: ${locationDictionary(label)}`,
      rateData: convertOmsDataToRateArray(categories, qualifiers, rateData),
    });
  };
};

/**
 * Validates that one category's denominator is higher than the other specified category's denominator
 *
 * @param data form data
 * @param pmData data driven information
 * @param higherCategory which category ID should have the higher denominator
 * @param lowerCategory which category ID should have the lower denominator
 */
export const validateOneCategoryDenomHigherThanOtherDenomPM = (
  data: Types.PerformanceMeasure,
  pmData: Types.DataDrivenTypes.PerformanceMeasure,
  higherCategory: string,
  lowerCategory: string
) => {
  return _validation({
    higherCategory,
    location: "Performance Measure",
    lowerCategory,
    rateData: getPerfMeasureRateArray(data, pmData),
    categories: pmData.categories,
    qualifiers: pmData.qualifiers,
  });
};
