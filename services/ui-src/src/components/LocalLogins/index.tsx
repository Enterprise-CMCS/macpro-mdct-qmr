import { FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import * as CUI from "@chakra-ui/react";
import { signIn } from "aws-amplify/auth";
import { useFormFields } from "../../libs/hooksLib";

const LocalLogin = () => {
  const navigate = useNavigate();
  const [fields, handleFieldChange] = useFormFields({
    email: "",
    password: "",
  });
  const [loginError, setLoginError] = useState(false);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError(false);
    try {
      await signIn({ username: fields.email, password: fields.password });
      navigate(`/`);
    } catch (error) {
      console.log("Error while logging in.", error);
      setLoginError(true);
    }
  }

  return (
    <form onSubmit={(e) => handleLogin(e)}>
      <CUI.Stack>
        <CUI.Divider />
        <CUI.Heading mb="2" size="md" alignSelf="center">
          Login with Cognito
        </CUI.Heading>
        <CUI.Heading mb="2" size="sm">
          <label htmlFor="email">Email</label>
        </CUI.Heading>
        <CUI.Input
          className="field"
          type="email"
          id="email"
          name="email"
          value={fields.email}
          onChange={handleFieldChange}
          autoComplete="username"
        />
        <CUI.Heading mb="2" size="sm">
          <label htmlFor="password">Password</label>
        </CUI.Heading>
        <CUI.Input
          className="field"
          type="password"
          id="password"
          name="password"
          value={fields.password}
          onChange={handleFieldChange}
          autoComplete="password"
        />
        {loginError && (
          <CUI.Alert status="error" role="alert">
            <CUI.AlertIcon />
            <CUI.AlertDescription>
              Unable to sign in. Please try again.
            </CUI.AlertDescription>
          </CUI.Alert>
        )}
        <CUI.Button
          colorScheme="teal"
          width="full"
          data-cy="login-with-cognito-button"
          type="submit"
        >
          Log In With Cognito
        </CUI.Button>
      </CUI.Stack>
    </form>
  );
};

interface Props {
  loginWithIDM: () => void;
}

export const LocalLogins = ({ loginWithIDM }: Props) => {
  return (
    <CUI.Container maxW="sm">
      <CUI.Box textAlign="center">
        <CUI.Heading as="h1" size="xl" marginY={"6rem"}>
          Quality Measure Reporting
        </CUI.Heading>
      </CUI.Box>
      <CUI.Stack spacing={8}>
        <CUI.Heading mb="2" size="md" alignSelf="center">
          Log In with IDM
        </CUI.Heading>
        <CUI.Button colorScheme="teal" width="full" onClick={loginWithIDM}>
          Login With IDM
        </CUI.Button>
        <LocalLogin />
      </CUI.Stack>
    </CUI.Container>
  );
};
