import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { getRequiredSession } from "@/lib/server/get-required-session";
import { messageSchema } from "@/lib/validators/commands";

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await getRequiredSession();
  const { projectId } = await params;
  const payload = await request.json();
  const result = messageSchema.safeParse(payload);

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

  const user = await prisma.user.upsert({
    where: { email: session.user.email.toLowerCase() },
    update: { name: session.user.name ?? session.user.email },
    create: { email: session.user.email.toLowerCase(), name: session.user.name ?? session.user.email }
  });

  const message = await prisma.message.create({
    data: {
      projectId: project.id,
      roomId: project.rooms[0].id,
      kind: "user",
      content: result.data.text,
      userId: user.id
    }
  });

  return NextResponse.json({ ok: true, messageId: message.id });
}

