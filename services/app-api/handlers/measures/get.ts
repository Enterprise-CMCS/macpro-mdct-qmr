import handler from "../../libs/handler-lib";
import {
  getMeasureFromTable,
  getMeasuresFromTable,
} from "../../storage/measures";
import { measures } from "../dynamoUtils/measureList";
import { canReadStateData } from "../../libs/authorization";
import { Measure } from "@qmr/shared";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import {
  emptyParser,
  parseCoreSetParameters,
  parseMeasureParameters,
} from "../../utils/parseParameters";

export const listMeasures = handler(parseCoreSetParameters, async (request) => {
  const { state, year, coreSet } = request.parameters;

  if (!canReadStateData(request.user, state)) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  const queriedMeasures = await getMeasuresFromTable({ state, year, coreSet });
  for (let v of queriedMeasures) {
    const measure = measures[year as number]?.find(
      (m) => m.measure === (v as Measure)?.measure
    );

    v.autoCompleted = !!measure?.autocompleteOnCreation;
    v.measureType = measure?.measureType;
    v.typeTagForCoreSets = measure?.typeTagForCoreSets;
    v.stratificationRequired = measure?.stratificationRequired;
  }

  return {
    status: StatusCodes.SUCCESS,
    body: {
      Items: queriedMeasures,
    },
  };
});

export const getMeasure = handler(parseMeasureParameters, async (request) => {
  const { state, year, coreSet, measure } = request.parameters;

  if (!canReadStateData(request.user, state)) {
    return {
      status: StatusCodes.UNAUTHORIZED,
      body: Errors.UNAUTHORIZED,
    };
  }

  const queryValue = await getMeasureFromTable({
    state,
    year,
    coreSet,
    measure,
  });

  // Add metadata from measureList
  if (queryValue) {
    const measureMetadata = measures[year as number]?.find(
      (m) => m.measure === queryValue.measure
    );

    if (measureMetadata) {
      queryValue.autoCompleted = !!measureMetadata.autocompleteOnCreation;
      queryValue.measureType = measureMetadata.measureType;
      queryValue.typeTagForCoreSets = measureMetadata.typeTagForCoreSets;
      queryValue.stratificationRequired =
        measureMetadata.stratificationRequired;
    }
  }

  return {
    status: StatusCodes.SUCCESS,
    body: queryValue,
  };
});

export const getReportingYears = handler(emptyParser, async () => {
  const reportingYears = Object.keys(measures);
  return {
    status: StatusCodes.SUCCESS,
    body: reportingYears,
  };
});

export const getMeasureListInfo = handler(emptyParser, async () => {
  return {
    status: StatusCodes.SUCCESS,
    body: measures,
  };
});
