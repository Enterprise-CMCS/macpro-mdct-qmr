import { request } from "@playwright/test";
import { SignatureV4 } from "@smithy/signature-v4";
import { HttpRequest } from "@smithy/protocol-http";
import { Sha256 } from "@aws-crypto/sha256-js";
import { URL } from "node:url";
import { readFileSync } from "node:fs";
import { text } from "node:stream/consumers";

export type Context = {
  baseUrl: string;
  authFilePath: string;
  jwt: string;
  environment: {
    API_URL: string;
    COGNITO_IDENTITY_POOL_ID: string;
    COGNITO_USER_POOL_ID: string;
  };
  credentials: {
    SecretKey: string;
    SessionToken: string;
    AccessKeyId: string;
    Expiration: number;
  };
};

/** Copy the given request, adding valid signature headers */
export async function createSignedRequest(context: Context, request: Request) {
  const signer = new SignatureV4({
    region: "us-east-1",
    credentials: {
      accessKeyId: context.credentials.AccessKeyId,
      secretAccessKey: context.credentials.SecretKey,
      sessionToken: context.credentials.SessionToken,
    },
    service: "execute-api", // ApiGateway
    sha256: Sha256,
  });
  const url = URL.parse(request.url)!;
  const signedHttpRequest = await signer.sign(
    // Translate the node Request into an AWS HttpRequest
    new HttpRequest({
      method: request.method,
      headers: {
        host: url.host,
        ...Object.fromEntries(request.headers.entries()),
      },
      port: url.port ? Number(url.port) : undefined,
      path: url.pathname + url.search,
      body: request.body || "",
    })
  );
  return new Request(request, { headers: signedHttpRequest.headers });
}

/**
 * Build up the necessary context to run these tests.
 * - The JWT comes from a local file, created by auth.setup.ts
 * - The env config comes from Cloudfront, as created by deployFrontend.ts
 * - The credentials come from Cognito, as queried using our JWT
 */
export async function buildContext(
  baseUrl: string | undefined,
  authFilePath: string
) {
  baseUrl = removeTrailingSlash(baseUrl);
  const cacheKey = `${baseUrl}|${authFilePath}`;
  const cachedContext = cachedContexts[cacheKey];
  if (isCurrent(cachedContext)) {
    return cachedContext;
  }

  const jwt = getIdTokenFromFile(authFilePath);
  const environment = await fetchEnvConfig(baseUrl);
  const credentials = await fetchCredentials({ jwt, environment });
  const context = { baseUrl, authFilePath, jwt, environment, credentials };
  cachedContexts[cacheKey] = context;
  return context;
}
/** Holds the latest context for each combination of baseUrl + authFilePath */
let cachedContexts: Record<string, Context> = {};

/** Ensure the context exists, and none of it has expired */
function isCurrent(context: Context | undefined) {
  if (!context) {
    return false;
  }
  const now = Date.now() / 1000; // convert milliseconds to seconds
  const jwtExpiration = JSON.parse(atob(context.jwt.split(".")[1])).exp;
  if (jwtExpiration < now) {
    // We can't refresh the JWT without re-running test setup
    throw new Error(`The JWT in ${context.authFilePath} has expired!`);
  }
  const credentialExpiration = context.credentials.Expiration;
  if (credentialExpiration < now) {
    // We can refresh the credentials from Cognito
    return false;
  }
  return true;
}

/** Read JWT from the session storage file created during the setup tests */
function getIdTokenFromFile(path: string) {
  type Storage = {
    origins: [{ localStorage: { name: string; value: string }[] }];
  };
  const json = readFileSync(path, { encoding: "utf8" });
  const storage = JSON.parse(json) as Storage;
  const items = storage.origins[0].localStorage;
  const item = items.find((item: any) => item.name.endsWith(".idToken"))!;
  return item.value;
}

/** Read the env-config.js file from the current hosted environment */
async function fetchEnvConfig(baseUrl: string) {
  // TODO this feels a bit strange and indirect.
  // We generated and deployed a file to Cloudfront with the values we need,
  // so now we fetch it and parse it from there.
  // Can we feed this data to playwright from the deployment code, somehow?
  // See also deployment/stacks/deployFrontend.ts@deployTimeConfig
  const url = `${baseUrl}/env-config.js`;
  const response = await makeRequestThroughPlaywright(new Request(url));
  if (response.status !== 200) {
    throw new Error(`Failed to fetch env config at ${url}`);
  }
  const keyValuePairs = response
    .text!.split("\n")
    .map((line) => /^\s*(\S+): "(.*)",$/.exec(line))
    .filter((match) => !!match)
    .map((match) => match.slice(1));
  return Object.fromEntries(keyValuePairs);
}

/**
 * Request credentials from Cognito.
 *
 * This uses our JWT, COGNITO_IDENTITY_POOL_ID, and COGNITO_USER_POOL_ID
 * to get the AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN
 */
async function fetchCredentials(context: Pick<Context, "jwt" | "environment">) {
  const IdentityPoolId = context.environment.COGNITO_IDENTITY_POOL_ID;
  const userPoolId = context.environment.COGNITO_USER_POOL_ID;
  const jwt = context.jwt;

  async function queryCognito(target: string, identityFields: object) {
    const response = await makeRequestThroughPlaywright(
      new Request("https://cognito-identity.us-east-1.amazonaws.com/", {
        method: "POST",
        headers: {
          ["content-type"]: "application/x-amz-json-1.1",
          ["x-amz-target"]: target,
        },
        body: JSON.stringify({
          Logins: {
            [`cognito-idp.us-east-1.amazonaws.com/${userPoolId}`]: jwt,
          },
          ...identityFields,
        }),
      })
    );
    if (response.status !== 200) {
      console.error(`${target} request rejected!`);
      throw new Error(response.text);
    }
    return response.json;
  }

  const identityResponse = await queryCognito(
    "AWSCognitoIdentityService.GetId",
    { IdentityPoolId }
  );
  const credentialsResponse = await queryCognito(
    "AWSCognitoIdentityService.GetCredentialsForIdentity",
    { IdentityId: identityResponse.IdentityId }
  );
  return credentialsResponse.Credentials;
}

function removeTrailingSlash(baseUrl: string | undefined) {
  if (!baseUrl) {
    throw new Error("Missing base URL!");
  }
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
}

/**
 * Send the given network request through Playwright.
 *
 * This makes Playwright aware that the request is happening.
 * If we were to do a simple `fetch()`,
 * Playwright could not give us any diagnostic info in the test runner UI.
 */
export async function makeRequestThroughPlaywright(testRequest: Request) {
  const playwrightContext = await request.newContext();
  const method = testRequest.method;
  const url = testRequest.url;
  const headers = Object.fromEntries(testRequest.headers.entries());
  const data = testRequest.body ? await text(testRequest.body) : undefined;

  try {
    const response = await playwrightContext.fetch(url, {
      method,
      headers,
      data,
    });
    const responseData: {
      status: number;
      headers: Record<string, string>;
      text: string;
      json?: any;
    } = {
      status: response.status(),
      headers: response.headers(),
      text: await response.text(),
    };
    try {
      responseData.json = JSON.parse(responseData.text);
    } catch {
      // That's okay, we tried
    }
    return responseData;
  } catch (error) {
    console.error(error);
    throw error;
  } finally {
    await playwrightContext.dispose();
  }
}
