import { getCatQualLabels } from "../rateLabelText";
import {
  commonValidations,
  globalValidations,
  MeasureTemplateData,
} from "shared/types/MeasureTemplate";

export const { categories, qualifiers } = getCatQualLabels("EHBC-AD");

export const data: MeasureTemplateData = {
  // EHBC-AD Measure steward: Medicaid Outcomes Distributed Research Network’s Data Coordinating Center at the University of Pittsburgh
  type: "HEDIS",
  coreset: "adult",
  hybridMeasure: true,
  performanceMeasure: {
    questionText: [
      "Percentage of adult Medicaid and CHIP beneficiaries who were tested for hepatitis B (HBV), tested for hepatitis C (HCV), and treated for HCV. This measure is constructed for adults age 18 and older, with separate rates reported for individuals who have opioid use disorder (OUD) or who are pregnant. Nine rates are reported:",
    ],
    questionSubElement: (
      <>
        <ul style={{ listStyleType: "none" }}>
          <li>
            <strong>Total Adult Population</strong>
            <ol>
              <li value="1">
                Percentage of adults who are tested for HBV in the Intake
                Period.
              </li>
              <li value="2">
                Percentage of adults who are tested for HCV in the Intake
                Period.
              </li>
              <li value="3">
                Percentage of adults receiving direct-acting antiviral treatment
                for HCV within 6 months of being tested and diagnosed with HCV.
              </li>
            </ol>
          </li>
          <li>
            <strong>
              Beneficiaries Diagnosed with Opioid Use Disorder (OUD)
            </strong>
            <ol>
              <li value="4">
                Percentage of adults diagnosed with OUD who are tested for HBV
                in the Intake Period.
              </li>
              <li value="5">
                Percentage of adults diagnosed with OUD who are tested for HCV
                in the Intake Period.
              </li>
              <li value="6">
                Percentage of adults diagnosed with OUD receiving direct-acting
                antiviral treatment for HCV within 6 months of being tested for
                and diagnosed with HCV.
              </li>
            </ol>
          </li>
          <li>
            <strong>Pregnant Women</strong>
            <ol>
              <li value="7">
                Percentage of pregnant women who are tested for HBV during
                pregnancy.
              </li>
              <li value="8">
                Percentage of pregnant women who are tested for HCV during
                pregnancy.
              </li>
              <li value="9">
                Percentage of pregnant women receiving direct-acting antiviral
                treatment for HCV during 6-months postpartum.
              </li>
            </ol>
          </li>
        </ul>
      </>
    ),
    categories,
    qualifiers,
  },
  validations: [
    ...globalValidations,
    ...commonValidations,

    "validateOneQualDenomHigherThanOtherDenomPM",
    "validateOneQualDenomHigherThanOtherDenomOMS",
    "validateOneCategoryDenomHigherThanOtherDenomPM",
    "validateOneCategoryDenomHigherThanOtherDenomOMS",
    "validateEqualQualifierOfCategoryDenominatorsOMS",
    "validateEqualQualifierOfCategoryDenominatorsPM",
  ],
  override: {
    validateEqualQualifierOfCategoryDenominators: [
      // HBV testing and HCV testing denominators should match within each population group
      { categories: ["FZX9ST", "7ObTUw"], qualifiers: ["dybGRU"] }, // Total Adult Population
      { categories: ["FZX9ST", "7ObTUw"], qualifiers: ["diJJet"] }, // OUD Diagnosis
      { categories: ["FZX9ST", "7ObTUw"], qualifiers: ["cNFDIS"] }, // Pregnant Women
    ],
    validateOneQualDenomHigherThanOtherDenom: [
      // Total denominator should be higher than other denominators within each category
      { higherIndex: 0, lowerIndex: 1 }, // Total Adult Population > OUD Diagnosis
      { higherIndex: 0, lowerIndex: 2 }, // Total Adult Population > Pregnant Women
    ],
    validateOneCategoryDenomHigherThanOtherDenom: [
      // HCV Testing denominator should be higher than HCV treatment denominator within each population group
      { higherCategory: "7ObTUw", lowerCategory: "P7MS1O" },
    ],
  },
};
