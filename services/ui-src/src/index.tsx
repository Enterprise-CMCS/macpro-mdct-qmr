import { createRoot } from "react-dom/client";
import App from "App";
import { BrowserRouter } from "react-router";
import { Amplify } from "aws-amplify";
import "aws-amplify/auth/enable-oauth-listener";
import { QueryProvider } from "query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import config from "config";
import { ChakraProvider } from "@chakra-ui/react";
import { createStandaloneToast } from "@chakra-ui/toast";
import { UserProvider, ApiProvider } from "hooks/authHooks";
import { asyncWithLDProvider } from "launchdarkly-react-client-sdk";
import { theme } from "styles/theme";
import "./styles/index.scss";

Amplify.configure({
  Storage: {
    S3: {
      region: config.s3.REGION,
      bucket: config.s3.BUCKET,
    },
  },
  API: {
    REST: {
      coreSet: {
        endpoint: config.apiGateway.URL,
        region: config.apiGateway.REGION,
      },
    },
  },
  Auth: {
    Cognito: {
      userPoolId: config.cognito.USER_POOL_ID,
      identityPoolId: config.cognito.IDENTITY_POOL_ID,
      userPoolClientId: config.cognito.APP_CLIENT_ID,
      loginWith: {
        oauth: {
          domain: config.cognito.APP_CLIENT_DOMAIN,
          redirectSignIn: [config.cognito.REDIRECT_SIGNIN],
          redirectSignOut: [config.cognito.REDIRECT_SIGNOUT],
          scopes: ["email", "openid", "profile"],
          responseType: "code",
        },
      },
    },
  },
});

// LaunchDarkly Configuration
const ldClientId = config.REACT_APP_LD_SDK_CLIENT;
(async () => {
  const LDProvider = await asyncWithLDProvider({
    clientSideID: ldClientId!,
    options: {
      baseUrl: "https://clientsdk.launchdarkly.us",
      streamUrl: "https://clientstream.launchdarkly.us",
      eventsUrl: "https://events.launchdarkly.us",
    },
    timeout: 20, // seconds
    deferInitialization: false,
  });

  const { ToastContainer } = createStandaloneToast();

  createRoot(document.getElementById("root")!).render(
    <BrowserRouter
      // We find that, due to some quirk of QMR's routing or rendering,
      // `useTransitions` causes our e2e tests to fail.
      // https://reactrouter.com/7.18.3/explanation/react-transitions#opt-out-via-usetransitionsfalse
      useTransitions={false}
    >
      <UserProvider>
        <ApiProvider>
          <QueryProvider>
            <ChakraProvider cssVarsRoot="#root" theme={theme}>
              <LDProvider>
                <App />
                <ToastContainer />
              </LDProvider>
            </ChakraProvider>
            <ReactQueryDevtools />
          </QueryProvider>
        </ApiProvider>
      </UserProvider>
    </BrowserRouter>
  );
})();
