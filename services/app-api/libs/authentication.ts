import { UserRoles } from "@qmr/shared";
import { APIGatewayProxyEvent, User } from "../types";
import { logger } from "./debug-lib";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { CognitoIdTokenPayload } from "aws-jwt-verify/jwt-model";
import { SimpleJwksCache } from "aws-jwt-verify/jwk";
import { SimpleFetcher } from "aws-jwt-verify/https";

/**
 * Extract user information from the event's auth headers.
 *
 * Returns `undefined` if the headers are invalid.
 */
export const getUserFromEvent = async (event: APIGatewayProxyEvent) => {
  const token = await verifyAndParseToken(event);
  if (!token) {
    return undefined;
  }

  return {
    role: getRoleFromJwt(token),
    fullName: getUserNameFromJwt(token),
    state: token["custom:cms_state"] as string | undefined,
    identityId: event.headers["cognito-identity-id"],
  } satisfies User;
};

const verifyAndParseToken = async (event: APIGatewayProxyEvent) => {
  const isLocalStack = event.requestContext?.accountId === "000000000000";
  const callerSub =
    event.requestContext?.identity?.cognitoAuthenticationProvider?.split(
      ":CognitoSignIn:"
    )[1] as string | undefined;
  if (!isLocalStack && !callerSub) {
    // We skip the sub check in localstack mode, but must run it in production.
    logger.error("Missing required request context!");
    return undefined;
  }

  const userPoolId = process.env.COGNITO_USER_POOL_ID!;
  const clientId = process.env.COGNITO_USER_POOL_CLIENT_ID!;
  if (!userPoolId || !clientId) {
    logger.error("Missing required Cognito environment variables!");
    return undefined;
  }
  const verifier = CognitoJwtVerifier.create(
    { userPoolId, tokenUse: "id", clientId },
    {
      jwksCache: new SimpleJwksCache({
        fetcher: new SimpleFetcher({
          defaultRequestOptions: { responseTimeout: 1500 },
        }),
      }),
    }
  );

  try {
    const payload = await verifier.verify(event.headers?.["x-api-key"]!);

    // TODO, is this check necessary? What kind of attack does it mitigate?
    const expectedIssuer = `https://cognito-idp.us-east-1.amazonaws.com/${userPoolId}`;
    if (payload.iss !== expectedIssuer) {
      throw new Error("Unexpected issuer in auth token!");
    }

    // TODO, is this check necessary? What kind of attack does it mitigate?
    if (callerSub && payload.sub !== callerSub) {
      throw new Error("Unexpected sub in auth token!");
    }

    return payload;
  } catch (error: any) {
    logger.error(error.message);
    return undefined;
  }
};

const getRoleFromJwt = (decoded: CognitoIdTokenPayload) => {
  return (decoded["custom:cms_roles"] as string | undefined)
    ?.split(",")
    .find((role) => role.includes("mdctqmr")) as UserRoles;
};

export const getUserNameFromJwt = (decoded: CognitoIdTokenPayload) => {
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
