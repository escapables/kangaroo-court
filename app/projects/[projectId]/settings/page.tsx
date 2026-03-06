import { notFound } from "next/navigation";

import { getRequiredSession } from "@/lib/server/get-required-session";
import { getProjectSnapshot } from "@/lib/server/project-snapshot";

export default async function ProjectSettingsPage({ params }: { params: Promise<{ projectId: string }> }) {
  await getRequiredSession();
  const { projectId } = await params;
  const snapshot = await getProjectSnapshot(projectId);

  if (!snapshot) {
    notFound();
  }

  return (
    <div style={{ padding: 32 }}>
      <div className="panel" style={{ maxWidth: 860, margin: "0 auto", padding: 24 }}>
        <div className="stack">
          <div>
            <p className="section-title">Settings</p>
            <h1 style={{ margin: 0 }}>{snapshot.project.name}</h1>
            <p className="meta">Runtime settings are scaffolded as read-only state in v0.1.</p>
          </div>
          <div className="timeline-item">
            <strong>Workspace root</strong>
            <div className="meta">{snapshot.workspace?.rootPath ?? "Not configured"}</div>
          </div>
          <div className="timeline-item">
            <strong>Repository path</strong>
            <div className="meta">{snapshot.workspace?.repoPath ?? "Not configured"}</div>
          </div>
          <div className="timeline-item">
            <strong>Codex CLI</strong>
            <div className="meta">{snapshot.workspace?.codexCliPath ?? "Dry-run only"}</div>
          </div>
          <div className="timeline-item">
            <strong>Claude CLI</strong>
            <div className="meta">{snapshot.workspace?.claudeCliPath ?? "Dry-run only"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

