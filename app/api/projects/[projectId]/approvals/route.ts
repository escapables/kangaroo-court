import { NextResponse } from "next/server";

import { resolveApprovalRequest } from "@/lib/approvals/service";
import { prisma } from "@/lib/db/prisma";
import { getRequiredSession } from "@/lib/server/get-required-session";
import { approvalActionSchema } from "@/lib/validators/commands";

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await getRequiredSession();
  const { projectId } = await params;
  const payload = await request.json();
  const result = approvalActionSchema.safeParse(payload);

  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { slug: projectId },
    include: { rooms: true }
  });

  if (!project || project.rooms.length === 0) {
    return NextResponse.json({ error: "Project room not found." }, { status: 404 });
  }

  const resolution = await resolveApprovalRequest({
    approvalRequestId: result.data.approvalRequestId,
    projectId: project.id,
    action: result.data.action,
    note: result.data.note
  });

  if (!resolution) {
    return NextResponse.json({ error: "Pending approval request not found." }, { status: 404 });
  }

  const user = await prisma.user.upsert({
    where: { email: session.user.email.toLowerCase() },
    update: { name: session.user.name ?? session.user.email },
    create: { email: session.user.email.toLowerCase(), name: session.user.name ?? session.user.email }
  });

  await prisma.message.create({
    data: {
      projectId: project.id,
      roomId: project.rooms[0].id,
      kind: "approval",
      content: resolution.messageContent,
      userId: user.id,
      approvalRequestId: resolution.approvalId,
      runId: resolution.runId ?? undefined
    }
  });

  return NextResponse.json({ ok: true });
}
