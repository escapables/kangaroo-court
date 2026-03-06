import { NextResponse } from "next/server";

import { executeCommand } from "@/lib/commands/service";
import { getRequiredSession } from "@/lib/server/get-required-session";
import { commandSchema } from "@/lib/validators/commands";

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await getRequiredSession();
  const { projectId } = await params;
  const payload = await request.json();
  const result = commandSchema.safeParse(payload);

  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  try {
    const outcome = await executeCommand({
      projectSlug: projectId,
      text: result.data.text,
      actorEmail: session.user.email,
      actorName: session.user.name
    });

    return NextResponse.json(outcome, { status: outcome.ok ? 200 : 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Command failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

