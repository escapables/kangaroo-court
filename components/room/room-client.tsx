"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ReviewSidebar } from "@/components/room/review-sidebar";
import { TaskVisibility } from "@/components/room/task-visibility";
import { applyOptimisticApproval } from "@/lib/room/review-state";
import type { ProjectSnapshot } from "@/lib/types";

type ApprovalActionInput = {
  approvalRequestId: string;
  action: "approve" | "changes";
  note: string;
};

type RepoActionDraft = {
  cleanupBranchName: string;
  mergeBranchName: string;
  prNumber: string;
};

async function readJson(response: Response) {
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "Request failed.");
  }
  return payload;
}

export function RoomClient({
  projectSlug,
  initialSnapshot,
  currentUserEmail
}: {
  projectSlug: string;
  initialSnapshot: ProjectSnapshot;
  currentUserEmail: string;
}) {
  const queryClient = useQueryClient();
  const snapshotQueryKey = ["project-snapshot", projectSlug] as const;
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({});
  const [repoActionDraft, setRepoActionDraft] = useState<RepoActionDraft>({
    cleanupBranchName: "",
    mergeBranchName: "",
    prNumber: ""
  });

  const query = useQuery<ProjectSnapshot>({
    queryKey: snapshotQueryKey,
    queryFn: async () => {
      const response = await fetch(`/api/projects/${projectSlug}/snapshot`, { cache: "no-store" });
      return readJson(response);
    },
    initialData: initialSnapshot,
    refetchInterval: 3000
  });

  async function submitRoomText(value: string) {
    const isCommand = value.trim().startsWith("/");
    const response = await fetch(`/api/projects/${projectSlug}/${isCommand ? "commands" : "messages"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: value })
    });

    return readJson(response);
  }

  const postMutation = useMutation({
    mutationFn: submitRoomText,
    onMutate: () => {
      setError(null);
    },
    onSuccess: async () => {
      setText("");
      await queryClient.invalidateQueries({ queryKey: snapshotQueryKey });
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    }
  });

  const approvalMutation = useMutation({
    mutationFn: async (input: ApprovalActionInput) => {
      const response = await fetch(`/api/projects/${projectSlug}/approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input)
      });
      return readJson(response);
    },
    onMutate: async (input) => {
      setError(null);
      await queryClient.cancelQueries({ queryKey: snapshotQueryKey });

      const previousSnapshot = queryClient.getQueryData<ProjectSnapshot>(snapshotQueryKey);
      if (previousSnapshot) {
        queryClient.setQueryData(snapshotQueryKey, applyOptimisticApproval(previousSnapshot, input));
      }

      return { previousSnapshot };
    },
    onSuccess: async (_data, input) => {
      setApprovalNotes((current) => {
        const next = { ...current };
        delete next[input.approvalRequestId];
        return next;
      });
    },
    onError: (mutationError: Error, _input, context) => {
      if (context?.previousSnapshot) {
        queryClient.setQueryData(snapshotQueryKey, context.previousSnapshot);
      }
      setError(mutationError.message);
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: snapshotQueryKey });
    }
  });

  const repoActionMutation = useMutation({
    mutationFn: submitRoomText,
    onMutate: () => {
      setError(null);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: snapshotQueryKey });
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    }
  });

  const snapshot = query.data ?? initialSnapshot;

  async function handleMerge() {
    const prNumber = repoActionDraft.prNumber.trim();
    const branchName = repoActionDraft.mergeBranchName.trim();
    if (!prNumber) {
      return;
    }

    const command = branchName ? `/merge ${prNumber} ${branchName}` : `/merge ${prNumber}`;

    try {
      await repoActionMutation.mutateAsync(command);
      setRepoActionDraft((current) => ({
        ...current,
        prNumber: "",
        mergeBranchName: ""
      }));
    } catch {
      // Error state is handled by the mutation.
    }
  }

  async function handleCleanup() {
    const branchName = repoActionDraft.cleanupBranchName.trim();
    if (!branchName) {
      return;
    }

    try {
      await repoActionMutation.mutateAsync(`/cleanup ${branchName}`);
      setRepoActionDraft((current) => ({
        ...current,
        cleanupBranchName: ""
      }));
    } catch {
      // Error state is handled by the mutation.
    }
  }

  return (
    <div className="shell">
      <aside className="panel sidebar stack">
        <div>
          <p className="section-title">Project</p>
          <h1 style={{ margin: 0 }}>{snapshot.project.name}</h1>
          <p className="meta">{snapshot.project.description ?? "Template-derived workflow room"}</p>
        </div>
        <div className="stack">
          <div className="row between">
            <span className="badge">Open TODOs: {snapshot.counts.openTodos}</span>
            <span className="badge">Runs: {snapshot.counts.activeRuns}</span>
          </div>
          <div className="row between">
            <span className="badge">Approvals: {snapshot.counts.pendingApprovals}</span>
            <span className="badge">Milestones done: {snapshot.counts.completedMilestones}</span>
          </div>
        </div>
        <div>
          <p className="section-title">Participants</p>
          <div className="stack">
            {snapshot.room?.participants.map((participant) => (
              <div className="timeline-item" key={participant.id}>
                <div className="row between">
                  <strong>{participant.displayName}</strong>
                  <span className="badge">/{participant.commandName}</span>
                </div>
                <div className="meta">{participant.role}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="section-title">Milestones</p>
          <div className="stack">
            {snapshot.milestones.map((milestone) => (
              <div className="timeline-item" key={milestone.id}>
                <div className="row between">
                  <strong>
                    {milestone.version} {milestone.title}
                  </strong>
                  <span className="badge">{milestone.status}</span>
                </div>
                <div className="meta">{milestone.result}</div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="panel center">
        <div className="header">
          <div className="row between">
            <div>
              <p className="section-title">Room</p>
              <h2 style={{ margin: 0 }}>{snapshot.room?.name ?? "Missing room"}</h2>
            </div>
            <div className="meta">Signed in as {currentUserEmail}</div>
          </div>
          <p className="meta">
            Commands: `/pickup`, `/receive coding_agent 1`, `/handoff`, `/approve`, `/changes`, `/merge 123 branch-name`, `/cleanup branch-name`
          </p>
        </div>
        <div className="timeline">
          {snapshot.room?.messages.map((message) => (
            <article className={`timeline-item ${message.kind}`} key={message.id}>
              <div className="row between">
                <strong>
                  {message.participant?.displayName ?? message.user?.name ?? message.user?.email ?? "System"}
                </strong>
                <span className="meta">{new Date(message.createdAt).toLocaleString()}</span>
              </div>
              <div style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{message.content}</div>
              <div className="meta" style={{ marginTop: 8 }}>
                {message.kind}
                {message.run ? ` | run ${message.run.status}` : ""}
                {message.approvalRequest ? ` | approval ${message.approvalRequest.status}` : ""}
              </div>
            </article>
          ))}
        </div>
        <div className="composer stack">
          <textarea
            className="textarea"
            placeholder="Write a message or slash command"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="row between">
            <span className="meta">Polling every 3 seconds for room and run updates.</span>
            <button
              className="button"
              disabled={!text.trim() || postMutation.isPending}
              onClick={() => postMutation.mutate(text)}
              type="button"
            >
              {postMutation.isPending ? "Sending..." : "Send"}
            </button>
          </div>
          {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
        </div>
      </main>

      <aside className="panel rightbar stack">
        <TaskVisibility snapshot={snapshot} />

        <ReviewSidebar
          approvalNotes={approvalNotes}
          approvalPending={approvalMutation.isPending}
          onApprovalAction={(input) => approvalMutation.mutate(input)}
          onApprovalNoteChange={(approvalRequestId, value) => {
            setApprovalNotes((current) => ({
              ...current,
              [approvalRequestId]: value
            }));
          }}
          onCleanup={handleCleanup}
          onMerge={handleMerge}
          onRepoActionDraftChange={(field, value) => {
            setRepoActionDraft((current) => ({
              ...current,
              [field]: value
            }));
          }}
          repoActionDraft={repoActionDraft}
          repoActionPending={repoActionMutation.isPending}
          snapshot={snapshot}
        />
      </aside>
    </div>
  );
}
