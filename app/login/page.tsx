import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { LoginActions } from "@/components/ui/login-actions";
import { authOptions } from "@/lib/auth";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.email) {
    redirect("/projects/default-project");
  }

  return <LoginActions />;
}

