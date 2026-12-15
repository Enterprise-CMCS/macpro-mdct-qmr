import {
  DecodedToken,
  getUserFromEvent,
  getUserNameFromJwt,
} from "../authentication";
import { APIGatewayProxyEvent } from "../../types";
import { UserRoles } from "@qmr/shared";

const mockToken = {
  "custom:cms_roles": "mdctqmr-state-user",
  "custom:cms_state": "CO",
  given_name: "Alex",
  family_name: "Pretti",
  sub: "mockSubject",
};

describe("Authentication via JWT", () => {
  let event: APIGatewayProxyEvent;
  beforeEach(() => {
    event = {
      headers: {
        "x-api-key": encodeJwt(mockToken),
        "cognito-identity-id": "mockUserId",
      },
      pathParameters: {},
      queryStringParameters: {},
      body: null,
    } as APIGatewayProxyEvent;
  });

  describe("getUserFromEvent", () => {
    it("should extract user information from the event headers", async () => {
      const user = await getUserFromEvent(event);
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
      event.headers["x-api-key"] = "not.a.jwt";
      const user = await getUserFromEvent(event);
      expect(user).toBeFalsy();
    });

    it.each(Object.values(UserRoles))(
      "should recognize the user role '%s'",
      async (role) => {
        const token = { ...mockToken, "custom:cms_roles": `foo,${role},bar` };
        event.headers["x-api-key"] = encodeJwt(token);
        const user = await getUserFromEvent(event);
        expect(user!.role).toBe(role);
      }
    );
  });

  describe("getUserNameFromJwt", () => {
    it("should return a default if the event token has no names or identities", () => {
      const token = {};
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("branchUser");
    });

    it("should return a default if the event token has only a first name, and no identities", () => {
      const token = { given_name: "Rosa" };
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("branchUser");
    });

    it("should return a default if the event token has only a last name, and no identities", () => {
      const token = { family_name: "Parks" };
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("branchUser");
    });

    it("should return a default if the event token has no names, and the identities array is empty", () => {
      const token = { identities: [] } as unknown;
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("branchUser");
    });

    it("should return a default if the event token has no names, and the 1st identity has no userId", () => {
      const token = { identities: [{}] };
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("branchUser");
    });

    it("should return first and last name if they are both present", () => {
      const token = {
        given_name: "Rosa",
        family_name: "Parks",
      };
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("Rosa Parks");
    });

    it("should return userId if there is no name, but userId can be found", () => {
      const token = { identities: [{ userId: "mockUserId" }] };
      expect(getUserNameFromJwt(token as DecodedToken)).toBe("mockUserId");
    });
  });
});

const encodeJwt = (payload: object) =>
  `eyJhbGciOiJub25lIn0.${btoa(JSON.stringify(payload))}.`;
