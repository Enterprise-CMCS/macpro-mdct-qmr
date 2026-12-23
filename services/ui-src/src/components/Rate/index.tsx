import * as CUI from "@chakra-ui/react";
import * as QMR from "components";
import { useController, useFormContext } from "react-hook-form";
import objectPath from "object-path";
import { useEffect } from "react";
import {
  getLabelText,
  allNumbers,
  eightNumbersOneDecimal,
  rateThatAllowsFourDecimals,
  rateThatAllowsOneDecimal,
  allPositiveIntegersWith8Digits,
} from "utils";
import { defaultRateCalculation } from "utils/rateFormulas";
import { featuresByYear } from "utils/featuresByYear";
export interface IRate {
  label?: string;
  id: number;
  uid?: string;
  isTotal?: boolean;
}
interface Props extends QMR.InputWrapperProps {
  rates: IRate[];
  name: string;
  readOnly?: boolean;
  allowMultiple?: boolean;
  rateMultiplicationValue?: number;
  customMask?: RegExp;
  calcTotal?: boolean;
  categoryName?: string;
  allowNumeratorGreaterThanDenominator?: boolean;
  customDenominatorLabel?: string;
  customNumeratorLabel?: string;
  customRateLabel?: string;
  rateCalc?: RateFormula;
}

export const Rate = ({
  rates,
  name,
  allowMultiple = false,
  readOnly = true,
  rateMultiplicationValue = 100,
  customMask,
  calcTotal,
  categoryName,
  allowNumeratorGreaterThanDenominator,
  customDenominatorLabel,
  customNumeratorLabel,
  customRateLabel,
  rateCalc = defaultRateCalculation,
  ...rest
}: Props) => {
  const {
    control,
    formState: { errors },
    unregister,
  } = useFormContext();
  const labelText = getLabelText();
  const { field } = useController({
    name,
    control,
    defaultValue: [],
  });

  const getTotalIndex = (items: Array<{ isTotal?: boolean }>) => {
    const totalIndex = items.findIndex((item) => item.isTotal);
    return totalIndex !== -1 ? totalIndex : items.length - 1;
  };

  if (calcTotal) {
    rates[getTotalIndex(rates)]["isTotal"] = true;
  }

  /*
  On component render, verify that all NDRs have a label, id and isTotal value.
  This is required for accurate data representation in DB and to calculateTotals().
  */
  useEffect(() => {
    const prevRate = [...field.value];
    rates.forEach((rate, index) => {
      if (prevRate[index] === undefined) {
        prevRate[index] = {};
      }
      prevRate[index]["label"] = rate.label ?? undefined;
      prevRate[index]["uid"] = rate.uid ?? undefined;
      if (featuresByYear.setCategoryForComplexRate && categoryName) {
        prevRate[index]["category"] = categoryName;
      }
    });

    if (calcTotal) {
      prevRate.forEach((rate) => (rate["isTotal"] = false));
      prevRate[getTotalIndex(rates)]["isTotal"] = true;
    }

    field.onChange([...prevRate]);
  }, []);

  const changeRate = (
    index: number,
    type: "numerator" | "denominator" | "rate",
    newValue: string,
    isTotal?: boolean
  ) => {
    const digitsAfterDecimal = 1;
    if (!allNumbers.test(newValue)) return;
    if (type === "rate" && readOnly) return;

    const prevRate = [...field.value];
    const editRate = { ...prevRate[index] };
    const validEditRate = eightNumbersOneDecimal.test(newValue);

    if (
      (type === "numerator" || type === "denominator") &&
      allPositiveIntegersWith8Digits.test(newValue)
    ) {
      editRate[type] = validEditRate ? newValue : editRate[type];
    }

    if (type === "rate" && !readOnly) {
      const regex = allowMultiple
        ? rateThatAllowsFourDecimals
        : rateThatAllowsOneDecimal;

      editRate[type] =
        regex.test(newValue) || newValue === "" || customMask?.test(newValue)
          ? newValue
          : editRate[type];

      prevRate[index] = {
        label: rates[index].label,
        ...editRate,
      };

      // Totals NDR should be independently editable
      if (calcTotal && !isTotal) {
        calculateTotals(prevRate);
      }
      field.onChange([...prevRate]);
      return;
    }

    if (
      editRate.denominator &&
      editRate.numerator &&
      (parseFloat(editRate.numerator) <= parseFloat(editRate.denominator) ||
        allowNumeratorGreaterThanDenominator)
    ) {
      editRate.rate = rateCalc(
        editRate.numerator,
        editRate.denominator,
        rateMultiplicationValue,
        digitsAfterDecimal
      );
    } else if (editRate.rate) {
      editRate.rate = "";
    }

    prevRate[index] = {
      label: rates[index].label,
      ...editRate,
    };

    // Totals NDR should be independently editable
    if (calcTotal && !isTotal) {
      calculateTotals(prevRate);
    }
    field.onChange([...prevRate]);
  };

  /*
  Iterate over all numerators and denominators of NDRs where isTotal is false.
  Sum these values and set the NDR where isTotal is true to be these sumed values.
  */
  const calculateTotals = (prevRate: any[]) => {
    let numeratorSum: any = null;
    let denominatorSum: any = null;
    let x;

    const resolvedTotalIndex = getTotalIndex(prevRate);

    // Sum all non-total Ns and Ds.
    prevRate.forEach((item) => {
      if (
        item !== undefined &&
        item !== null &&
        !item["isTotal"] &&
        item["rate"]
      ) {
        if (!isNaN((x = parseFloat(item["numerator"])))) {
          numeratorSum = numeratorSum + x; // += syntax does not work if default value is null
        }
        if (!isNaN((x = parseFloat(item["denominator"])))) {
          denominatorSum = denominatorSum + x; // += syntax does not work if default value is null
        }
      }
    });

    // Set total values and calculate total rate
    let newValue = numeratorSum !== null ? numeratorSum.toString() : "";
    prevRate[resolvedTotalIndex]["numerator"] = newValue;

    newValue = denominatorSum !== null ? denominatorSum.toString() : "";
    prevRate[resolvedTotalIndex]["denominator"] = newValue;

    if (numeratorSum !== null && denominatorSum !== null) {
      prevRate[resolvedTotalIndex]["rate"] =
        numeratorSum !== 0
          ? rateCalc(
              numeratorSum.toString(),
              denominatorSum.toString(),
              rateMultiplicationValue,
              1
            )
          : "0";
    } else {
      prevRate[resolvedTotalIndex]["rate"] = "";
    }
  };

  useEffect(
    () => () => {
      unregister(name);
    },
    [unregister, name]
  );

  return (
    <>
      {rates.map((rate, index) => {
        const isTotal = rate?.isTotal ?? undefined;
        return (
          <CUI.Stack key={rate.id} mt={4} mb={8}>
            {rate.label && (
              <CUI.FormLabel fontWeight={700} data-cy={rate.label}>
                {labelText[rate.label] ?? rate.label}
              </CUI.FormLabel>
            )}
            <CUI.Stack spacing={16} direction={{ base: "column", md: "row" }}>
              <QMR.InputWrapper
                label={customNumeratorLabel || "Numerator"}
                isInvalid={
                  !!objectPath.get(errors, `${name}.${index}.numerator`)
                    ?.message
                }
                errorMessage={
                  objectPath.get(errors, `${name}.${index}.numerator`)?.message
                }
                {...rest}
              >
                <CUI.Input
                  type="text"
                  name={`${name}.${index}.numerator`}
                  key={`${name}.${index}.numerator`}
                  aria-label={`${name}.${index}.numerator`}
                  value={field.value[index]?.numerator ?? ""}
                  data-cy={`${name}.${index}.numerator`}
                  onChange={(e) =>
                    changeRate(index, "numerator", e.target.value, isTotal)
                  }
                />
              </QMR.InputWrapper>
              <QMR.InputWrapper
                label={customDenominatorLabel || "Denominator"}
                isInvalid={
                  !!objectPath.get(errors, `${name}.${index}.denominator`)
                    ?.message
                }
                errorMessage={
                  objectPath.get(errors, `${name}.${index}.denominator`)
                    ?.message
                }
                {...rest}
              >
                <CUI.Input
                  name={`${name}.${index}.denominator`}
                  key={`${name}.${index}.denominator`}
                  aria-label={`${name}.${index}.denominator`}
                  value={field.value[index]?.denominator ?? ""}
                  type="text"
                  data-cy={`${name}.${index}.denominator`}
                  onChange={(e) =>
                    changeRate(index, "denominator", e.target.value, isTotal)
                  }
                />
              </QMR.InputWrapper>
              <QMR.InputWrapper
                label={customRateLabel || "Rate"}
                isInvalid={
                  !!objectPath.get(errors, `${name}.${index}.rate`)?.message
                }
                errorMessage={
                  objectPath.get(errors, `${name}.${index}.rate`)?.message
                }
                {...rest}
              >
                <CUI.Input
                  name={`${name}.${index}.rate`}
                  key={`${name}.${index}.rate`}
                  aria-label={`${name}.${index}.rate`}
                  value={field.value[index]?.rate ?? ""}
                  type="text"
                  data-cy={`${name}.${index}.rate`}
                  onChange={(e) =>
                    changeRate(index, "rate", e.target.value, isTotal)
                  }
                  readOnly={readOnly}
                />
              </QMR.InputWrapper>
            </CUI.Stack>
            {!allowNumeratorGreaterThanDenominator &&
              parseFloat(field.value[index]?.numerator) >
                parseFloat(field.value[index]?.denominator) && (
                <QMR.Notification
                  alertTitle="Rate Error"
                  alertDescription={`Numerator: ${field.value[index]?.numerator} cannot be greater than Denominator: ${field.value[index]?.denominator}`}
                  alertStatus="warning"
                />
              )}
          </CUI.Stack>
        );
      })}
    </>
  );
};
