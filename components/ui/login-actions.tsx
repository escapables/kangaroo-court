"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

type LoginActionsProps = {
  defaultDevEmail: string;
  devBypassEnabled: boolean;
  errorMessage: string | null;
  githubEnabled: boolean;
};

export function LoginActions({ defaultDevEmail, devBypassEnabled, errorMessage, githubEnabled }: LoginActionsProps) {
  const [email, setEmail] = useState(defaultDevEmail);

  return (
    <div className="panel" style={{ maxWidth: 520, margin: "64px auto", padding: 32 }}>
      <div className="stack">
        <span className="badge">Operator Access</span>
        <h1 style={{ margin: 0, fontSize: "2.4rem" }}>Kangaroo Court</h1>
        <p className="meta">Internal multi-agent workflow room for reviewer and coding-agent collaboration.</p>
        {errorMessage ? <div className="timeline-item">{errorMessage}</div> : null}
        <div className="stack">
          {githubEnabled ? (
            <>
              <button
                className="button"
                onClick={() => signIn("github", { callbackUrl: "/projects/default-project" })}
                type="button"
              >
                Sign in with GitHub
              </button>
              <p className="meta">GitHub sign-in also requires your GitHub email to be listed in `ALLOWED_EMAILS`.</p>
            </>
          ) : (
            <div className="timeline-item">
              GitHub sign-in is unavailable. Set `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` in `.env`, then restart the dev server.
            </div>
          )}

          {devBypassEnabled ? (
            <>
              <label className="stack" htmlFor="email">
                <span className="section-title">Dev bypass</span>
                <input
                  id="email"
                  className="input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <p className="meta">Current local allowlisted dev email: `{defaultDevEmail}`</p>
              <button
                className="button secondary"
                onClick={() =>
                  signIn("dev-bypass", {
                    email: email || undefined,
                    callbackUrl: "/projects/default-project"
                  })
                }
                type="button"
              >
                Continue with dev bypass
              </button>
            </>
          ) : (
            <div className="timeline-item">Dev bypass is disabled for this environment.</div>
          )}
        </div>
      </div>
    </div>
  );
}
