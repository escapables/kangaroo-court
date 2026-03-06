"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { ProjectSnapshot } from "@/lib/types";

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
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const query = useQuery<ProjectSnapshot>({
    queryKey: ["project-snapshot", projectSlug],
    queryFn: async () => {
      const response = await fetch(`/api/projects/${projectSlug}/snapshot`, { cache: "no-store" });
      return readJson(response);
    },
    initialData: initialSnapshot,
    refetchInterval: 3000
  });

  const postMutation = useMutation({
    mutationFn: async (value: string) => {
      const isCommand = value.trim().startsWith("/");
      const response = await fetch(`/api/projects/${projectSlug}/${isCommand ? "commands" : "messages"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value })
      });
      return readJson(response);
    },
    onSuccess: async () => {
      setText("");
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["project-snapshot", projectSlug] });
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    }
  });

  const approvalMutation = useMutation({
    mutationFn: async (input: { approvalRequestId: string; action: "approve" | "changes" }) => {
      const response = await fetch(`/api/projects/${projectSlug}/approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input)
      });
      return readJson(response);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["project-snapshot", projectSlug] });
    }
  });

  const snapshot = query.data;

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
        <div>
          <p className="section-title">Active TODOs</p>
          <div className="stack">
            {snapshot.todoItems.map((todo) => (
              <div className="timeline-item" key={todo.id}>
                <div className="row between">
                  <strong>
                    #{todo.number} {todo.title}
                  </strong>
                  <span className="badge">{todo.status}</span>
                </div>
                <div className="meta" style={{ marginTop: 8 }}>
                  {todo.task}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="section-title">Approvals</p>
          <div className="stack">
            {snapshot.room?.approvals.map((approval) => (
              <div className="timeline-item approval" key={approval.id}>
                <div className="row between">
                  <strong>{approval.summary}</strong>
                  <span className="badge">{approval.status}</span>
                </div>
                <div className="meta" style={{ marginTop: 8 }}>
                  {approval.nextActions}
                </div>
                {approval.status === "pending" ? (
                  <div className="row" style={{ marginTop: 12 }}>
                    <button
                      className="button secondary"
                      onClick={() => approvalMutation.mutate({ approvalRequestId: approval.id, action: "approve" })}
                      type="button"
                    >
                      Approve
                    </button>
                    <button
                      className="button danger"
                      onClick={() => approvalMutation.mutate({ approvalRequestId: approval.id, action: "changes" })}
                      type="button"
                    >
                      Request changes
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="section-title">Reviewer Repo Actions</p>
          <div className="timeline-item">
            <div className="meta">Repository: {snapshot.workspace?.repoPath ?? "Not configured"}</div>
            <div className="meta" style={{ marginTop: 8 }}>
              Use `/merge 123 branch-name` after approval to merge a pull request and prune its branch.
            </div>
            <div className="meta" style={{ marginTop: 8 }}>
              Use `/cleanup branch-name` to remove an already merged branch from the workspace and remote.
            </div>
          </div>
        </div>
        <div>
          <p className="section-title">Recent Runs</p>
          <div className="stack">
            {snapshot.room?.runs.map((run) => (
              <div className="timeline-item" key={run.id}>
                <div className="row between">
                  <strong>{run.participant.displayName}</strong>
                  <span className="badge">{run.status}</span>
                </div>
                <div className="meta" style={{ marginTop: 8 }}>
                  {run.todoItem ? `TODO #${run.todoItem.number} ${run.todoItem.title}` : "Unassigned run"}
                </div>
                <div style={{ marginTop: 8 }}>{run.summary ?? run.prompt}</div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
