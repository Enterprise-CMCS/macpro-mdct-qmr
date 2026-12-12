import handler from "../../libs/handler-lib";
import {
  getCoreSetFromTable,
  getCoreSetsFromTable,
} from "../../storage/coreSets";
import { updateCoreSetProgress } from "../../libs/updateCoreProgress";
import { createCoreSetAndMeasures } from "./create";
import {
  hasRolePermissions,
  hasStatePermissions,
} from "../../libs/authorization";
import { Errors, StatusCodes } from "../../utils/constants/constants";
import { CoreSetAbbr, CoreSetIdentifier, UserRoles } from "@qmr/shared";
import { CoreSetField, coreSets } from "../../libs/coreSetByYearPreloaded";
import {
  parseStateAndYearParameters,
  parseCoreSetParameters,
} from "../../utils/parseParameters";

export const getAllCoreSets = handler(
  parseStateAndYearParameters,
  async (request) => {
    const { state, year } = request.parameters;
    // action limited to any admin type user and state users from corresponding state
    const isStateUser = hasRolePermissions(request.user, [
      UserRoles.STATE_USER,
    ]);
    if (isStateUser) {
      const isFromCorrespondingState = hasStatePermissions(request.user, state);
      if (!isFromCorrespondingState) {
        return {
          status: StatusCodes.UNAUTHORIZED,
          body: Errors.UNAUTHORIZED,
        };
      }
    } // if not state user, can safely assume admin type user due to baseline handler protections

    // using coreSetByYear to see if it's a year that should have coresets generated from login
    const coreSetsByYear = coreSets[
      year as keyof typeof coreSets
    ] as CoreSetField[];

    let results = await getCoreSetsFromTable({ state, year });

    // Find all the coresets that exist in coreSetsByYear but do not exist in the db
    const missingCoreSets = coreSetsByYear.filter((coreSet) => {
      const matchedCoreSet = results.find((existingCoreSet) =>
        coreSet.abbr.includes(existingCoreSet.coreSet as CoreSetAbbr)
      );
      return (
        (coreSet.loaded?.length === 0 || coreSet.loaded?.includes(state)) &&
        !matchedCoreSet
      );
    });

    // If any missing coreSets are found, create said missing coresets and re-query the db
    if (missingCoreSets.length > 0) {
      for (const coreSet of missingCoreSets) {
        for (const abbr of coreSet.abbr) {
          await createCoreSetAndMeasures(
            state,
            year,
            // This cast is safe because HHCS never has a .loaded array, so is never auto-created.
            abbr as CoreSetIdentifier,
            request.user.identityId
          );
        }
      }
      results = await getCoreSetsFromTable({ state, year });
    }

    // Update the progress measure numComplete
    await updateCoreSetProgress(state, year, results);

    return {
      status: StatusCodes.SUCCESS,
      body: {
        Items: results,
      },
    };
  }
);

export const getCoreSet = handler(parseCoreSetParameters, async (request) => {
  const { year, state, coreSet } = request.parameters;

  // action limited to any admin type user and state users from corresponding state
  const isStateUser = hasRolePermissions(request.user, [UserRoles.STATE_USER]);
  if (isStateUser) {
    const isFromCorrespondingState = hasStatePermissions(request.user, state);
    if (!isFromCorrespondingState) {
      return {
        status: StatusCodes.UNAUTHORIZED,
        body: Errors.UNAUTHORIZED,
      };
    }
  } // if not state user, can safely assume admin type user due to baseline handler protections

  const queryValue = await getCoreSetFromTable({ state, year, coreSet });
  return {
    status: StatusCodes.SUCCESS,
    body: queryValue,
  };
});
