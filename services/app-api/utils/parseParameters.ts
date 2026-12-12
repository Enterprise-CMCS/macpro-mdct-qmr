import { logger } from "../libs/debug-lib";
import {
  CoreSetIdentifier,
  isCoreSetIdentifier,
  MeasureIdentifier,
} from "@qmr/shared";
import { APIGatewayProxyEvent, ParameterParser } from "../types";
import { isBannerId, isState, isValidYear, isMeasure } from "./filters";
import { states } from "./constants/constants";

export const emptyParser: ParameterParser<{}> = (_) => ({
  allParamsValid: true,
});

export const parseBannerParameters: ParameterParser<{
  bannerId: string;
}> = (event) => {
  const { bannerId } = event.pathParameters ?? {};

  if (!bannerId || !isBannerId(bannerId)) {
    logger.warn("Invalid or missing banner id in path");
    return { allParamsValid: false as const };
  }

  return { allParamsValid: true as const, bannerId };
};

export const parseStateAndYearParameters: ParameterParser<{
  state: (typeof states)[number];
  year: number;
}> = (event) => {
  const { state, year } = event.pathParameters ?? {};

  if (!state || !isState(state)) {
    logger.warn("Invalid or missing state in path");
    return { allParamsValid: false as const };
  }
  if (!year || !isValidYear(year)) {
    logger.warn("Invalid or missing year in path");
    return { allParamsValid: false as const };
  }
  return { allParamsValid: true as const, state, year: parseInt(year) };
};

export const parseCoreSetParameters: ParameterParser<{
  state: (typeof states)[number];
  year: number;
  coreSet: CoreSetIdentifier;
}> = (event) => {
  const { state, year, coreSet } = event.pathParameters ?? {};

  if (!state || !isState(state)) {
    logger.warn("Invalid or missing state in path");
    return { allParamsValid: false as const };
  }
  if (!year || !isValidYear(year)) {
    logger.warn("Invalid or missing year in path");
    return { allParamsValid: false as const };
  }
  if (!coreSet || !isCoreSetIdentifier(coreSet)) {
    logger.warn("Invalid or missing coreset in path");
    return { allParamsValid: false as const };
  }
  return {
    allParamsValid: true as const,
    state,
    year: parseInt(year),
    coreSet,
  };
};

export const parseMeasureParameters: ParameterParser<{
  state: (typeof states)[number];
  year: number;
  coreSet: CoreSetIdentifier;
  measure: MeasureIdentifier;
}> = (event: APIGatewayProxyEvent) => {
  const { state, year, coreSet, measure } = event.pathParameters ?? {};

  if (!state || !isState(state)) {
    logger.warn("Invalid or missing state in path");
    return { allParamsValid: false as const };
  }
  if (!year || !isValidYear(year)) {
    logger.warn("Invalid or missing year in path");
    return { allParamsValid: false as const };
  }
  if (!coreSet || !isCoreSetIdentifier(coreSet)) {
    logger.warn("Invalid or missing coreset in path");
    return { allParamsValid: false as const };
  }
  if (!measure || !isMeasure(year, measure)) {
    logger.warn("Invalid or missing measure in path");
    return { allParamsValid: false as const };
  }
  return {
    allParamsValid: true as const,
    state,
    year: parseInt(year),
    coreSet,
    measure,
  };
};
