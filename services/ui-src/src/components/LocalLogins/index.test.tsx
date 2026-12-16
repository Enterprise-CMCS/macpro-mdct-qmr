import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalLogins } from ".";

const mockedNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockedNavigate,
}));

const mockSignIn = jest.fn();
jest.mock("aws-amplify/auth", () => ({
  ...jest.requireActual("aws-amplify/auth"),
  signIn: (...args: unknown[]) => mockSignIn(...args),
}));

describe("Test LocalLogins", () => {
  beforeEach(() => {
    mockSignIn.mockReset();
    mockedNavigate.mockReset();
  });

  it("Test LocalLogins render", () => {
    render(
      <LocalLogins
        loginWithIDM={function (): void {
          throw new Error("Function not implemented.");
        }}
      />
    );
    expect(
      screen.getByRole("button", { name: "Login With IDM" })
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Email" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Password" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Login With Cognito" })
    ).toBeVisible();
  });

  it("Test login with cognito", async () => {
    mockSignIn.mockResolvedValue({});
    const { container } = render(
      <LocalLogins
        loginWithIDM={function (): void {
          throw new Error("Function not implemented.");
        }}
      />
    );
    const emailField = container.querySelector(`input[name="email"]`);
    const passwordField = container.querySelector(`input[name="password"]`);
    if (emailField) await userEvent.type(emailField, "mail@mail.com");
    if (passwordField) await userEvent.type(passwordField, "!@#$%");

    await userEvent.click(
      screen.getByRole("button", { name: "Login With Cognito" })
    );
    expect(mockSignIn).toHaveBeenCalledWith({
      username: "mail@mail.com",
      password: "!@#$%",
    });
    await waitFor(() => expect(mockedNavigate).toHaveBeenCalled());
  });

  it("shows a sign-in error and clears it on retry", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    mockSignIn.mockRejectedValueOnce(new Error("Sign-in failed"));
    mockSignIn.mockResolvedValueOnce({});

    render(<LocalLogins loginWithIDM={jest.fn()} />);
    const button = screen.getByRole("button", { name: "Login With Cognito" });

    await userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to sign in. Please try again."
    );
    expect(mockedNavigate).not.toHaveBeenCalled();

    await userEvent.click(button);
    await waitFor(() => expect(mockedNavigate).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    log.mockRestore();
  });
});
