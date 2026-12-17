export const adminUser = process.env.CYPRESS_ADMIN_USER!;
export const adminPassword = process.env.CYPRESS_QMR_PASSWORD!; // pragma: allowlist secret
export const stateUser = process.env.CYPRESS_STATE_USER_2!;
export const statePassword = process.env.CYPRESS_QMR_PASSWORD!; // pragma: allowlist secret

/** The path to the file containing admin browser session data */
export const adminAuthPath = "e2e/.auth/admin.json";
/** The path to the file containing state user browser session data */
export const stateUserAuthPath = "e2e/.auth/stateUser.json";
