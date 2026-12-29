import { ComponentFlagType } from "shared/commonQuestions/OptionalMeasureStrat/context";
import { DataDrivenTypes } from "./TypeDataDriven";
import { CoreSetKey } from "./GlobalTypes";
import { LabelData } from "utils";

export interface customData {
  rateReadOnly?: boolean;
  calcTotal?: boolean;
  customTotalLabel?: string;
  rateScale?: number;
  customMask?: RegExp;
  customNumeratorLabel?: string;
  customDenominatorLabel?: string;
  customRateLabel?: string;
  allowNumeratorGreaterThanDenominator?: boolean;
  showtextbox?: boolean;
  dataSrcRadio?: boolean;
  removeLessThan30?: boolean;
  rateCalc?: RateFormula;
  customPrompt?: string;
  RateComponent?: RateComp;
  populationSampleSize?: boolean;
  notCollectingOMS?: boolean;
}

export const validationFunctions = [
  "validateReasonForNotReporting",
  "validateDeviationTextFieldFilled",
  "validateAtLeastOneDataSourceType",
  "validateAtLeastOneDataSource",
  "validateYearFormat",
  "validateDateRangeRadioButtonCompletion",
  "validateBothDatesCompleted",
  "validateAtLeastOneDefinitionOfPopulation",
  "validateAtLeastOneDeliverySystem",
  "validateFfsRadioButtonCompletion",
  "validateOPMRates",

  "validateAtLeastOneRateComplete",
  "validateRateZeroPM",
  "validateRateZeroOMS",
  "validateRateNotZeroPM",
  "validateRateNotZeroOMS",
  "validateNumeratorsLessThanDenominatorsPM",
  "validateNumeratorLessThanDenominatorOMS",

  "validateRequiredRadioButtonForCombinedRates",
  "validateAtLeastOneDeviationFieldFilled",
  "validateOneCategoryDenomHigherThanOtherDenomPM",
  "validateOneCategoryDenomHigherThanOtherDenomOMS",
  "validateOneQualDenomHigherThanOtherDenomPM",
  "validateOneQualDenomHigherThanOtherDenomOMS",
  "validateOMSTotalNDR",
  "validateOneCatRateHigherThanOtherCatOMS",
  "validateTotalNDR",
  "validateEqualQualifierDenominatorsPM",
  "validateOneCatRateHigherThanOtherCatPM",
  "validateDualPopInformationPM",
  "validateEqualCategoryDenominatorsPM",
  "ComplexValidateDualPopInformation",
  "ComplexAtLeastOneRateComplete",
  "ComplexNoNonZeroNumOrDenom",
  "ComplexValidateAtLeastOneNDRInDeviationOfMeasureSpec",
  "ComplexValidateNDRTotals",
  "validateSameDenominatorSetsOMS",
  "PCRatLeastOneRateComplete",
  "PCRnoNonZeroNumOrDenom",
  "PCRvalidateAtLeastOneNDRInDeviationOfMeasureSpec",
  "validateEqualQualifierDenominatorsOMS",
  "validateOneQualRateHigherThanOtherQualOMS",
  "validateEqualCategoryDenominatorsOMS",
  "validateOneQualRateHigherThanOtherQualPM",
  "ComplexValueSameCrossCategory",
  "validateHedisYear",
  /** If data source is Hybrid or CMRR, hybrid population must be included */
  "validateHybridMeasurePopulation",
  /** Every category should have the same denominator */
  "validateEqualQualifierOfCategoryDenominatorsOMS",
  /** Every category should have the same denominator */
  "validateEqualQualifierOfCategoryDenominatorsPM",
  "validateCollecting",
  "validateOneQualRateLessThanOrEqualToOtherQualRatesOMS",
  "validateOneQualRateLessThanOrEqualToOtherQualRatesPM",
] as const;

export type ValidationFunction = (typeof validationFunctions)[number];

/** These validations are used by every measure */
export const globalValidations: ValidationFunction[] = [
  "validateReasonForNotReporting",
  "validateDeviationTextFieldFilled",
  "validateAtLeastOneDataSourceType",
  "validateAtLeastOneDataSource",
  "validateYearFormat",
  "validateDateRangeRadioButtonCompletion",
  "validateBothDatesCompleted",
  "validateAtLeastOneDefinitionOfPopulation",
  "validateAtLeastOneDeliverySystem",
  "validateFfsRadioButtonCompletion",
  "validateOPMRates",
];

/** These validations should be used by every measure, unless there is a good reason */
export const commonValidations: ValidationFunction[] = [
  "validateAtLeastOneRateComplete",
  "validateRateZeroPM",
  "validateRateZeroOMS",
  "validateRateNotZeroPM",
  "validateRateNotZeroOMS",
  "validateNumeratorsLessThanDenominatorsPM",
  "validateNumeratorLessThanDenominatorOMS",
];

export interface MeasureTemplateData {
  type: string;
  coreset: CoreSetKey;
  hybridMeasure?: boolean;
  performanceMeasure: DataDrivenTypes.PerformanceMeasure;
  dataSource?: DataDrivenTypes.DataSource;
  custom?: customData;
  opm?: {
    excludeOptions?: string[];
    componentFlag?: ComponentFlagType;
  };
  validations?: ValidationFunction[]; //TO DO: remove question mark (?) once refactoring is finished
  override?: {
    validateAtLeastOneDeviationFieldFilled?: Function;
    validateTotalNDR?: { categories: LabelData[]; errorMessage: boolean };
    validateEqualQualifierDenominatorsPM?: {
      category: boolean;
      errorMessage: boolean;
    };
    validateOneCatRateHigherThanOtherCat?: {
      highIndex?: number;
      lowIndex?: number;
      increment?: number;
    }[];
    validateOneCatRateHigherThanOtherCatPM?: { increment: number };
    validateDualPopInformationPM?: {
      dualPopInfoArray?: boolean;
      ageIndex: number;
      errorLabel?: string;
    };
    validateEqualCategoryDenominatorsPM?: {
      qualifiers?: LabelData[];
    };
    validateOneCatRateHigherThanOtherCatOMS?: {
      increment?: number;
    };
    validateOneQualRateHigherThanOtherQual?: {
      higherIndex?: number;
      lowerIndex?: number;
    };
    omsValidations?: {
      dataSource: boolean;
    };
    validateEqualQualifierOfCategoryDenominators?: {
      categories: string[];
      qualifiers: string[];
    }[];
    validateOneQualRateLessThanOrEqualToOtherQualRates?: {
      qualId?: string;
      otherQualIds?: string[];
      errorMessage?: string;
    };
    validateOneQualDenomHigherThanOtherDenom?: {
      higherIndex: number;
      lowerIndex: number;
    }[];
    validateOneCategoryDenomHigherThanOtherDenom?: {
      higherCategory: string;
      lowerCategory: string;
    }[];
  };
}

export interface AutocompletedMeasureTemplateData {
  performanceMeasureText: string;
  performanceMeasureSubtext?: string | [];
  performanceMeasureList?: string[];
}
