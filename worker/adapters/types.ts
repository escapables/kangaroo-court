import type { Participant, Run, TodoItem, Workspace } from "@prisma/client";

export type AdapterInput = {
  run: Run;
  participant: Participant;
  todoItem: TodoItem | null;
  workspace: Workspace | null;
};

export type AdapterResult = {
  summary: string;
  logs: string[];
  artifacts?: Array<{ label: string; kind: string; value: string }>;
  status: "completed" | "failed";
};

export interface AgentAdapter {
  execute(input: AdapterInput): Promise<AdapterResult>;
}

