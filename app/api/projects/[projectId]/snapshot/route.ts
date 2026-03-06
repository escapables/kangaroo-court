import { NextResponse } from "next/server";

import { getRequiredSession } from "@/lib/server/get-required-session";
import { getProjectSnapshot } from "@/lib/server/project-snapshot";

export async function GET(_: Request, { params }: { params: Promise<{ projectId: string }> }) {
  await getRequiredSession();
  const { projectId } = await params;
  const snapshot = await getProjectSnapshot(projectId);

  if (!snapshot) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json(JSON.parse(JSON.stringify(snapshot)));
}

