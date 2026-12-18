import { User } from "../../types";
import { canReadStateData, canWriteStateData } from "../authorization";
import { UserRoles } from "@qmr/shared";

describe("authorization helper functions", () => {
  describe("canReadStateData", () => {
    it("should allow non-state users", () => {
      for (let role of [
        UserRoles.ADMIN,
        UserRoles.APPROVER,
        UserRoles.HELP_DESK,
        UserRoles.INTERNAL,
      ]) {
        expect(canReadStateData({ role } as User, "CO")).toBeTruthy();
      }
    });

    it("should allow state users of the same state", () => {
      const user = { role: UserRoles.STATE_USER, state: "CO" } as User;
      expect(canReadStateData(user, "CO")).toBeTruthy();
    });

    it("should forbid state users of a different state", () => {
      const user = { role: UserRoles.STATE_USER, state: "TX" } as User;
      expect(canReadStateData(user, "CO")).toBeFalsy();
    });
  });

  describe("canWriteStateData", () => {
    it("should forbid non-state users", () => {
      for (let role of [
        UserRoles.ADMIN,
        UserRoles.APPROVER,
        UserRoles.HELP_DESK,
        UserRoles.INTERNAL,
      ]) {
        expect(canWriteStateData({ role } as User, "CO")).toBeFalsy();
      }
    });

    it("should allow state users of the same state", () => {
      const user = { role: UserRoles.STATE_USER, state: "CO" } as User;
      expect(canWriteStateData(user, "CO")).toBeTruthy();
    });

    it("should forbid state users of a different state", () => {
      const user = { role: UserRoles.STATE_USER, state: "TX" } as User;
      expect(canWriteStateData(user, "CO")).toBeFalsy();
    });
  });
});
