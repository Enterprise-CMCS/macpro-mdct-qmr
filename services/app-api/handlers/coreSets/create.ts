import handler from "../../libs/handler-lib";
import { getCoreSetFromTable, putCoreSetToTable } from "../../storage/coreSets";
import { putMeasureToTable } from "../../storage/measures";
import { measures } from "../dynamoUtils/measureList";
import type { MeasureMetaData } from "../../types";
import { CoreSetIdentifier, MeasureStatuses, UserRoles } from "@qmr/shared";
import {
  hasRolePermissions,
  hasStatePermissions,
} from "../../libs/authorization";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { parseCoreSetParameters } from "../../utils/parseParameters";

export const createCoreSet = handler(async (event, _context) => {
  const { allParamsValid, state, year, coreSet } =
    parseCoreSetParameters(event);
  if (!allParamsValid) {
    return {
      status: StatusCodes.BAD_REQUEST,
      body: Errors.NO_KEY,
    };
  }
  // action limited to any admin type user and state users from corresponding state
  const isStateUser = hasRolePermissions(event, [UserRoles.STATE_USER]);
  if (isStateUser) {
    const isFromCorrespondingState = hasStatePermissions(event);
    if (!isFromCorrespondingState) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }
  } // if not state user, can safely assume admin type user due to baseline handler protections

  const existingCoreSet = await getCoreSetFromTable({ state, year, coreSet });

  if (existingCoreSet) {
    return {
      status: StatusCodes.CONFLICT,
      body: Errors.CORESET_ALREADY_EXISTS,
    };
  }

  await createCoreSetAndMeasures(
    state,
    year,
    coreSet,
    event.headers["cognito-identity-id"]
  );

  return { status: StatusCodes.SUCCESS };
});

/**
 * Helper method. Create the core set, and all its measures.
 *
 * DO NOT call this unless you have already performed:
 * 1. Parameter validation.
 * 2. Permissions validation.
 * 3. A check to ensure the core set doesn't already exist.
 */
export const createCoreSetAndMeasures = async (
  state: string,
  year: number,
  coreSet: CoreSetIdentifier,
  userIdentityId: string | undefined
) => {
  const type = coreSet!.substring(0, 1);
  await createDependentMeasures(state, year, coreSet, type);

  // filter out qualifier and account for autocomplete measures on creation
  let autoCompletedMeasures = 0;
  const measuresLengthWithoutQualifiers = measures[year].filter(
    (measure: MeasureMetaData) => {
      if (measure.autocompleteOnCreation && measure.type === type) {
        autoCompletedMeasures++;
      }
      return (
        measure.type === type &&
        measure.measure !== "CSQ" &&
        // Filter out placeholder state specific measures
        !measure.placeholder
      );
    }
  ).length;

  await putCoreSetToTable({
    compoundKey: `${state}${year}`,
    state,
    year,
    coreSet,
    createdAt: Date.now(),
    lastAltered: Date.now(),
    lastAlteredBy: userIdentityId,
    progress: {
      numAvailable: measuresLengthWithoutQualifiers,
      numComplete: autoCompletedMeasures,
    },
    submitted: false,
  });
};

const createDependentMeasures = async (
  state: string,
  year: number,
  coreSet: CoreSetIdentifier,
  type: string
) => {
  const filteredMeasures = measures[year].filter(
    (measure: MeasureMetaData) => measure.type === type
  );

  for await (const measure of filteredMeasures) {
    // The State Year and ID are all part of the path
    const measureId = measure["measure"];
    await putMeasureToTable({
      compoundKey: `${state}${year}${coreSet}`,
      state,
      year,
      coreSet,
      measure: measureId,
      createdAt: Date.now(),
      lastAltered: Date.now(),
      status: measure.autocompleteOnCreation
        ? MeasureStatuses.Complete
        : MeasureStatuses.Incomplete,
      placeholder: measure.placeholder,
    });
  }
};
