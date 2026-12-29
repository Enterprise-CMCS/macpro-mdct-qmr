import { getCatQualLabels } from "../rateLabelText";
import { MeasureTemplateData } from "shared/types/MeasureTemplate";
import * as DC from "dataConstants";

export const { categories, qualifiers } = getCatQualLabels("AIS-AD");

export const data: MeasureTemplateData = {
  type: "HEDIS",
  coreset: "adult",
  hybridMeasure: true,
  performanceMeasure: {
    questionText: [
      "The percentage of beneficiaries age 19 and older who are up to date on recommended routine vaccines for influenza, tetanus and diphtheria (Td) or tetanus, diphtheria and acellular pertussis (Tdap), zoster,  pneumococcal, and hepatitis B.",
    ],
    questionListItems: [],
    categories,
    qualifiers,
  },
  dataSource: {
    optionsLabel:
      "If reporting entities (e.g., health plans) used different data collection methods or sources, please select all that are applicable below. If your state followed the 2027 Core Set technical specifications and used administrative data only, select ECDS > Administrative.",
    options: [
      {
        value: DC.ELECTRONIC_CLINIC_DATA_SYSTEMS,
        description: true,
        subOptions: [
          {
            options: [
              { value: DC.ADMINISTRATIVE },
              { value: DC.ELECTRONIC_HEALTH_RECORDS_PERSONAL_HEALTH_REGISTRY },
              { value: DC.HEALTH_INFORMATION_EXCHANGE },
              { value: DC.IMMUNIZATION_REGISTRY_INFORMATION_SYSTEM },
              { value: DC.CLINICAL_REGISTRY_OTHER },
              { value: DC.CASE_MANAGEMENT_SYSTEM },
            ],
          },
        ],
      },
      { value: DC.OTHER_DATA_SOURCE, description: true },
    ],
  },
  validations: [
    "validateFfsRadioButtonCompletion",
    "validateAtLeastOneDataSourceType",
    "validateReasonForNotReporting",
    "validateDateRangeRadioButtonCompletion",
    "validateAtLeastOneDataSource",
    "validateEqualQualifierOfCategoryDenominatorsOMS",
    "validateEqualQualifierOfCategoryDenominatorsPM",
    "validateDeviationTextFieldFilled",
    "validateAtLeastOneRateComplete",
    "validateOPMRates",
    "validateRateZeroOMS",
    "validateRateZeroPM",
    "validateRateNotZeroOMS",
    "validateRateNotZeroPM",
    "validateNumeratorLessThanDenominatorOMS",
    "validateNumeratorsLessThanDenominatorsPM",
    "validateAtLeastOneDeliverySystem",
    "validateHybridMeasurePopulation",
    "validateBothDatesCompleted",
    "validateAtLeastOneDefinitionOfPopulation",
    "validateYearFormat",
  ],
  override: {
    validateEqualQualifierOfCategoryDenominators: [
      // Categories Influenza, Tdap; Qualifiers 19-64, 65+
      { categories: ["VZ0nYO", "2Bh7J8"], qualifiers: ["xz7TUf", "VooeEU"] },
      // Categories Zoster, Pneumococcal; Qualifier 65+
      { categories: ["HCnSrs", "B4SxBy"], qualifiers: ["VooeEU"] },
    ],
  },
};
