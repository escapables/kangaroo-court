"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function LoginActions() {
  const [email, setEmail] = useState("");

  return (
    <div className="panel" style={{ maxWidth: 520, margin: "64px auto", padding: 32 }}>
      <div className="stack">
        <span className="badge">Operator Access</span>
        <h1 style={{ margin: 0, fontSize: "2.4rem" }}>Kangaroo Court</h1>
        <p className="meta">
          Internal multi-agent workflow room for reviewer and coding-agent collaboration.
        </p>
        <div className="stack">
          <button className="button" onClick={() => signIn("github")} type="button">
            Sign in with GitHub
          </button>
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
          <button
            className="button secondary"
            onClick={() => signIn("dev-bypass", { email: email || undefined, callbackUrl: "/projects/default-project" })}
            type="button"
          >
            Continue with dev bypass
          </button>
        </div>
      </div>
    </div>
  );
}

