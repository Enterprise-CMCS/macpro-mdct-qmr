# End To End Testing

In QMR we use [Playwright] (https://playwright.dev/) for End-to-End (E2E) testing

- Playwright is an open source testing tool for web applications
- We define End-to-End (E2E) testing as a software testing methodology that validates a fully integrated system and its workflows from the beginning to the end.

## Configuration

Playwright is configured in `playwright.config.ts`.

- See [Playwright Configuration Docs](https://playwright.dev/docs/test-configuration)

## Writing Tests

- Tests are written in TypeScript and are located in the `tests/e2e/` directory
- Test files use the ``.spec.ts` extension.

## Executing The Tests

### Setup

Before running the tests ensure the following has been done:

#### Verify that you have an up to date .env

- Run `./run update-env` from the project root

#### Install browsers

- Run `yarn playwright install --with-deps chromium` of of the `tests/` directory

### Run The Tests

#### Headless

- Run `yarn playwright test` out of the `tests/` directory

#### With Testing UI

- Run `yarn playwright test --ui` out of the `tests/` directory

## Test Users

This is a breakdown of the users provisioned in preprod envs for the purpose of testing

- Test users are configured in `/services/ui-auth/libs/users.json`

### Non-State Users

These are users that are not tied to a specific State

- adminuser@test.com
- internaluser@test.com
- helpdesk@test.com
- approver@test.com

### State Users

These are users associated with a specific State and related CoreSet configuration

- CoreSet abbreviations can be found in `/services/app-api/types.ts`

#### Combined CoreSets

##### ACS and CCS

- OH.StateUser.Auto@test.com
- SC.StateUser.Auto@test.com

##### ACS, CCS, and HHCS

- NC.StateUser.Auto@test.com

#### Separate CoreSets

##### ACSC, ACSM, CCSC, and CCSM

- TX.StateUser.Auto@test.com
- UT.StateUser.Auto@test.com

##### ACSC, ACSM, CCSC, CCSM and one HHCS

- CT.StateUser.Auto@test.com
- TN.StateUser.Auto@test.com

##### ACSC, ACSM, CCSC, CCSM and two HHCS

- WI.StateUser.Auto@test.com
- WV.StateUser.Auto@test.com
