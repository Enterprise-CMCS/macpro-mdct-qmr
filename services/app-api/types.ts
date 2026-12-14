import {
  CoreSetAbbr,
  CoreSetIdentifier,
  MandatoryTag,
  MeasureIdentifier,
  UserRoles,
} from "@qmr/shared";
import { states } from "./utils/constants/constants";
import { HttpResponse } from "./libs/response-lib";

export interface MeasureMetaData {
  type: "A" | "C" | "H";
  measure: MeasureIdentifier;
  autocompleteOnCreation?: boolean;
  placeholder?: boolean;
  measureType?: MandatoryTag;
  /** For which core sets will the measureType be displayed? */
  typeTagForCoreSets?: CoreSetAbbr[];
  stratificationRequired?: CoreSetAbbr[];
}

export interface RateParameters {
  state: string;
  year: number;
  coreSet: CoreSetIdentifier;
  measure: MeasureIdentifier;
}

export interface User {
  role: UserRoles;
  fullName: string;
  state: (typeof states)[number] | undefined;
  /** Extracted from event header "cognito-identity-id" */
  identityId: string | undefined;
}

/**
 * Abridged definition of the type receieved by our lambdas in AWS.
 * We use only a handful of these properties.
 *
 * For official documentation, see https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway.html#apigateway-example-event
 *
 * For more details, see https://github.com/DefinitelyTyped/DefinitelyTyped/blob/97a6cb3f8272fe9915c2152c964e607557906f30/types/aws-lambda/trigger/api-gateway-proxy.d.ts#L135-L148
 */
export interface APIGatewayProxyEvent {
  body: string | null;
  headers: Record<string, string | undefined>;
  pathParameters: Record<string, string | undefined> | null;
  queryStringParameters: Record<string, string | undefined> | null;
  /* This context is very complex; we won't reproduce the full type here. */
  requestContext?: any;
}

/**
 * Given an event, pull out all necessary parameters.
 *
 * Usually, these extract state and year from the event's pathParameters,
 * but exact needs will vary from endpoint to endpoint.
 *
 * If parsing fails, parsers should log which parameter was missing or invalid.
 *
 * At this time none of our endpoints use queryParameters,
 * but in theory those should be extracted & validated here as well.
 */
export type ParameterParser<TParams> = (
  event: APIGatewayProxyEvent
) => { allParamsValid: false } | ({ allParamsValid: true } & TParams);

/**
 * Represents a request that:
 *   1. Was made by an authenticated user
 *   2. Has valid values for all necessary parameters
 *   3. Has a sanitized body (or none at all)
 *
 * This is a more refined object than `APIGatewayProxyEvent`,
 * which makes no such guarantees.
 */
export interface AuthenticatedRequest<TParams> {
  body: object | undefined;
  user: User;
  parameters: TParams;
}

/**
 * Performs all the necessary operations for an API endpoint. This includes:
 *   1. Checking user permissions
 *   2. Validating the request body (if applicable)
 *   3. Creating, reading, updating, and/or deleting appropriate resources
 *   4. Returning an HTTP Response (complete with status and headers)
 */
export type HandlerLambda<TParams> = (
  request: AuthenticatedRequest<TParams>
) => Promise<HttpResponse>;

export type State = (typeof states)[number];
