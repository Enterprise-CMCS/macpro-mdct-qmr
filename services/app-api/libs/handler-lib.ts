import * as logger from "./debug-lib";
import { APIGatewayProxyEvent, HandlerLambda, ParameterParser } from "../types";
import {
  unauthenticated,
  badRequest,
  internalServerError,
} from "./response-lib";
import { Errors } from "../utils/constants/constants";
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
        return unauthenticated();
      }

      const parameters = parser(event);
      if (!parameters.allParamsValid) {
        return badRequest(Errors.MISSING_DATA);
      }

      let body: object | undefined = undefined;
      if (event.body) {
        body = useRawBody ? event.body : sanitizeObject(JSON.parse(event.body));
      }
      const request = { body, user, parameters };

      return await lambda(request);
    } catch (error: any) {
      // Print debug messages
      logger.error("Error: %O", error);
      return internalServerError(error.message);
    } finally {
      logger.flush();
    }
  };
}
