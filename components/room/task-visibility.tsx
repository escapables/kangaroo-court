"use client";

import type { ProjectSnapshot } from "@/lib/types";
import { getRoomVisibilityState } from "@/lib/room/visibility-state";

export function TaskVisibility({ snapshot }: { snapshot: ProjectSnapshot }) {
  const visibility = getRoomVisibilityState(snapshot);

  return (
    <>
      <div>
        <p className="section-title">Current Focus</p>
        <div className="timeline-item">
          {visibility.focusTask ? (
            <>
              <div className="row between">
                <strong>
                  #{visibility.focusTask.number} {visibility.focusTask.title}
                </strong>
                <span className="badge">{visibility.focusTask.status}</span>
              </div>
              {visibility.focusTask.milestoneLabel ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Milestone: {visibility.focusTask.milestoneLabel}
                </div>
              ) : null}
              <div className="meta" style={{ marginTop: 8 }}>
                Scope: {visibility.focusTask.scope}
              </div>
              <div style={{ marginTop: 8 }}>{visibility.focusTask.task}</div>
              {visibility.focusTask.latestRun ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Latest run: {visibility.focusTask.latestRun.status} by {visibility.focusTask.latestRun.participant.displayName}
                </div>
              ) : null}
              {visibility.focusTask.latestApproval ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Latest approval: {visibility.focusTask.latestApproval.status} - {visibility.focusTask.latestApproval.summary}
                </div>
              ) : null}
              <div className="meta" style={{ marginTop: 8 }}>
                Done when: {visibility.focusTask.doneWhen}
              </div>
            </>
          ) : (
            <div className="meta">No active TODOs. Recent execution is shown below.</div>
          )}
        </div>
      </div>

      <div>
        <p className="section-title">Task Queue</p>
        {visibility.taskCards.length ? (
          <div className="stack">
            {visibility.taskCards.map((task) => (
              <div className="timeline-item" key={task.id}>
                <div className="row between">
                  <strong>
                    #{task.number} {task.title}
                  </strong>
                  <span className="badge">{task.status}</span>
                </div>
                {task.milestoneLabel ? (
                  <div className="meta" style={{ marginTop: 8 }}>
                    {task.milestoneLabel}
                  </div>
                ) : null}
                <div className="meta" style={{ marginTop: 8 }}>
                  {task.task}
                </div>
                {task.latestRun ? (
                  <div className="meta" style={{ marginTop: 8 }}>
                    Run {task.latestRun.status}: {task.latestRun.summary ?? task.latestRun.prompt}
                  </div>
                ) : (
                  <div className="meta" style={{ marginTop: 8 }}>No run has been queued for this TODO yet.</div>
                )}
                {task.latestApproval ? (
                  <div className="meta" style={{ marginTop: 8 }}>
                    Approval {task.latestApproval.status}: {task.latestApproval.nextActions}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="timeline-item">
            <div className="meta">No open or in-progress TODOs.</div>
          </div>
        )}
      </div>

      <div>
        <p className="section-title">Latest Execution</p>
        <div className="timeline-item">
          {visibility.latestExecution ? (
            <>
              <div className="row between">
                <strong>{visibility.latestExecution.participantName}</strong>
                <span className="badge">{visibility.latestExecution.status}</span>
              </div>
              <div className="meta" style={{ marginTop: 8 }}>
                Agent: /{visibility.latestExecution.participantCommandName}
              </div>
              {visibility.latestExecution.todoLabel ? (
                <div className="meta" style={{ marginTop: 8 }}>{visibility.latestExecution.todoLabel}</div>
              ) : null}
              <div style={{ marginTop: 8 }}>{visibility.latestExecution.summary}</div>
              <div className="meta" style={{ marginTop: 8 }}>
                Started: {new Date(visibility.latestExecution.createdAt).toLocaleString()}
              </div>
              {visibility.latestExecution.endedAt ? (
                <div className="meta" style={{ marginTop: 8 }}>
                  Ended: {new Date(visibility.latestExecution.endedAt).toLocaleString()}
                </div>
              ) : null}
              <div className="meta" style={{ marginTop: 8 }}>
                {visibility.latestExecution.artifactLabels.length
                  ? `Artifacts: ${visibility.latestExecution.artifactLabels.join(", ")}`
                  : "Artifacts: none captured on the latest run."}
              </div>
            </>
          ) : (
            <div className="meta">No run history exists yet.</div>
          )}
        </div>
      </div>
    </>
  );
}