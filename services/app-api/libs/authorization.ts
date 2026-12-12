import { UserRoles } from "@qmr/shared";
import { User } from "../types";

export const hasRolePermissions = (user: User, allowedRoles: UserRoles[]) => {
  return allowedRoles.includes(user.role);
};

export const hasStatePermissions = (user: User, requestState: string) => {
  let hasPermissions = false;
  const isStateUser = user.role === UserRoles.STATE_USER;

  if (requestState && isStateUser && user.state) {
    hasPermissions = user.state.toLowerCase() === requestState.toLowerCase();
  }

  return hasPermissions;
};
