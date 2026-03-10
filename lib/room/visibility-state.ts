import type { ProjectSnapshot, SnapshotApproval, SnapshotRun, SnapshotTodo } from "@/lib/types";

type TaskVisibilityCard = {
  id: string;
  number: number;
  title: string;
  status: string;
  task: string;
  scope: string;
  doneWhen: string;
  milestoneLabel: string | null;
  latestRun: SnapshotRun | null;
  latestApproval: SnapshotApproval | null;
};

type LatestExecutionCard = {
  id: string;
  status: string;
  summary: string;
  participantName: string;
  participantCommandName: string;
  todoLabel: string | null;
  createdAt: string;
  endedAt: string | null;
  artifactLabels: string[];
};

export type RoomVisibilityState = {
  focusTask: TaskVisibilityCard | null;
  latestExecution: LatestExecutionCard | null;
  taskCards: TaskVisibilityCard[];
};

function getTodoPriority(status: string) {
  if (status === "in_progress") {
    return 0;
  }

  if (status === "open") {
    return 1;
  }

  if (status === "done") {
    return 2;
  }

  return 3;
}

function getTodoRun(snapshot: ProjectSnapshot, todo: SnapshotTodo) {
  return snapshot.room?.runs.find((run) => run.todoItem?.number === todo.number) ?? null;
}

function getTodoApproval(snapshot: ProjectSnapshot, todo: SnapshotTodo) {
  return snapshot.room?.approvals.find((approval) => approval.todoItem?.number === todo.number) ?? null;
}

function getTaskCards(snapshot: ProjectSnapshot) {
  return snapshot.todoItems
    .filter((todo) => todo.status !== "done")
    .sort((left, right) => {
      const statusDelta = getTodoPriority(left.status) - getTodoPriority(right.status);
      if (statusDelta !== 0) {
        return statusDelta;
      }

      return left.number - right.number;
    })
    .map((todo) => ({
      id: todo.id,
      number: todo.number,
      title: todo.title,
      status: todo.status,
      task: todo.task,
      scope: todo.scope,
      doneWhen: todo.doneWhen,
      milestoneLabel: todo.milestone ? `${todo.milestone.version} ${todo.milestone.title}` : null,
      latestRun: getTodoRun(snapshot, todo),
      latestApproval: getTodoApproval(snapshot, todo)
    }));
}

function getFocusTask(taskCards: TaskVisibilityCard[], snapshot: ProjectSnapshot) {
  if (taskCards.length > 0) {
    return taskCards[0];
  }

  const latestRunTodoNumber = snapshot.room?.runs[0]?.todoItem?.number ?? null;
  if (latestRunTodoNumber === null) {
    return null;
  }

  const todo = snapshot.todoItems.find((item) => item.number === latestRunTodoNumber);
  if (!todo) {
    return null;
  }

  return {
    id: todo.id,
    number: todo.number,
    title: todo.title,
    status: todo.status,
    task: todo.task,
    scope: todo.scope,
    doneWhen: todo.doneWhen,
    milestoneLabel: todo.milestone ? `${todo.milestone.version} ${todo.milestone.title}` : null,
    latestRun: getTodoRun(snapshot, todo),
    latestApproval: getTodoApproval(snapshot, todo)
  };
}

function getLatestExecution(snapshot: ProjectSnapshot): LatestExecutionCard | null {
  const run = snapshot.room?.runs[0] ?? null;
  if (!run) {
    return null;
  }

  return {
    id: run.id,
    status: run.status,
    summary: run.summary ?? run.prompt,
    participantName: run.participant.displayName,
    participantCommandName: run.participant.commandName,
    todoLabel: run.todoItem ? `TODO #${run.todoItem.number} ${run.todoItem.title}` : null,
    createdAt: run.createdAt,
    endedAt: run.endedAt,
    artifactLabels: run.artifacts.map((artifact) => artifact.label)
  };
}

export function getRoomVisibilityState(snapshot: ProjectSnapshot): RoomVisibilityState {
  const taskCards = getTaskCards(snapshot);

  return {
    focusTask: getFocusTask(taskCards, snapshot),
    latestExecution: getLatestExecution(snapshot),
    taskCards
  };
}