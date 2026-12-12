import jwt_decode from "jwt-decode";
import { UserRoles } from "@qmr/shared";
import { APIGatewayProxyEvent, User } from "../types";
import { logger } from "./debug-lib";

export interface DecodedToken {
  "custom:cms_roles": string;
  "custom:cms_state"?: string;
  given_name?: string;
  family_name?: string;
  identities?: [{ userId?: string }];
  sub?: string;
}

export const getUserFromEvent = async (event: APIGatewayProxyEvent) => {
  const token = await parseToken(event);
  if (!token) {
    return undefined;
  }

  return {
    role: getRoleFromJwt(token),
    fullName: getUserNameFromJwt(token),
    state: token["custom:cms_state"],
    identityId: event.headers["cognito-identity-id"],
  } satisfies User;
};

const parseToken = async (event: APIGatewayProxyEvent) => {
  const jwt = event.headers["x-api-key"];
  if (!jwt) {
    logger.error("Event has no x-api-key header.");
    return undefined;
  }

  try {
    const payload = jwt_decode(jwt) as DecodedToken;
    return payload;
  } catch (error: any) {
    logger.error(error.message);
    return undefined;
  }
};

const getRoleFromJwt = (decoded: DecodedToken) => {
  return decoded["custom:cms_roles"]
    ?.split(",")
    .find((role) => role.includes("mdctqmr")) as UserRoles;
};

export const getUserNameFromJwt = (decoded: DecodedToken) => {
  let userName = "branchUser";

  if (decoded["given_name"] && decoded["family_name"]) {
    userName = `${decoded["given_name"]} ${decoded["family_name"]}`;
    return userName;
  }

  if (decoded.identities && decoded.identities[0]?.userId) {
    userName = decoded.identities[0].userId;
    return userName;
  }

  return userName;
};
