import { ApprovalStatus, RunStatus, TodoStatus } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";

export type ResolveApprovalAction = "approve" | "changes";

type ResolveApprovalInput = {
  approvalRequestId: string;
  projectId: string;
  action: ResolveApprovalAction;
  note?: string;
};

type ResolveApprovalResult = {
  approvalId: string;
  approved: boolean;
  messageContent: string;
  resultMessage: string;
  runId: string | null;
};

export function getApprovalResolutionMessage(input: { approved: boolean; note?: string }) {
  const detail = input.note?.trim();

  if (input.approved) {
    return detail ? `Approval granted. ${detail}` : "Approval granted.";
  }

  return detail ? `Changes requested. ${detail}` : "Changes requested.";
}

export async function resolveApprovalRequest(input: ResolveApprovalInput): Promise<ResolveApprovalResult | null> {
  const note = input.note?.trim() ?? "";
  const approved = input.action === "approve";

  return prisma.$transaction(async (tx) => {
    const approval = await tx.approvalRequest.findFirst({
      where: {
        id: input.approvalRequestId,
        projectId: input.projectId,
        status: ApprovalStatus.pending
      }
    });

    if (!approval) {
      return null;
    }

    await tx.approvalRequest.update({
      where: { id: approval.id },
      data: {
        status: approved ? ApprovalStatus.approved : ApprovalStatus.changes_requested,
        resolutionNote: note || null,
        nextActions: !approved && note ? note : approval.nextActions,
        resolvedAt: new Date()
      }
    });

    if (approval.runId) {
      await tx.run.update({
        where: { id: approval.runId },
        data: { status: approved ? RunStatus.completed : RunStatus.blocked }
      });
    }

    if (approval.todoItemId) {
      await tx.todoItem.update({
        where: { id: approval.todoItemId },
        data: { status: approved ? TodoStatus.done : TodoStatus.open }
      });
    }

    return {
      approvalId: approval.id,
      approved,
      messageContent: getApprovalResolutionMessage({ approved, note }),
      resultMessage: approved ? "Approval granted." : "Changes requested recorded.",
      runId: approval.runId
    };
  });
}
