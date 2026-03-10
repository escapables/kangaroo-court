export type SnapshotMessage = {
  id: string;
  kind: "user" | "agent" | "system" | "command" | "log" | "approval";
  content: string;
  createdAt: string;
  user?: { email: string; name: string | null } | null;
  participant?: { displayName: string; commandName: string } | null;
  run?: { id: string; status: string } | null;
  approvalRequest?: { id: string; status: string } | null;
};

export type SnapshotTodo = {
  id: string;
  number: number;
  title: string;
  task: string;
  scope: string;
  doneWhen: string;
  status: string;
  milestone?: { version: string; title: string } | null;
};

export type SnapshotApproval = {
  id: string;
  status: string;
  summary: string;
  nextActions: string;
  resolutionNote: string | null;
  repoPrNumber: number | null;
  repoBranchName: string | null;
  createdAt: string;
  todoItem?: { number: number; title: string } | null;
  run?: { id: string; status: string } | null;
  reviewerParticipant?: { displayName: string } | null;
};

export type SnapshotRun = {
  id: string;
  status: string;
  prompt: string;
  summary: string | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  participant: { displayName: string; commandName: string };
  todoItem?: { number: number; title: string } | null;
  artifacts: Array<{ id: string; label: string; kind: string; value: string }>;
};

export type ProjectSnapshot = {
  project: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
  };
  workspace: {
    id: string;
    name: string;
    rootPath: string;
    repoPath: string;
    codexCliPath: string | null;
    claudeCliPath: string | null;
    dryRunMode: boolean;
    liveRunsEnabled: boolean;
  } | null;
  room: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    participants: Array<{
      id: string;
      displayName: string;
      commandName: string;
      role: string;
      enabled: boolean;
    }>;
    messages: SnapshotMessage[];
    runs: SnapshotRun[];
    approvals: SnapshotApproval[];
  } | null;
  milestones: Array<{
    id: string;
    version: string;
    title: string;
    status: string;
    result: string;
    codingTips: string;
  }>;
  todoItems: SnapshotTodo[];
  counts: {
    openTodos: number;
    pendingApprovals: number;
    activeRuns: number;
    completedMilestones: number;
  };
};