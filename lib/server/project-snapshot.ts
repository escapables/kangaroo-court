import { ApprovalStatus, MilestoneStatus, RunStatus, TodoStatus } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";

export async function getProjectSnapshot(projectSlug: string) {
  const project = await prisma.project.findUnique({
    where: { slug: projectSlug },
    include: {
      workspaces: true,
      milestones: {
        orderBy: [{ sortOrder: "asc" }]
      },
      todoItems: {
        orderBy: [{ number: "asc" }],
        include: {
          milestone: true
        }
      },
      rooms: {
        include: {
          participants: {
            orderBy: [{ createdAt: "asc" }]
          },
          messages: {
            orderBy: [{ createdAt: "asc" }],
            take: 120,
            include: {
              user: true,
              participant: true,
              run: true,
              approvalRequest: true
            }
          },
          runs: {
            orderBy: [{ createdAt: "desc" }],
            take: 20,
            include: {
              participant: true,
              todoItem: true,
              artifacts: true
            }
          },
          approvals: {
            orderBy: [{ createdAt: "desc" }],
            take: 20,
            include: {
              todoItem: true,
              reviewerParticipant: true,
              run: true
            }
          }
        }
      }
    }
  });

  if (!project) {
    return null;
  }

  const room = project.rooms[0] ?? null;

  const counts = {
    openTodos: project.todoItems.filter((todo) => todo.status !== TodoStatus.done).length,
    pendingApprovals: room?.approvals.filter((approval) => approval.status === ApprovalStatus.pending).length ?? 0,
    activeRuns:
      room?.runs.filter(
        (run) =>
          run.status === RunStatus.queued ||
          run.status === RunStatus.running ||
          run.status === RunStatus.needs_review
      ).length ?? 0,
    completedMilestones:
      project.milestones.filter((milestone) => milestone.status === MilestoneStatus.DONE).length
  };

  return {
    project: {
      id: project.id,
      slug: project.slug,
      name: project.name,
      description: project.description,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt
    },
    workspace: project.workspaces[0] ?? null,
    room,
    milestones: project.milestones,
    todoItems: project.todoItems,
    counts
  };
}

