import "dotenv/config";

import { MessageKind, MilestoneStatus, ParticipantRole, PrismaClient, RunStatus, TodoStatus } from "@prisma/client";

import { resolveSeedWorkspacePaths } from "../lib/config/workspace-paths";
import { createPrismaClientOptions } from "../lib/db/prisma-options";
import { readWorkflowSeedState } from "../lib/workflow-docs";

const prisma = new PrismaClient(createPrismaClientOptions());

async function resetWorkflowState(projectId: string) {
  await prisma.message.deleteMany({ where: { projectId } });
  await prisma.approvalRequest.deleteMany({ where: { projectId } });
  await prisma.artifact.deleteMany({ where: { projectId } });
  await prisma.run.deleteMany({ where: { projectId } });
}

async function seedLatestExecution(input: {
  projectId: string;
  roomId: string;
  userId: string;
  participantId: string;
  todoItemId: string | null;
}) {
  const endedAt = new Date();
  const startedAt = new Date(endedAt.getTime() - 90_000);
  const createdAt = new Date(endedAt.getTime() - 120_000);

  const run = await prisma.run.create({
    data: {
      projectId: input.projectId,
      roomId: input.roomId,
      participantId: input.participantId,
      todoItemId: input.todoItemId,
      status: RunStatus.completed,
      prompt: "Summarize the completed v0.2 room state for local testing.",
      summary: "Visibility layer is seeded and ready for local testing.",
      createdAt,
      startedAt,
      endedAt
    }
  });

  await prisma.artifact.create({
    data: {
      projectId: input.projectId,
      runId: run.id,
      label: "visibility-summary",
      kind: "text",
      value: "Current focus falls back to the last completed task, and the latest execution card has artifact context."
    }
  });

  await prisma.message.create({
    data: {
      projectId: input.projectId,
      roomId: input.roomId,
      userId: input.userId,
      kind: MessageKind.system,
      content: "Seeded project synced to workflow docs. v0.2 is complete and v0.3 Local Automation is next.",
      runId: run.id
    }
  });

  await prisma.message.create({
    data: {
      projectId: input.projectId,
      roomId: input.roomId,
      participantId: input.participantId,
      kind: MessageKind.log,
      content: "visibility-summary artifact captured for the seeded local test run.",
      runId: run.id
    }
  });
}

async function main() {
  const projectSlug = "default-project";
  const roomSlug = "main-room";
  const email = (process.env.DEV_USER_EMAIL ?? "operator@example.com").toLowerCase();
  const name = process.env.DEV_USER_NAME ?? "Local Operator";
  const workspacePaths = resolveSeedWorkspacePaths(process.env);
  const workflowState = readWorkflowSeedState(process.cwd());

  const user = await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { email, name }
  });

  const project = await prisma.project.upsert({
    where: { slug: projectSlug },
    update: {
      name: "Kangaroo Court",
      description: "Template-derived internal multi-agent development room"
    },
    create: {
      slug: projectSlug,
      name: "Kangaroo Court",
      description: "Template-derived internal multi-agent development room"
    }
  });

  await prisma.workspace.upsert({
    where: {
      projectId_name: {
        projectId: project.id,
        name: "local"
      }
    },
    update: {
      rootPath: workspacePaths.rootPath,
      repoPath: workspacePaths.repoPath,
      codexCliPath: process.env.CODEX_CLI_PATH || null,
      claudeCliPath: process.env.CLAUDE_CLI_PATH || null,
      dryRunMode: process.env.ENABLE_LIVE_AGENT_RUNS !== "true",
      liveRunsEnabled: process.env.ENABLE_LIVE_AGENT_RUNS === "true"
    },
    create: {
      projectId: project.id,
      name: "local",
      rootPath: workspacePaths.rootPath,
      repoPath: workspacePaths.repoPath,
      codexCliPath: process.env.CODEX_CLI_PATH || null,
      claudeCliPath: process.env.CLAUDE_CLI_PATH || null,
      dryRunMode: process.env.ENABLE_LIVE_AGENT_RUNS !== "true",
      liveRunsEnabled: process.env.ENABLE_LIVE_AGENT_RUNS === "true"
    }
  });

  const room = await prisma.room.upsert({
    where: {
      projectId_slug: {
        projectId: project.id,
        slug: roomSlug
      }
    },
    update: {
      name: "Main Room",
      description: "Primary reviewer/coder collaboration room"
    },
    create: {
      projectId: project.id,
      slug: roomSlug,
      name: "Main Room",
      description: "Primary reviewer/coder collaboration room"
    }
  });

  const participants = [
    {
      role: ParticipantRole.human,
      commandName: "human",
      displayName: name,
      userId: user.id
    },
    {
      role: ParticipantRole.reviewer_agent,
      commandName: "reviewer_agent",
      displayName: "Reviewer Agent",
      userId: null
    },
    {
      role: ParticipantRole.coding_agent,
      commandName: "coding_agent",
      displayName: "Coding Agent",
      userId: null
    }
  ];

  for (const participant of participants) {
    await prisma.participant.upsert({
      where: {
        roomId_commandName: {
          roomId: room.id,
          commandName: participant.commandName
        }
      },
      update: {
        displayName: participant.displayName,
        role: participant.role,
        userId: participant.userId,
        enabled: true
      },
      create: {
        roomId: room.id,
        role: participant.role,
        commandName: participant.commandName,
        displayName: participant.displayName,
        userId: participant.userId,
        enabled: true
      }
    });
  }

  const milestoneIds = new Map<string, string>();
  for (const milestone of workflowState.milestones) {
    const record = await prisma.milestone.upsert({
      where: {
        projectId_version: {
          projectId: project.id,
          version: milestone.version
        }
      },
      update: {
        title: milestone.title,
        status: milestone.status === "DONE" ? MilestoneStatus.DONE : MilestoneStatus.NOT_DONE,
        result: milestone.result,
        codingTips: milestone.codingTips,
        sortOrder: milestone.sortOrder
      },
      create: {
        projectId: project.id,
        title: milestone.title,
        version: milestone.version,
        status: milestone.status === "DONE" ? MilestoneStatus.DONE : MilestoneStatus.NOT_DONE,
        result: milestone.result,
        codingTips: milestone.codingTips,
        sortOrder: milestone.sortOrder
      }
    });

    milestoneIds.set(milestone.version, record.id);
  }

  await prisma.milestone.deleteMany({
    where: {
      projectId: project.id,
      version: {
        notIn: workflowState.milestones.map((milestone) => milestone.version)
      }
    }
  });

  for (const todo of workflowState.todos) {
    await prisma.todoItem.upsert({
      where: {
        projectId_number: {
          projectId: project.id,
          number: todo.number
        }
      },
      update: {
        milestoneId: todo.milestoneVersion ? milestoneIds.get(todo.milestoneVersion) ?? null : null,
        title: todo.title,
        task: todo.task,
        scope: todo.scope,
        doneWhen: todo.doneWhen,
        status: todo.status === "done" ? TodoStatus.done : TodoStatus.open
      },
      create: {
        projectId: project.id,
        milestoneId: todo.milestoneVersion ? milestoneIds.get(todo.milestoneVersion) ?? null : null,
        number: todo.number,
        title: todo.title,
        task: todo.task,
        scope: todo.scope,
        doneWhen: todo.doneWhen,
        status: todo.status === "done" ? TodoStatus.done : TodoStatus.open
      }
    });
  }

  await prisma.todoItem.deleteMany({
    where: {
      projectId: project.id,
      number: {
        notIn: workflowState.todos.map((todo) => todo.number)
      }
    }
  });

  await resetWorkflowState(project.id);

  const codingAgent = await prisma.participant.findUniqueOrThrow({
    where: {
      roomId_commandName: {
        roomId: room.id,
        commandName: "coding_agent"
      }
    }
  });

  const visibilityTodo = await prisma.todoItem.findUnique({
    where: {
      projectId_number: {
        projectId: project.id,
        number: 3
      }
    }
  });

  await seedLatestExecution({
    projectId: project.id,
    roomId: room.id,
    userId: user.id,
    participantId: codingAgent.id,
    todoItemId: visibilityTodo?.id ?? null
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });