import { getUserFromEvent, getUserNameFromJwt } from "../authentication";
import { APIGatewayProxyEvent } from "../../types";
import { UserRoles } from "@qmr/shared";
import { CognitoIdTokenPayload } from "aws-jwt-verify/jwt-model";
import { createSign, generateKeyPairSync, KeyObject } from "node:crypto";
import * as logger from "../debug-lib";

const mockGetJwk = jest.fn();
const actualKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const otherKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
mockGetJwk.mockResolvedValue(actualKeys.publicKey.export({ format: "jwk" }));

jest.mock("aws-jwt-verify/jwk", () => ({
  ...jest.requireActual("aws-jwt-verify/jwk"),
  SimpleJwksCache: jest.fn().mockImplementation(() => ({
    getJwk: mockGetJwk,
  })),
}));

const mockToken = {
  "custom:cms_roles": "mdctqmr-state-user",
  "custom:cms_state": "CO",
  given_name: "Alex",
  family_name: "Pretti",
  sub: "mockSubject",
  iss: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_mockPool",
  token_use: "id",
  aud: "mock-client-id",
} as unknown as CognitoIdTokenPayload;

describe("Authentication via JWT", () => {
  let event: APIGatewayProxyEvent;
  beforeEach(() => {
    event = {
      headers: {
        "x-api-key": encodeJwt(mockToken, actualKeys.privateKey),
        "cognito-identity-id": "mockUserId",
      },
      pathParameters: {},
      queryStringParameters: {},
      body: null,
      requestContext: {
        accountId: "mock-account-id",
        identity: {
          cognitoAuthenticationProvider: "mock:CognitoSignIn:mockSubject",
        },
      },
    } as APIGatewayProxyEvent;
  });

  describe("getUserFromEvent", () => {
    it("should extract user information from the event headers", async () => {
      const user = await getUserFromEvent(event);
      logger.flush();
      expect(user).toEqual({
        fullName: "Alex Pretti",
        identityId: "mockUserId",
        state: "CO",
        role: UserRoles.STATE_USER,
      });
    });

    it("should reject events with no API key", async () => {
      delete event.headers["x-api-key"];
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it("should reject events with invalid tokens", async () => {
      event.headers["x-api-key"] = encodeJwt(mockToken, otherKeys.privateKey);
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it.each(Object.values(UserRoles))(
      "should recognize the user role '%s'",
      async (role) => {
        const token = { ...mockToken, "custom:cms_roles": `foo,${role},bar` };
        event.headers["x-api-key"] = encodeJwt(token, actualKeys.privateKey);
        const user = await getUserFromEvent(event);
        expect(user!.role).toBe(role);
      }
    );

    it("should reject events with invalid tokens", async () => {
      event.headers["x-api-key"] = encodeJwt(
        {
          ...mockToken,
          iss: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_otherPool",
        },
        actualKeys.privateKey
      );
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it("should reject events with invalid tokens", async () => {
      event.headers["x-api-key"] = encodeJwt(
        {
          ...mockToken,
          sub: "other-sub",
        },
        actualKeys.privateKey
      );
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it("should reject cloud events with no caller sub", async () => {
      event.requestContext.identity.cognitoAuthenticationProvider = "nope";
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it("should accept local events with no caller sub", async () => {
      event.requestContext.accountId = "000000000000";
      event.requestContext.identity.cognitoAuthenticationProvider = "nope";
      const user = await getUserFromEvent(event);
      expect(user).toBeTruthy();
    });
  });

  describe("getUserNameFromJwt", () => {
    it("should return a default if the event token has no names or identities", () => {
      const token = {} as any;
      expect(getUserNameFromJwt(token)).toBe("branchUser");
    });

    it("should return a default if the event token has only a first name, and no identities", () => {
      const token = { given_name: "Rosa" } as any;
      expect(getUserNameFromJwt(token)).toBe("branchUser");
    });

    it("should return a default if the event token has only a last name, and no identities", () => {
      const token = { family_name: "Parks" } as any;
      expect(getUserNameFromJwt(token)).toBe("branchUser");
    });

    it("should return a default if the event token has no names, and the identities array is empty", () => {
      const token = { identities: [] } as unknown as any;
      expect(getUserNameFromJwt(token)).toBe("branchUser");
    });

    it("should return a default if the event token has no names, and the 1st identity has no userId", () => {
      const token = { identities: [{}] } as any;
      expect(getUserNameFromJwt(token)).toBe("branchUser");
    });

    it("should return first and last name if they are both present", () => {
      const token = {
        given_name: "Rosa",
        family_name: "Parks",
      } as any;
      expect(getUserNameFromJwt(token)).toBe("Rosa Parks");
    });

    it("should return userId if there is no name, but userId can be found", () => {
      const token = { identities: [{ userId: "mockUserId" }] } as any;
      expect(getUserNameFromJwt(token)).toBe("mockUserId");
    });
  });
});

function encodeJwt(claims: object, key: KeyObject) {
  const head = btoa(JSON.stringify({ alg: "RS256" })).replaceAll("=", "");
  const payload = btoa(JSON.stringify(claims)).replaceAll("=", "");
  const signer = createSign("RSA-SHA256");
  const data = [head, payload].join(".");
  const signature = signer.update(data).sign(key).toString("base64url");
  return [head, payload, signature].join(".");
}
