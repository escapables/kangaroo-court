import type { AdapterInput, AgentAdapter, AdapterResult } from "@/worker/adapters/types";

export class DryRunAdapter implements AgentAdapter {
  async execute(input: AdapterInput): Promise<AdapterResult> {
    const logs = [
      `dry-run start for ${input.participant.displayName}`,
      `prompt: ${input.run.prompt}`,
      input.todoItem
        ? `attached todo: #${input.todoItem.number} ${input.todoItem.title}`
        : "no todo attached",
      input.workspace
        ? `workspace: ${input.workspace.repoPath}`
        : "workspace unavailable",
      "dry-run complete"
    ];

    return {
      summary: `Dry-run finished for ${input.participant.displayName}.`,
      logs,
      artifacts: [
        {
          label: "dry-run-summary",
          kind: "text",
          value: logs.join("\n")
        }
      ],
      status: "completed"
    };
  }
}

