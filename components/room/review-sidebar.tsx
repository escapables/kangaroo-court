"use client";

import type { ProjectSnapshot } from "@/lib/types";
import { getLatestApproval, getLinkedApprovalRun, getReviewerRepoActionState } from "@/lib/room/review-state";

type ReviewSidebarProps = {
  approvalNotes: Record<string, string>;
  approvalPending: boolean;
  onApprovalAction: (input: { approvalRequestId: string; action: "approve" | "changes"; note: string }) => void;
  onApprovalNoteChange: (approvalRequestId: string, value: string) => void;
  onCleanup: () => void;
  onMerge: () => void;
  repoActionDraft: {
    cleanupBranchName: string;
    mergeBranchName: string;
    prNumber: string;
  };
  onRepoActionDraftChange: (field: "cleanupBranchName" | "mergeBranchName" | "prNumber", value: string) => void;
  repoActionPending: boolean;
  snapshot: ProjectSnapshot;
};

function renderRepoTarget(prNumber: number | null, branchName: string | null) {
  if (prNumber && branchName) {
    return `PR #${prNumber} on ${branchName}`;
  }

  if (prNumber) {
    return `PR #${prNumber}`;
  }

  if (branchName) {
    return branchName;
  }

  return null;
}

export function ReviewSidebar({
  approvalNotes,
  approvalPending,
  onApprovalAction,
  onApprovalNoteChange,
  onCleanup,
  onMerge,
  onRepoActionDraftChange,
  repoActionDraft,
  repoActionPending,
  snapshot
}: ReviewSidebarProps) {
  const latestApproval = getLatestApproval(snapshot);
  const latestRun = getLinkedApprovalRun(snapshot, latestApproval);
  const repoActionState = getReviewerRepoActionState(snapshot);
  const recordedTarget = renderRepoTarget(repoActionState.recordedPrNumber, repoActionState.recordedBranchName);

  return (
    <>
      <div>
        <p className="section-title">Latest Review</p>
        <div className="timeline-item approval">
          {latestApproval ? (
            <>
              <div className="row between">
                <strong>{latestApproval.summary}</strong>
                <span className="badge">{latestApproval.status}</span>
              </div>
              {latestApproval.todoItem ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  TODO #{latestApproval.todoItem.number} {latestApproval.todoItem.title}
                </div>
              ) : null}
              {latestRun ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Run {latestRun.status}: {latestRun.summary ?? latestRun.prompt}
                </div>
              ) : null}
              <div className="meta" style={{ marginTop: 8 }}>
                Next actions: {latestApproval.nextActions}
              </div>
              {recordedTarget ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Recorded repo target: {recordedTarget}
                </div>
              ) : null}
              {latestApproval.resolutionNote ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Resolution note: {latestApproval.resolutionNote}
                </div>
              ) : null}
            </>
          ) : (
            <div className="meta">No review request exists yet.</div>
          )}
        </div>
      </div>

      <div>
        <p className="section-title">Approvals</p>
        {snapshot.room?.approvals.length ? (
          <div className="stack">
            {snapshot.room.approvals.map((approval) => {
              const note = approvalNotes[approval.id] ?? "";
              const approvalRepoTarget = renderRepoTarget(approval.repoPrNumber, approval.repoBranchName);

              return (
                <div className="timeline-item approval" key={approval.id}>
                  <div className="row between">
                    <strong>{approval.summary}</strong>
                    <span className="badge">{approval.status}</span>
                  </div>
                  {approval.todoItem ? (
                    <div className="meta" style={{ marginTop: 8 }}>
                      TODO #{approval.todoItem.number} {approval.todoItem.title}
                    </div>
                  ) : null}
                  <div className="meta" style={{ marginTop: 8 }}>
                    {approval.nextActions}
                  </div>
                  {approvalRepoTarget ? (
                    <div className="meta" style={{ marginTop: 8 }}>
                      Recorded repo target: {approvalRepoTarget}
                    </div>
                  ) : null}
                  {approval.resolutionNote ? (
                    <div className="meta" style={{ marginTop: 8 }}>
                      Resolution note: {approval.resolutionNote}
                    </div>
                  ) : null}
                  {approval.status === "pending" ? (
                    <>
                      <label className="stack" htmlFor={`approval-note-${approval.id}`} style={{ marginTop: 12 }}>
                        <span className="section-title">Reviewer note</span>
                        <textarea
                          id={`approval-note-${approval.id}`}
                          className="textarea"
                          onChange={(event) => onApprovalNoteChange(approval.id, event.target.value)}
                          placeholder="Describe the requested next actions or approval context"
                          value={note}
                        />
                      </label>
                      <div className="row" style={{ marginTop: 12 }}>
                        <button
                          className="button secondary"
                          disabled={approvalPending}
                          onClick={() =>
                            onApprovalAction({
                              approvalRequestId: approval.id,
                              action: "approve",
                              note
                            })
                          }
                          type="button"
                        >
                          Approve
                        </button>
                        <button
                          className="button danger"
                          disabled={approvalPending || note.trim().length === 0}
                          onClick={() =>
                            onApprovalAction({
                              approvalRequestId: approval.id,
                              action: "changes",
                              note
                            })
                          }
                          type="button"
                        >
                          Request changes
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="timeline-item">
            <div className="meta">No approval history yet.</div>
          </div>
        )}
      </div>

      <div>
        <p className="section-title">Reviewer Repo Actions</p>
        <div className="timeline-item">
          <div className="meta">Repository: {snapshot.workspace?.repoPath ?? "Not configured"}</div>
          {repoActionState.latestApproval ? (
            <div className="meta" style={{ marginTop: 8 }}>
              Latest approval: {repoActionState.latestApproval.summary} ({repoActionState.latestApproval.status})
            </div>
          ) : null}
          {repoActionState.linkedRun ? (
            <div className="meta" style={{ marginTop: 8 }}>
              Linked run: {repoActionState.linkedRun.status}
            </div>
          ) : null}
          {recordedTarget ? (
            <div className="meta" style={{ marginTop: 8 }}>
              Recorded repo target: {recordedTarget}
            </div>
          ) : null}
          {repoActionState.reason ? (
            <div className="meta" style={{ marginTop: 8 }}>{repoActionState.reason}</div>
          ) : (
            <div className="meta" style={{ marginTop: 8 }}>
              Reviewer actions are bound to the latest approved handoff.
            </div>
          )}

          <label className="stack" htmlFor="merge-pr-number" style={{ marginTop: 12 }}>
            <span className="section-title">Merge approved pull request</span>
            <input
              id="merge-pr-number"
              className="input"
              onChange={(event) => onRepoActionDraftChange("prNumber", event.target.value)}
              placeholder={repoActionState.recordedPrNumber ? `PR #${repoActionState.recordedPrNumber}` : "PR number"}
              value={repoActionDraft.prNumber}
            />
          </label>
          <input
            className="input"
            onChange={(event) => onRepoActionDraftChange("mergeBranchName", event.target.value)}
            placeholder={repoActionState.recordedBranchName ?? "Branch name (optional)"}
            style={{ marginTop: 8 }}
            value={repoActionDraft.mergeBranchName}
          />
          <button
            className="button secondary"
            disabled={!repoActionState.canMerge || !repoActionDraft.prNumber.trim() || repoActionPending}
            onClick={onMerge}
            style={{ marginTop: 12 }}
            type="button"
          >
            Merge PR
          </button>

          <label className="stack" htmlFor="cleanup-branch-name" style={{ marginTop: 16 }}>
            <span className="section-title">Clean up branch</span>
            <input
              id="cleanup-branch-name"
              className="input"
              onChange={(event) => onRepoActionDraftChange("cleanupBranchName", event.target.value)}
              placeholder={repoActionState.recordedBranchName ?? "Branch name"}
              value={repoActionDraft.cleanupBranchName}
            />
          </label>
          <button
            className="button secondary"
            disabled={!repoActionState.canCleanup || !repoActionDraft.cleanupBranchName.trim() || repoActionPending}
            onClick={onCleanup}
            style={{ marginTop: 12 }}
            type="button"
          >
            Clean up branch
          </button>
        </div>
      </div>
    </>
  );
}