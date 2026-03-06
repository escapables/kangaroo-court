import "dotenv/config";

import { MessageKind, MilestoneStatus, ParticipantRole, PrismaClient, TodoStatus } from "@prisma/client";

import { createPrismaClientOptions } from "../lib/db/prisma-options";

const prisma = new PrismaClient(createPrismaClientOptions());

async function main() {
  const projectSlug = "default-project";
  const roomSlug = "main-room";
  const email = (process.env.DEV_USER_EMAIL ?? "operator@example.com").toLowerCase();
  const name = process.env.DEV_USER_NAME ?? "Local Operator";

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
      rootPath: process.env.WORKSPACE_ROOT ?? "C:\\Users\\Dator\\Documents\\projekt",
      repoPath: process.env.DEFAULT_REPO_PATH ?? "C:\\Users\\Dator\\Documents\\projekt\\kangaroo-court",
      codexCliPath: process.env.CODEX_CLI_PATH || null,
      claudeCliPath: process.env.CLAUDE_CLI_PATH || null,
      dryRunMode: process.env.ENABLE_LIVE_AGENT_RUNS !== "true",
      liveRunsEnabled: process.env.ENABLE_LIVE_AGENT_RUNS === "true"
    },
    create: {
      projectId: project.id,
      name: "local",
      rootPath: process.env.WORKSPACE_ROOT ?? "C:\\Users\\Dator\\Documents\\projekt",
      repoPath: process.env.DEFAULT_REPO_PATH ?? "C:\\Users\\Dator\\Documents\\projekt\\kangaroo-court",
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

  const milestoneData = [
    {
      version: "v0.1",
      title: "Initial Scaffold",
      result: "One project boots locally with seeded room, task, and workflow state.",
      codingTips: "Keep adapters dry-run first and split modules early.",
      sortOrder: 1
    },
    {
      version: "v0.2",
      title: "Core Workflow",
      result: "Approvals, reviewer responses, and richer room state.",
      codingTips: "Reopen TODOs on denial and keep transitions explicit.",
      sortOrder: 2
    },
    {
      version: "v0.3",
      title: "Local Automation",
      result: "Real CLI adapters and artifact capture.",
      codingTips: "Keep live execution gated behind env flags.",
      sortOrder: 3
    },
    {
      version: "v0.4",
      title: "Operator UX",
      result: "Filtering, search, and stronger settings UX.",
      codingTips: "Optimize readability before adding density.",
      sortOrder: 4
    },
    {
      version: "v0.5",
      title: "Multi-Agent Coordination",
      result: "More participants, routing, and multi-room support.",
      codingTips: "Preserve the same workflow semantics across rooms.",
      sortOrder: 5
    }
  ];

  for (const milestone of milestoneData) {
    await prisma.milestone.upsert({
      where: {
        projectId_version: {
          projectId: project.id,
          version: milestone.version
        }
      },
      update: {
        title: milestone.title,
        status: MilestoneStatus.NOT_DONE,
        result: milestone.result,
        codingTips: milestone.codingTips,
        sortOrder: milestone.sortOrder
      },
      create: {
        projectId: project.id,
        title: milestone.title,
        version: milestone.version,
        status: MilestoneStatus.NOT_DONE,
        result: milestone.result,
        codingTips: milestone.codingTips,
        sortOrder: milestone.sortOrder
      }
    });
  }

  const firstMilestone = await prisma.milestone.findUniqueOrThrow({
    where: { projectId_version: { projectId: project.id, version: "v0.1" } }
  });

  const todoData = [
    {
      number: 1,
      title: "Scaffold Foundation",
      task: "Create the app, database, auth, seed data, docs tooling, and worker shell so the product boots locally.",
      scope: "Build the repository config and Next.js application skeleton\nDefine the Prisma schema and seed the initial project state\nAdd docs tooling and template-derived workflow files",
      doneWhen: "The scaffolded project structure exists and is internally consistent\nSetup, docs, and runtime commands are documented"
    },
    {
      number: 2,
      title: "Scaffold Core Workflow",
      task: "Add the room UI, slash-command parsing, workflow records, approval state, and dry-run run execution so the template loop is visible end to end.",
      scope: "Implement room snapshot APIs and timeline rendering\nImplement /pickup, /receive, /handoff, /approve, and /changes\nAdd the worker dry-run adapter and persisted run logs",
      doneWhen: "The room shows timeline, tasks, approvals, and run state\nCommands create durable workflow transitions"
    }
  ];

  for (const todo of todoData) {
    await prisma.todoItem.upsert({
      where: {
        projectId_number: {
          projectId: project.id,
          number: todo.number
        }
      },
      update: {
        milestoneId: firstMilestone.id,
        title: todo.title,
        task: todo.task,
        scope: todo.scope,
        doneWhen: todo.doneWhen,
        status: TodoStatus.open
      },
      create: {
        projectId: project.id,
        milestoneId: firstMilestone.id,
        number: todo.number,
        title: todo.title,
        task: todo.task,
        scope: todo.scope,
        doneWhen: todo.doneWhen,
        status: TodoStatus.open
      }
    });
  }

  const existingMessage = await prisma.message.findFirst({
    where: {
      projectId: project.id,
      kind: MessageKind.system,
      content: "Seeded project ready. Use /pickup to begin."
    }
  });

  if (!existingMessage) {
    await prisma.message.create({
      data: {
        projectId: project.id,
        roomId: room.id,
        userId: user.id,
        kind: MessageKind.system,
        content: "Seeded project ready. Use /pickup to begin."
      }
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
