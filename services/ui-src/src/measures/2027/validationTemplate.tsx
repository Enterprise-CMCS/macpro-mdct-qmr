import * as DC from "dataConstants";
import * as GV from "shared/globalValidations";
import { OMSData } from "shared/commonQuestions/OptionalMeasureStrat/data";
import { DefaultFormData as FormData } from "shared/types/FormData";
import {
  MeasureTemplateData,
  ValidationFunction,
} from "shared/types/MeasureTemplate";
import { OtherRatesFields } from "shared/types";
import { CoreSetIdentifier } from "@qmr/shared";

const sortOMSValidations = (
  OPM: OtherRatesFields[],
  PMD: MeasureTemplateData
) => {
  const AIFHHValidationsOMS: GV.Types.OmsValidationCallback = ({
    rateData,
    locationDictionary,
    label,
    qualifiers,
  }) => {
    return OPM === undefined
      ? [
          ...GV.ComplexNoNonZeroNumOrDenomOMS(
            rateData?.["aifhh-rate"]?.rates ?? {},
            false,
            PMD.performanceMeasure.ndrFormulas ?? [],
            `Optional Measure Stratification: ${locationDictionary(label)}`,
            qualifiers
          ),
        ]
      : [
          ...GV.ComplexNoNonZeroNumOrDenomOMS(
            rateData?.rates,
            true,
            PMD.performanceMeasure.ndrFormulas ?? [],
            `Optional Measure Stratification: ${locationDictionary(label)}`,
            qualifiers
          ),
        ];
  };

  const IUHHValidationOMS: GV.Types.OmsValidationCallback = ({
    rateData,
    locationDictionary,
    label,
    categories,
    qualifiers,
  }) => {
    return OPM === undefined
      ? [
          ...GV.ComplexNoNonZeroNumOrDenomOMS(
            rateData?.["iuhh-rate"]?.rates ?? {},
            false,
            PMD.performanceMeasure.ndrFormulas ?? [],
            `Optional Measure Stratification: ${locationDictionary(label)}`,
            categories
          ),
          ...GV.ComplexValueSameCrossCategoryOMS(
            rateData?.["iuhh-rate"]?.rates ?? {},
            categories,
            qualifiers,
            `Optional Measure Stratification: ${locationDictionary(label)}`
          ),
        ]
      : [
          ...GV.ComplexNoNonZeroNumOrDenomOMS(
            rateData?.rates,
            true,
            PMD.performanceMeasure.ndrFormulas ?? [],
            `Optional Measure Stratification: ${locationDictionary(label)}`,
            qualifiers
          ),
        ];
  };

  const PCRValidationOMS: GV.Types.OmsValidationCallback = ({
    rateData,
    locationDictionary,
    label,
    qualifiers,
  }) => {
    const rates = Object.keys(rateData?.rates ?? {}).map((x) => {
      return { rate: [rateData?.rates?.[x].OPM[0]] };
    });
    return [
      ...GV.PCRnoNonZeroNumOrDenom(
        [rateData?.["pcr-rate"] ?? []],
        rates ?? [],
        PMD.performanceMeasure.ndrFormulas ?? [],
        `Optional Measure Stratification: ${locationDictionary(label)}`
      ),
      ...GV.PCRatLeastOneRateComplete(
        [rateData?.["pcr-rate"] ?? []],
        rates ?? [],
        qualifiers,
        `Optional Measure Stratification: ${locationDictionary(label)}`,
        true
      ),
    ];
  };

  //these are complex measures so they have their own unique oms validation calls
  if (PMD.performanceMeasure.measureName === "AIFHH")
    return [AIFHHValidationsOMS];
  else if (PMD.performanceMeasure.measureName === "IUHH")
    return [IUHHValidationOMS];
  else if (
    PMD.performanceMeasure.measureName === "PCRAD" ||
    PMD.performanceMeasure.measureName === "PCRHH"
  ) {
    return [PCRValidationOMS];
  }

  //oms validation functions are called a little differently so we need to filter them out
  const omsCallbacks = PMD.validations!.filter((validation) =>
    validation.includes("OMS")
  ).map((validation) => omsValidations(validation, PMD));

  return [...omsCallbacks];
};

const omsValidations = (func: ValidationFunction, PMD: MeasureTemplateData) => {
  const categories = PMD.performanceMeasure.categories ?? [];
  const qualifiers = PMD.performanceMeasure.qualifiers ?? [];

  switch (func) {
    case "validateNumeratorLessThanDenominatorOMS":
      return GV.validateNumeratorLessThanDenominatorOMS();
    case "validateRateZeroOMS":
      return GV.validateRateZeroOMS();
    case "validateRateNotZeroOMS":
      return GV.validateRateNotZeroOMS();
    case "validateOneCategoryDenomHigherThanOtherDenomOMS":
      return (
        PMD.override?.validateOneCategoryDenomHigherThanOtherDenom ?? []
      ).flatMap(({ higherCategory, lowerCategory }) =>
        GV.validateOneCategoryDenomHigherThanOtherDenomOMS(
          higherCategory,
          lowerCategory
        )
      );
    case "validateOneQualDenomHigherThanOtherDenomOMS":
      if (PMD.override?.validateOneQualDenomHigherThanOtherDenom) {
        return PMD.override.validateOneQualDenomHigherThanOtherDenom.flatMap(
          ({ higherIndex, lowerIndex }) =>
            GV.validateOneQualDenomHigherThanOtherDenomOMS(
              higherIndex,
              lowerIndex
            )
        );
      } else {
        return GV.validateOneQualDenomHigherThanOtherDenomOMS();
      }
    case "validateOMSTotalNDR":
      return GV.validateOMSTotalNDR();
    case "validateEqualQualifierDenominatorsOMS":
      return GV.validateEqualQualifierDenominatorsOMS();
    case "validateOneCatRateHigherThanOtherCatOMS":
      const validateOneCatRateHigherThanOtherCat = PMD.override
        ?.validateOneCatRateHigherThanOtherCat ?? [
        { highIndex: 0, lowIndex: 1 },
      ];
      return validateOneCatRateHigherThanOtherCat.map((set) =>
        GV.validateOneCatRateHigherThanOtherCatOMS(
          set?.highIndex,
          set?.lowIndex,
          set?.increment
        )
      );
    case "validateOneQualRateHigherThanOtherQualOMS":
      return GV.validateOneQualRateHigherThanOtherQualOMS(
        PMD.override?.validateOneQualRateHigherThanOtherQual?.higherIndex,
        PMD.override?.validateOneQualRateHigherThanOtherQual?.lowerIndex
      );
    case "validateOneQualRateLessThanOrEqualToOtherQualRatesOMS":
      return GV.validateOneQualRateLessThanOrEqualToOtherQualRatesOMS(
        PMD.override?.validateOneQualRateLessThanOrEqualToOtherQualRates
      );
    case "validateSameDenominatorSetsOMS":
      return GV.validateSameDenominatorSetsOMS();
    case "validateEqualCategoryDenominatorsOMS":
      return GV.validateEqualCategoryDenominatorsOMS();
    case "validateEqualQualifierOfCategoryDenominatorsOMS":
      const sets =
        PMD.override?.validateEqualQualifierOfCategoryDenominators ?? [];
      return sets.map((set) =>
        GV.validateEqualQualifierOfCategoryDenominatorsOMS(
          categories.filter((cat) => set.categories.includes(cat.id)),
          qualifiers.filter((age) => set.qualifiers.includes(age.id))
        )
      );
    default:
      throw new Error(
        `OMS validation function ${func} not recognized! See validationTemplate.tsx`
      );
  }
};

//APM-CH & WCC-CH
const validateTotalNDRErrorMessage = (qualifier: string, fieldType: string) => {
  return `${fieldType} for the ${qualifier} Total rate is not equal to the sum of the ${qualifier} age-specific ${fieldType.toLowerCase()}s.`;
};

export const validationTemplate = (
  data: FormData,
  PMD: MeasureTemplateData,
  coreSetId?: CoreSetIdentifier
) => {
  const categories = PMD.performanceMeasure.categories ?? [];
  const qualifiers = PMD.performanceMeasure.qualifiers ?? [];

  const performanceMeasureArray = GV.getPerfMeasureRateArray(
    data,
    PMD.performanceMeasure
  );
  const validations = PMD.validations;

  const dateRange = data[DC.DATE_RANGE];
  const deviationReason = data[DC.DEVIATION_REASON];
  const didCalculationsDeviate = data[DC.DID_CALCS_DEVIATE] === DC.YES;
  const OPM = data[DC.OPM_RATES];

  const locationDictionary = GV.omsLocationDictionary(
    OMSData(data.OptionalMeasureStratification?.version, coreSetId),
    qualifiers,
    categories
  );

  const validateDualPopInformationArray = [
    performanceMeasureArray?.[0].filter((pm) => {
      return pm?.label === "Age 65 and older";
    }),
  ];

  const DefinitionOfDenominator = data[DC.DEFINITION_OF_DENOMINATOR];

  const validationList = (func: ValidationFunction) => {
    switch (func) {
      case "validateReasonForNotReporting":
      case "validateCollecting":
        return [];
      case "validateRequiredRadioButtonForCombinedRates":
        return GV.validateRequiredRadioButtonForCombinedRates(data);
      case "validateBothDatesCompleted":
        return GV.validateBothDatesCompleted(dateRange);
      case "validateYearFormat":
        return GV.validateYearFormat(dateRange);
      case "validateAtLeastOneDataSource":
        return GV.validateAtLeastOneDataSource(data);
      case "validateAtLeastOneRateComplete":
        return GV.validateAtLeastOneRateComplete(
          performanceMeasureArray,
          OPM,
          qualifiers,
          categories
        );
      case "validateRateZeroPM":
        return GV.validateRateZeroPM(
          performanceMeasureArray,
          OPM,
          qualifiers,
          data
        );
      case "validateRateNotZeroPM":
        return GV.validateRateNotZeroPM(
          performanceMeasureArray,
          OPM,
          qualifiers
        );
      case "validateNumeratorsLessThanDenominatorsPM":
        return GV.validateNumeratorsLessThanDenominatorsPM(
          performanceMeasureArray,
          OPM,
          qualifiers
        );
      case "validateOneCategoryDenomHigherThanOtherDenomPM":
        return (
          PMD.override?.validateOneCategoryDenomHigherThanOtherDenom ?? []
        ).flatMap(({ higherCategory, lowerCategory }) =>
          GV.validateOneCategoryDenomHigherThanOtherDenomPM(
            data,
            {
              categories,
              qualifiers,
            },
            higherCategory,
            lowerCategory
          )
        );
      case "validateOneQualDenomHigherThanOtherDenomPM":
        if (PMD.override?.validateOneQualDenomHigherThanOtherDenom) {
          return PMD.override.validateOneQualDenomHigherThanOtherDenom.flatMap(
            ({ higherIndex, lowerIndex }) =>
              GV.validateOneQualDenomHigherThanOtherDenomPM(
                data,
                {
                  categories,
                  qualifiers,
                },
                higherIndex,
                lowerIndex
              )
          );
        } else {
          return GV.validateOneQualDenomHigherThanOtherDenomPM(data, {
            categories,
            qualifiers,
          });
        }
      case "validateTotalNDR":
        return GV.validateTotalNDR(
          performanceMeasureArray,
          undefined,
          PMD.override?.validateTotalNDR?.categories,
          PMD.override?.validateTotalNDR?.errorMessage
            ? validateTotalNDRErrorMessage
            : undefined
        );
      case "validateEqualQualifierDenominatorsPM":
        //FUH-AD, FUH-CH, IET-AD, IET-HH, SFM-CH, W30-CH
        if (PMD.override?.validateEqualQualifierDenominatorsPM?.category) {
          let unfilteredSameDenominatorErrors: any[] = [];
          let filteredSameDenominatorErrors: any = [];
          let errorList: string[] = [];

          for (let i = 0; i < performanceMeasureArray.length; i += 2) {
            //errorMsg used for IET-AD & IET-HH
            const errorMsg = (qual: string) =>
              `Denominators must be the same for ${locationDictionary([
                qual,
              ])} for ${categories[i].label} and ${categories[i + 1].label}.`;

            unfilteredSameDenominatorErrors.push(
              ...GV.validateEqualQualifierDenominatorsPM(
                [performanceMeasureArray[i], performanceMeasureArray[i + 1]],
                qualifiers,
                undefined,
                PMD.override?.validateEqualQualifierDenominatorsPM?.errorMessage
                  ? errorMsg
                  : undefined
              )
            );
          }
          unfilteredSameDenominatorErrors.forEach((error) => {
            if (!errorList.includes(error.errorMessage)) {
              errorList.push(error.errorMessage);
              filteredSameDenominatorErrors.push(error);
            }
          });

          return filteredSameDenominatorErrors;
        }

        //APM-CH & WCC-CH
        const validateEqualQualifierDenominatorsErrorMessage = (
          qualifier: string
        ) => {
          const isTotal = qualifier.split(" ")[0] === "Total";
          return `${
            isTotal ? "" : "The "
          }${qualifier} denominator must be the same for each indicator.`;
        };

        //APM-CH, FUA-AD, FUA-HH, FUH-HH, FUM-AD & WCC-CH
        return GV.validateEqualQualifierDenominatorsPM(
          performanceMeasureArray,
          qualifiers,
          undefined,
          PMD.override?.validateEqualQualifierDenominatorsPM?.errorMessage
            ? validateEqualQualifierDenominatorsErrorMessage
            : undefined
        );
      case "validateOneCatRateHigherThanOtherCatPM":
        const validateOneCatRateHigherThanOtherCat = PMD.override
          ?.validateOneCatRateHigherThanOtherCat ?? [
          { highIndex: 0, lowIndex: 1 },
        ];

        return validateOneCatRateHigherThanOtherCat.flatMap((set) =>
          GV.validateOneCatRateHigherThanOtherCatPM(
            data,
            PMD.performanceMeasure,
            set?.highIndex,
            set?.lowIndex,
            set?.increment ?? undefined
          )
        );
      case "validateDualPopInformationPM":
        return GV.validateDualPopInformationPM(
          PMD.override?.validateDualPopInformationPM?.dualPopInfoArray
            ? validateDualPopInformationArray
            : performanceMeasureArray,
          OPM,
          PMD.override?.validateDualPopInformationPM?.ageIndex ?? 0,
          DefinitionOfDenominator,
          PMD.override?.validateDualPopInformationPM?.errorLabel,
          coreSetId
        );
      case "validateEqualCategoryDenominatorsPM":
        return GV.validateEqualCategoryDenominatorsPM(
          data,
          categories,
          PMD.override?.validateEqualCategoryDenominatorsPM?.qualifiers
        );
      case "ComplexValidateDualPopInformation":
        return GV.ComplexValidateDualPopInformation(
          performanceMeasureArray,
          OPM,
          DefinitionOfDenominator
        );
      case "ComplexAtLeastOneRateComplete":
        return GV.ComplexAtLeastOneRateComplete(performanceMeasureArray, OPM);
      case "ComplexNoNonZeroNumOrDenom":
        return GV.ComplexNoNonZeroNumOrDenom(
          performanceMeasureArray,
          OPM,
          PMD.performanceMeasure.ndrFormulas ?? []
        );
      case "ComplexValidateNDRTotals":
        return GV.ComplexValidateNDRTotals(
          performanceMeasureArray,
          categories,
          PMD.performanceMeasure.ndrFormulas ?? []
        );
      case "validateOneQualRateHigherThanOtherQualPM":
        return GV.validateOneQualRateHigherThanOtherQualPM(
          data,
          PMD.performanceMeasure,
          PMD.override?.validateOneQualRateHigherThanOtherQual?.higherIndex,
          PMD.override?.validateOneQualRateHigherThanOtherQual?.lowerIndex
        );
      case "validateOneQualRateLessThanOrEqualToOtherQualRatesPM":
        return GV.validateOneQualRateLessThanOrEqualToOtherQualRatesPM(
          data,
          PMD.performanceMeasure,
          PMD.override?.validateOneQualRateLessThanOrEqualToOtherQualRates
        );
      case "ComplexValueSameCrossCategory":
        return GV.ComplexValueSameCrossCategory({
          rateData: performanceMeasureArray,
          OPM,
        });
      case "PCRatLeastOneRateComplete":
        return GV.PCRatLeastOneRateComplete(
          performanceMeasureArray,
          OPM,
          qualifiers
        );
      case "PCRnoNonZeroNumOrDenom":
        return GV.PCRnoNonZeroNumOrDenom(
          performanceMeasureArray,
          OPM,
          PMD.performanceMeasure.ndrFormulas ?? []
        );
      case "validateFfsRadioButtonCompletion":
        return GV.validateFfsRadioButtonCompletion(data);
      case "validateAtLeastOneDataSourceType":
        return GV.validateAtLeastOneDataSourceType(data);
      case "validateDateRangeRadioButtonCompletion":
        return GV.validateDateRangeRadioButtonCompletion(data);
      case "validateDeviationTextFieldFilled":
        return GV.validateDeviationTextFieldFilled(
          didCalculationsDeviate,
          deviationReason
        );
      case "validateOPMRates":
        return GV.validateOPMRates(OPM);
      case "validateHedisYear":
        return GV.validateHedisYear(data);
      case "validateAtLeastOneDeliverySystem":
        return GV.validateAtLeastOneDeliverySystem(data);
      case "validateAtLeastOneDefinitionOfPopulation":
        return GV.validateAtLeastOneDefinitionOfPopulation(data);
      case "validateHybridMeasurePopulation":
        return GV.validateHybridMeasurePopulation(data);
      case "validateEqualQualifierOfCategoryDenominatorsPM":
        const sets = PMD.override?.validateEqualQualifierOfCategoryDenominators;
        return sets?.flatMap((set) =>
          GV.validateEqualQualifierOfCategoryDenominatorsPM(
            data,
            categories.filter((cat) => set.categories.includes(cat.id)),
            qualifiers.filter((age) => set.qualifiers.includes(age.id))
          )
        );
      default:
        throw new Error(
          `Validation function ${func} not recognized! See validationTemplate.tsx`
        );
    }
  };

  let errorArray: any[] = [];
  //if user selects no on "are you reporting on this measure?"
  const whyNotReporting = data[DC.WHY_ARE_YOU_NOT_REPORTING];

  if (data[DC.DID_REPORT] === DC.NO) {
    return [...GV.validateReasonForNotReporting(whyNotReporting)];
  }

  //run validation without oms validation functions as the returns are different
  for (const validation of validations!.filter(
    (validation) => !validation.includes("OMS")
  )) {
    errorArray.push(...(validationList(validation) ?? []));
  }

  // Run for all measures: if the denominator does not represent the total measure-eligible population, require follow-up details.
  errorArray.push(...GV.validateDefinitionOfDenominatorNoExplain(data));

  errorArray.push(
    ...GV.omsValidations({
      data,
      qualifiers: qualifiers,
      categories: categories,
      dataSource: PMD.override?.omsValidations?.dataSource //used in validateRateZeroOMS
        ? data[DC.DATA_SOURCE]
        : undefined,
      locationDictionary,
      validationCallbacks: sortOMSValidations(OPM, PMD)!.flat(),
    })
  );

  return errorArray;
};

export const validationFunctions = [validationTemplate];
