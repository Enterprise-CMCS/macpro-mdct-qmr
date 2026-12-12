import * as logger from "./debug-lib";
import { APIGatewayProxyEvent, HandlerLambda, ParameterParser } from "../types";
import { failure, buildResponse } from "./response-lib";
import { Errors, StatusCodes } from "../utils/constants/constants";
import { sanitizeObject } from "../utils/sanitize/sanitize";
import { getUserFromEvent } from "./authentication";

export default function handler<TParams>(
  parser: ParameterParser<TParams>,
  lambda: HandlerLambda<TParams>,
  useRawBody: boolean = false
) {
  return async function (event: APIGatewayProxyEvent) {
    try {
      logger.init();
      logger.debug("API event: %O", {
        body: event.body,
        pathParameters: event.pathParameters,
        queryStringParameters: event.queryStringParameters,
      });

      const user = await getUserFromEvent(event);
      if (!user) {
        return buildResponse(StatusCodes.UNAUTHENTICATED, undefined);
      }

      const parameters = parser(event);
      if (!parameters.allParamsValid) {
        return buildResponse(StatusCodes.BAD_REQUEST, Errors.MISSING_DATA);
      }

      let body: object | undefined = undefined;
      if (event.body) {
        body = useRawBody ? event.body : sanitizeObject(JSON.parse(event.body));
      }
      const request = { body, user, parameters };

      // Run the Lambda
      const { status, body: responseBody } = await lambda(request);
      return buildResponse(status, responseBody);
    } catch (error: any) {
      // Print debug messages
      logger.error("Error: %O", error);

      const body = { error: error.message };
      return failure(body);
    } finally {
      logger.flush();
    }
  };
}
