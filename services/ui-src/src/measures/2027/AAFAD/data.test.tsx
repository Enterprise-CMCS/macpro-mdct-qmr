import { fireEvent, screen } from "@testing-library/react";
import { PerformanceMeasure } from "shared/commonQuestions/PerformanceMeasure";
import { NDRSetsAccordion } from "shared/commonQuestions/MeasureStratification/NDR/ndrSets";
import { usePerformanceMeasureContext } from "shared/commonQuestions/OptionalMeasureStrat/context";
import { renderWithHookForm } from "utils/testUtils/reactHookFormRenderer";
import { getMeasureYear } from "utils/getMeasureYear";
import { data, categories, qualifiers } from "./data";
import { validateAAFTotals } from "./validation";
import { validationTemplate } from "../validationTemplate";
import { testFormData } from "shared/globalValidations/testHelpers/_testFormData";
import { DefaultFormData } from "shared/types/FormData";
import { CategoryLabelData, QualifierLabelData } from "shared/types";
import * as DC from "dataConstants";

jest.mock("utils/getMeasureYear");
jest.mock("shared/commonQuestions/OptionalMeasureStrat/context", () => ({
  ...jest.requireActual("shared/commonQuestions/OptionalMeasureStrat/context"),
  usePerformanceMeasureContext: jest.fn(),
}));

const row = (numerator: string, denominator: string) => ({
  numerator,
  denominator,
  rate: "50.0",
});

const validRates = () => [
  [row("10", "20"), row("5", "10"), row("5", "10")],
  [row("10", "20"), row("5", "10"), row("5", "10")],
  [row("20", "40"), row("10", "20"), row("10", "20")],
];

beforeEach(() => {
  (getMeasureYear as jest.Mock).mockReturnValue(2027);
});

describe("AAF-AD", () => {
  it("renders nine independent NDR sets and calculates the rate", () => {
    renderWithHookForm(<PerformanceMeasure data={data.performanceMeasure} />);
    expect(screen.getAllByLabelText("Numerator")).toHaveLength(9);
    expect(screen.getAllByLabelText("Denominator")).toHaveLength(9);
    expect(screen.getAllByLabelText("Rate")).toHaveLength(9);
    ["Ages 18 to 50", "Ages 51 to 64", "Total (Ages 18 to 64)"].forEach(
      (label) => expect(screen.getByText(label)).toBeVisible()
    );
    [
      "Total (With and without COPD Diagnosis)",
      "With COPD Diagnosis",
      "Without COPD Diagnosis",
    ].forEach((label) => expect(screen.getAllByText(label)).toHaveLength(3));
    fireEvent.change(screen.getAllByLabelText("Numerator")[0], {
      target: { value: "5" },
    });
    fireEvent.change(screen.getAllByLabelText("Denominator")[0], {
      target: { value: "10" },
    });
    expect(screen.getAllByLabelText("Rate")[0]).toHaveDisplayValue("50.0");
    expect(screen.getAllByLabelText("Numerator")[2]).toHaveDisplayValue("");
  });

  it("offers only the completed combined adult cohort in stratification", () => {
    const performanceMeasureArray = validRates().map((rates, categoryIndex) =>
      rates.map((rate, qualifierIndex) => ({
        ...rate,
        label: qualifiers[qualifierIndex].label,
        uid: `${categories[categoryIndex].id}.${qualifiers[qualifierIndex].id}`,
      }))
    );
    (usePerformanceMeasureContext as jest.Mock).mockReturnValue({
      componentFlag: "DEFAULT",
      categories: (categories as CategoryLabelData[]).filter(
        (category) => !category.excludeFromOMS
      ),
      qualifiers: (qualifiers as QualifierLabelData[]).filter(
        (qualifier) => !qualifier.excludeFromOMS
      ),
      performanceMeasureArray,
    });
    renderWithHookForm(<NDRSetsAccordion name="strat" />);
    expect(screen.getAllByLabelText("Numerator")).toHaveLength(1);
    expect(screen.getByText("Total (Ages 18 to 64)")).toBeVisible();
    expect(
      screen.getByText("Total (With and without COPD Diagnosis)")
    ).toBeVisible();
  });

  it("accepts correct counts even when component rates do not add to the total rate", () => {
    expect(validateAAFTotals(validRates())).toEqual([]);
  });

  it.each(["numerator", "denominator"] as const)(
    "validates age totals for every diagnosis cohort: %s",
    (field) => {
      for (let index = 0; index < qualifiers.length; index++) {
        const rates = validRates();
        rates[2][index][field] = "99";
        const errors = validateAAFTotals(rates);
        expect(
          errors.some(({ errorMessage }) =>
            errorMessage.includes(
              `total (Ages 18 to 64) ${qualifiers[index].label} ${field}`
            )
          )
        ).toBe(true);
      }
    }
  );

  it.each(["numerator", "denominator"] as const)(
    "validates diagnosis totals for every age group: %s",
    (field) => {
      for (let index = 0; index < categories.length; index++) {
        const rates = validRates();
        rates[index][0][field] = "99";
        const errors = validateAAFTotals(rates);
        expect(
          errors.some(({ errorMessage }) =>
            errorMessage.includes(
              `${categories[index].label} combined COPD diagnosis ${field}`
            )
          )
        ).toBe(true);
      }
    }
  );

  it("requires a total when contributing values are zero", () => {
    const rates = validRates();
    rates[0][1] = row("0", "0");
    rates[1][1] = row("0", "0");
    rates[2][1] = row("", "");
    expect(
      validateAAFTotals(rates).some(({ errorMessage }) =>
        errorMessage.includes(
          "total (Ages 18 to 64) With COPD Diagnosis numerator"
        )
      )
    ).toBe(true);
  });

  it("runs the age and diagnosis checks through the validation template", () => {
    const rates = validRates();
    rates[2][1].numerator = "99";
    const formData = {
      ...(testFormData as DefaultFormData),
      [DC.PERFORMANCE_MEASURE]: {
        [DC.RATES]: Object.fromEntries(
          categories.map((category, index) => [category.id, rates[index]])
        ),
      },
      [DC.OMS]: { [DC.OPTIONS]: [], [DC.SELECTIONS]: {} },
    };
    const errors = validationTemplate(formData, {
      ...data,
      validations: ["validateAAFTotals"],
    });
    expect(
      errors.some(({ errorMessage }) =>
        errorMessage.includes(
          "total (Ages 18 to 64) With COPD Diagnosis numerator"
        )
      )
    ).toBe(true);
  });
});
