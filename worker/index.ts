import "dotenv/config";

import { MessageKind, RunStatus } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import { getAdapter } from "@/worker/adapters";

const pollInterval = Number(process.env.POLL_INTERVAL_MS ?? 3000);

async function processOneRun() {
  const queuedRun = await prisma.run.findFirst({
    where: { status: RunStatus.queued },
    orderBy: { createdAt: "asc" }
  });

  if (!queuedRun) {
    return false;
  }

  const claimed = await prisma.run.updateMany({
    where: {
      id: queuedRun.id,
      status: RunStatus.queued
    },
    data: {
      status: RunStatus.running,
      startedAt: new Date()
    }
  });

  if (claimed.count === 0) {
    return true;
  }

  const run = await prisma.run.findUniqueOrThrow({
    where: { id: queuedRun.id },
    include: {
      participant: true,
      todoItem: true,
      room: true,
      project: {
        include: {
          workspaces: true
        }
      }
    }
  });

  const workspace = run.project.workspaces[0] ?? null;

  await prisma.message.create({
    data: {
      projectId: run.projectId,
      roomId: run.roomId,
      runId: run.id,
      participantId: run.participantId,
      kind: MessageKind.log,
      content: `Worker claimed run for ${run.participant.displayName}.`
    }
  });

  try {
    const adapter = getAdapter();
    const result = await adapter.execute({
      run,
      participant: run.participant,
      todoItem: run.todoItem,
      workspace
    });

    for (const entry of result.logs) {
      await prisma.message.create({
        data: {
          projectId: run.projectId,
          roomId: run.roomId,
          runId: run.id,
          participantId: run.participantId,
          kind: MessageKind.log,
          content: entry
        }
      });
    }

    for (const artifact of result.artifacts ?? []) {
      await prisma.artifact.create({
        data: {
          projectId: run.projectId,
          runId: run.id,
          label: artifact.label,
          kind: artifact.kind,
          value: artifact.value
        }
      });
    }

    await prisma.run.update({
      where: { id: run.id },
      data: {
        status: result.status === "completed" ? RunStatus.completed : RunStatus.failed,
        summary: result.summary,
        endedAt: new Date()
      }
    });

    await prisma.message.create({
      data: {
        projectId: run.projectId,
        roomId: run.roomId,
        runId: run.id,
        participantId: run.participantId,
        kind: MessageKind.system,
        content: result.summary
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown worker failure.";
    await prisma.run.update({
      where: { id: run.id },
      data: {
        status: RunStatus.failed,
        summary: message,
        endedAt: new Date()
      }
    });
    await prisma.message.create({
      data: {
        projectId: run.projectId,
        roomId: run.roomId,
        runId: run.id,
        participantId: run.participantId,
        kind: MessageKind.log,
        content: `Worker failure: ${message}`
      }
    });
  }

  return true;
}

async function main() {
  console.log("Worker started.");
  while (true) {
    await processOneRun();
    await new Promise((resolve) => setTimeout(resolve, pollInterval));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
