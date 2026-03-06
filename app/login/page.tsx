import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { LoginActions } from "@/components/ui/login-actions";
import { authOptions, authRuntimeConfig, getLoginErrorMessage } from "@/lib/auth";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession(authOptions);
  if (session?.user?.email) {
    redirect("/projects/default-project");
  }

  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <LoginActions
      defaultDevEmail={authRuntimeConfig.defaultDevEmail}
      devBypassEnabled={authRuntimeConfig.devBypassEnabled}
      errorMessage={getLoginErrorMessage(errorCode)}
      githubEnabled={authRuntimeConfig.githubEnabled}
    />
  );
}
