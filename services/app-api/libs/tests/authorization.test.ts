import { User } from "../../types";
import { hasStatePermissions, hasRolePermissions } from "../authorization";
import { UserRoles } from "@qmr/shared";

describe("hasRolePermissions checks if the user has one of a given set of roles", () => {
  test("returns true when user role matches single given role", () => {
    const user = { role: UserRoles.ADMIN } as User;
    expect(hasRolePermissions(user, [UserRoles.ADMIN])).toEqual(true);
  });

  test("returns true when user role is one of a set of given roles", () => {
    const user = { role: UserRoles.ADMIN } as User;
    expect(
      hasRolePermissions(user, [UserRoles.ADMIN, UserRoles.STATE_USER])
    ).toEqual(true);
  });

  test("returns false when the asked for role is the given role", () => {
    const user = { role: UserRoles.ADMIN } as User;
    expect(hasRolePermissions(user, [UserRoles.STATE_USER])).toEqual(false);
  });
});

describe("hasStatePermissions checks if the user's state matches event's state", () => {
  test("returns true when user's state matches event's state", () => {
    const user = { role: UserRoles.STATE_USER, state: "MN" } as User;
    expect(hasStatePermissions(user, "MN")).toEqual(true);
  });

  test("returns false if user role is not state user", () => {
    const user = { role: UserRoles.INTERNAL, state: "MN" } as User;
    expect(hasStatePermissions(user, "MN")).toEqual(false);
  });

  test("returns false if user doesn't have a state", () => {
    const user = { role: UserRoles.STATE_USER } as User;
    expect(hasStatePermissions(user, "MN")).toEqual(false);
  });

  test("returns false if user's state doesn't match event's state", () => {
    const user = { role: UserRoles.STATE_USER, state: "PA" } as User;
    expect(hasStatePermissions(user, "MN")).toEqual(false);
  });
});
