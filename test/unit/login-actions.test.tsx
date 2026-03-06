import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LoginActions } from "@/components/ui/login-actions";

const signInMock = vi.fn();

vi.mock("next-auth/react", () => ({
  signIn: (...args: unknown[]) => signInMock(...args)
}));

describe("LoginActions", () => {
  it("hides GitHub sign-in when the provider is not configured", () => {
    render(
      <LoginActions
        defaultDevEmail="operator@example.com"
        devBypassEnabled={true}
        errorMessage={null}
        githubEnabled={false}
      />
    );

    expect(screen.queryByRole("button", { name: "Sign in with GitHub" })).not.toBeInTheDocument();
    expect(screen.getByText(/GitHub sign-in is unavailable/i)).toBeInTheDocument();
  });

  it("starts the GitHub flow when enabled", () => {
    render(
      <LoginActions
        defaultDevEmail="operator@example.com"
        devBypassEnabled={true}
        errorMessage={null}
        githubEnabled={true}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign in with GitHub" }));

    expect(signInMock).toHaveBeenCalledWith("github", { callbackUrl: "/projects/default-project" });
  });

  it("shows auth errors passed from the login page", () => {
    render(
      <LoginActions
        defaultDevEmail="operator@example.com"
        devBypassEnabled={true}
        errorMessage="Sign-in was rejected."
        githubEnabled={false}
      />
    );

    expect(screen.getByText("Sign-in was rejected.")).toBeInTheDocument();
  });
});
