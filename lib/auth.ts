import type { DefaultSession, NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";

import { prisma } from "@/lib/db/prisma";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      email: string;
    };
  }
}

const allowlistedEmails = new Set(
  (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
);

export const authRuntimeConfig = {
  githubEnabled: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
  devBypassEnabled: process.env.DEV_BYPASS_LOGIN === "true",
  defaultDevEmail: (process.env.DEV_USER_EMAIL ?? "operator@example.com").toLowerCase()
};

async function upsertUser(email: string, name?: string | null) {
  return prisma.user.upsert({
    where: { email },
    update: { name: name ?? email },
    create: { email, name: name ?? email }
  });
}

export function getLoginErrorMessage(error?: string) {
  switch (error) {
    case "AccessDenied":
      return "Sign-in was rejected. Make sure your email is listed in ALLOWED_EMAILS.";
    case "CredentialsSignin":
      return "Dev bypass failed. Use the allowlisted email shown in the form, or update ALLOWED_EMAILS in .env.";
    case "OAuthSignin":
    case "OAuthCallback":
    case "OAuthCreateAccount":
    case "Callback":
      return "GitHub sign-in could not be completed. Check your OAuth credentials and callback settings.";
    case "Configuration":
      return "Authentication is not configured correctly. Check AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, and NEXTAUTH_SECRET.";
    default:
      return error ? `Authentication failed: ${error}` : null;
  }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt"
  },
  providers: [
    CredentialsProvider({
      id: "dev-bypass",
      name: "Dev Bypass",
      credentials: {
        email: { label: "Email", type: "email" }
      },
      async authorize(credentials) {
        if (!authRuntimeConfig.devBypassEnabled) {
          return null;
        }

        const submittedEmail = credentials?.email?.trim().toLowerCase();
        const email = submittedEmail || authRuntimeConfig.defaultDevEmail;

        if (allowlistedEmails.size > 0 && !allowlistedEmails.has(email)) {
          return null;
        }

        const user = await upsertUser(email, process.env.DEV_USER_NAME ?? "Local Operator");
        return { id: user.id, email: user.email, name: user.name ?? user.email };
      }
    }),
    ...(authRuntimeConfig.githubEnabled
      ? [
          GitHubProvider({
            clientId: process.env.AUTH_GITHUB_ID!,
            clientSecret: process.env.AUTH_GITHUB_SECRET!
          })
        ]
      : [])
  ],
  callbacks: {
    async signIn({ user }) {
      const email = user.email?.toLowerCase();
      if (!email) {
        return false;
      }
      if (allowlistedEmails.size > 0 && !allowlistedEmails.has(email)) {
        return false;
      }
      await upsertUser(email, user.name);
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const dbUser = await upsertUser(user.email.toLowerCase(), user.name);
        token.sub = dbUser.id;
        token.email = dbUser.email;
        token.name = dbUser.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub && token.email) {
        session.user.id = token.sub;
        session.user.email = token.email;
      }
      return session;
    }
  },
  pages: {
    signIn: "/login"
  }
};
