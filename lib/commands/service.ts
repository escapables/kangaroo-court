import { ApprovalStatus, MessageKind, ParticipantRole, RunStatus, TodoStatus } from "@prisma/client";

import { resolveApprovalRequest } from "@/lib/approvals/service";
import { parseCommand } from "@/lib/commands/parser";
import { prisma } from "@/lib/db/prisma";
import { resolveCleanupApprovalBinding } from "@/lib/reviewer/repo-action-approval";
import { mergeApprovedPullRequest } from "@/lib/reviewer/repo-action-service";
import { cleanupBranch } from "@/lib/reviewer/repo-actions";

type CommandContext = {
  projectSlug: string;
  text: string;
  actorEmail: string;
  actorName?: string | null;
};

type CommandResult = {
  ok: boolean;
  message: string;
};

async function ensureUser(email: string, name?: string | null) {
  return prisma.user.upsert({
    where: { email },
    update: { name: name ?? email },
    create: { email, name: name ?? email }
  });
}

async function getProjectRoom(projectSlug: string) {
  const project = await prisma.project.findUnique({
    where: { slug: projectSlug },
    include: {
      workspaces: {
        orderBy: [{ createdAt: "asc" }]
      },
      rooms: {
        include: {
          participants: true
        }
      },
      milestones: {
        orderBy: [{ sortOrder: "asc" }]
      },
      todoItems: {
        orderBy: [{ number: "asc" }]
      },
      approvals: {
        orderBy: [{ createdAt: "desc" }],
        take: 10
      },
      runs: {
        orderBy: [{ createdAt: "desc" }],
        take: 10,
        include: {
          todoItem: true,
          participant: true
        }
      }
    }
  });

  if (!project || project.rooms.length === 0) {
    throw new Error("Project room not found.");
  }

  return {
    project,
    room: project.rooms[0]
  };
}

async function createMessage(params: {
  projectId: string;
  roomId: string;
  kind: MessageKind;
  content: string;
  userId?: string;
  participantId?: string;
  runId?: string;
  approvalRequestId?: string;
}) {
  return prisma.message.create({
    data: params
  });
}

function parsePositiveInteger(value: string | undefined) {
  if (!value) {
    return null;
  }

  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    return null;
  }

  return number;
}

async function updateApprovalRepoTarget(input: {
  approvalRequestId: string;
  repoPrNumber: number;
  repoBranchName: string;
}) {
  return prisma.approvalRequest.update({
    where: { id: input.approvalRequestId },
    data: {
      repoPrNumber: input.repoPrNumber,
      repoBranchName: input.repoBranchName
    }
  });
}

function renderPickupSummary(input: {
  milestone?: { version: string; title: string } | null;
  todos: Array<{ number: number; title: string; status: TodoStatus }>;
  approvals: Array<{ status: ApprovalStatus }>;
  runs: Array<{ status: RunStatus }>;
}) {
  const milestone = input.milestone
    ? `Current milestone: ${input.milestone.version} ${input.milestone.title}.`
    : "No milestone is configured yet.";
  const todoSummary =
    input.todos.length > 0
      ? `Active TODOs: ${input.todos.map((todo) => `#${todo.number} ${todo.title} (${todo.status})`).join(", ")}.`
      : "No active TODOs.";
  const approvalSummary = `Pending approvals: ${input.approvals.filter((item) => item.status === ApprovalStatus.pending).length}.`;
  const runSummary = `Recent runs: ${input.runs.map((run) => run.status).join(", ") || "none"}.`;

  return [milestone, todoSummary, approvalSummary, runSummary].join(" ");
}

export async function executeCommand(context: CommandContext): Promise<CommandResult> {
  const parsed = parseCommand(context.text);
  if (!parsed) {
    return {
      ok: false,
      message: "Input is not a slash command."
    };
  }

  const actor = await ensureUser(context.actorEmail.toLowerCase(), context.actorName);
  const { project, room } = await getProjectRoom(context.projectSlug);

  await createMessage({
    projectId: project.id,
    roomId: room.id,
    kind: MessageKind.command,
    content: parsed.raw,
    userId: actor.id
  });

  switch (parsed.name) {
    case "pickup": {
      const summary = renderPickupSummary({
        milestone: project.milestones[0] ?? null,
        todos: project.todoItems.filter((todo) => todo.status !== TodoStatus.done),
        approvals: project.approvals,
        runs: project.runs
      });

      await createMessage({
        projectId: project.id,
        roomId: room.id,
        kind: MessageKind.system,
        content: summary,
        userId: actor.id
      });

      return { ok: true, message: summary };
    }

    case "receive": {
      const roleArg = parsed.args[0]?.toLowerCase();
      const todoNumber = parsed.args[1] ? Number(parsed.args[1]) : null;
      const participant = room.participants.find((item) => item.commandName === roleArg);

      if (!participant) {
        return { ok: false, message: `Unknown participant '${roleArg ?? ""}'.` };
      }

      let todo = null;
      if (todoNumber !== null && Number.isFinite(todoNumber)) {
        todo = project.todoItems.find((item) => item.number === todoNumber) ?? null;
        if (!todo) {
          return { ok: false, message: `TODO #${todoNumber} was not found.` };
        }
        if (todo.status === TodoStatus.done) {
          return { ok: false, message: `TODO #${todoNumber} is already done.` };
        }
      }

      if (todo) {
        await prisma.todoItem.update({
          where: { id: todo.id },
          data: { status: TodoStatus.in_progress }
        });
      }

      const run = await prisma.run.create({
        data: {
          projectId: project.id,
          roomId: room.id,
          participantId: participant.id,
          todoItemId: todo?.id,
          prompt: todo
            ? `Work TODO #${todo.number}: ${todo.title}. ${todo.task}`
            : `Pick up the next relevant task in ${room.name}.`,
          status: RunStatus.queued
        }
      });

      const summary = `Queued ${participant.displayName}${todo ? ` for TODO #${todo.number}` : ""}.`;

      await createMessage({
        projectId: project.id,
        roomId: room.id,
        kind: MessageKind.system,
        content: summary,
        userId: actor.id,
        participantId: participant.id,
        runId: run.id
      });

      return { ok: true, message: summary };
    }

    case "handoff": {
      const latestRun = project.runs[0] ?? null;
      const reviewer = room.participants.find((item) => item.role === ParticipantRole.reviewer_agent) ?? null;
      const summary = parsed.args.join(" ") || "Implementation pass complete and ready for review.";

      if (latestRun) {
        await prisma.run.update({
          where: { id: latestRun.id },
          data: {
            status: latestRun.status === RunStatus.failed ? RunStatus.blocked : RunStatus.needs_review,
            summary
          }
        });
      }

      const approval = await prisma.approvalRequest.create({
        data: {
          projectId: project.id,
          roomId: room.id,
          runId: latestRun?.id,
          todoItemId: latestRun?.todoItemId,
          reviewerParticipantId: reviewer?.id,
          summary,
          nextActions: "Reviewer should inspect the latest run, approve or request changes, then merge and clean up the branch when ready."
        }
      });

      await createMessage({
        projectId: project.id,
        roomId: room.id,
        kind: MessageKind.approval,
        content: `Approval requested: ${summary}`,
        userId: actor.id,
        approvalRequestId: approval.id,
        runId: latestRun?.id
      });

      return { ok: true, message: "Handoff recorded and approval requested." };
    }

    case "merge": {
      const prNumber = parsePositiveInteger(parsed.args[0]);
      if (!prNumber) {
        return { ok: false, message: "Usage: /merge <pr-number> [branch-name]." };
      }

      const latestApproval = project.approvals[0] ?? null;
      const workspace = project.workspaces[0] ?? null;
      if (!workspace?.repoPath) {
        return { ok: false, message: "Workspace repository path is not configured." };
      }

      try {
        const outcome = await mergeApprovedPullRequest(
          {
            approval: latestApproval,
            repoPath: workspace.repoPath,
            prNumber,
            branchName: parsed.args[1]
          },
          {
            persistApprovalRepoTarget: updateApprovalRepoTarget
          }
        );

        await createMessage({
          projectId: project.id,
          roomId: room.id,
          kind: MessageKind.system,
          content: outcome.summary,
          userId: actor.id,
          approvalRequestId: latestApproval?.id
        });

        return { ok: true, message: outcome.summary };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Merge failed.";

        await createMessage({
          projectId: project.id,
          roomId: room.id,
          kind: MessageKind.system,
          content: `Merge failed: ${message}`,
          userId: actor.id,
          approvalRequestId: latestApproval?.id
        });

        return { ok: false, message };
      }
    }

    case "cleanup": {
      const branchName = parsed.args[0]?.trim();
      if (!branchName) {
        return { ok: false, message: "Usage: /cleanup <branch-name>." };
      }

      const latestApproval = project.approvals[0] ?? null;
      let cleanupInput: { branchName: string };

      try {
        cleanupInput = resolveCleanupApprovalBinding(latestApproval, { branchName });
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : "Cleanup failed."
        };
      }

      const workspace = project.workspaces[0] ?? null;
      if (!workspace?.repoPath) {
        return { ok: false, message: "Workspace repository path is not configured." };
      }

      try {
        const outcome = await cleanupBranch({
          repoPath: workspace.repoPath,
          branchName: cleanupInput.branchName
        });

        await createMessage({
          projectId: project.id,
          roomId: room.id,
          kind: MessageKind.system,
          content: outcome.summary,
          userId: actor.id,
          approvalRequestId: latestApproval?.id
        });

        return { ok: true, message: outcome.summary };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Cleanup failed.";

        await createMessage({
          projectId: project.id,
          roomId: room.id,
          kind: MessageKind.system,
          content: `Cleanup failed: ${message}`,
          userId: actor.id,
          approvalRequestId: latestApproval?.id
        });

        return { ok: false, message };
      }
    }

    case "approve":
    case "changes": {
      const action = parsed.name;
      const candidateId = parsed.args[0];
      const note = parsed.args.length > 1 ? parsed.args.slice(1).join(" ") : parsed.args.join(" ");
      const resolutionNote = note.trim();

      if (action === "changes" && resolutionNote.length === 0) {
        return {
          ok: false,
          message: "Usage: /changes <note describing the requested next actions>."
        };
      }

      const approval = candidateId
        ? await prisma.approvalRequest.findUnique({ where: { id: candidateId } })
        : await prisma.approvalRequest.findFirst({
            where: { projectId: project.id, status: ApprovalStatus.pending },
            orderBy: { createdAt: "desc" }
          });

      if (!approval) {
        return { ok: false, message: "No pending approval request found." };
      }

      const resolution = await resolveApprovalRequest({
        approvalRequestId: approval.id,
        projectId: project.id,
        action,
        note: resolutionNote
      });

      if (!resolution) {
        return { ok: false, message: "No pending approval request found." };
      }

      await createMessage({
        projectId: project.id,
        roomId: room.id,
        kind: MessageKind.approval,
        content: resolution.messageContent,
        userId: actor.id,
        approvalRequestId: resolution.approvalId,
        runId: resolution.runId ?? undefined
      });

      return {
        ok: true,
        message: resolution.resultMessage
      };
    }

    default:
      return { ok: false, message: `Unsupported command '/${parsed.name}'.` };
  }
}
