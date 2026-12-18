import { UserRoles } from "@qmr/shared";
import { User } from "../types";

/** These users are allowed to view data from all states. */
const MultiStateRoles = [
  UserRoles.ADMIN,
  UserRoles.APPROVER,
  UserRoles.HELP_DESK,
  UserRoles.INTERNAL,
];

export const canReadStateData = (user: User, state: string) => {
  if (MultiStateRoles.includes(user.role)) {
    return true;
  }
  if (user.role === UserRoles.STATE_USER) {
    return user.state === state;
  }
  return false;
};

export const canWriteStateData = (user: User, state: string) => {
  return user.role === UserRoles.STATE_USER && user.state === state;
};
