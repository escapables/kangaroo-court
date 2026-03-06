import { NextResponse } from "next/server";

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

  const approval = await prisma.approvalRequest.findUnique({
    where: { id: result.data.approvalRequestId }
  });

  if (!approval) {
    return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
  }

  const approved = result.data.action === "approve";

  await prisma.approvalRequest.update({
    where: { id: approval.id },
    data: {
      status: approved ? "approved" : "changes_requested",
      resolutionNote: result.data.note || null,
      resolvedAt: new Date()
    }
  });

  if (approval.todoItemId) {
    await prisma.todoItem.update({
      where: { id: approval.todoItemId },
      data: { status: approved ? "done" : "open" }
    });
  }

  if (approval.runId) {
    await prisma.run.update({
      where: { id: approval.runId },
      data: { status: approved ? "completed" : "blocked" }
    });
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
      content: approved ? "Approval granted via UI." : "Changes requested via UI.",
      userId: user.id,
      approvalRequestId: approval.id
    }
  });

  return NextResponse.json({ ok: true });
}

