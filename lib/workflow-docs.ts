import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export type WorkflowMilestoneSeed = {
  version: string;
  title: string;
  status: "DONE" | "NOT_DONE";
  result: string;
  codingTips: string;
  sortOrder: number;
};

export type WorkflowTodoSeed = {
  number: number;
  title: string;
  status: "done" | "open";
  task: string;
  scope: string;
  doneWhen: string;
  milestoneVersion: string | null;
};

type TodoFallbackDetail = Omit<WorkflowTodoSeed, "number" | "title" | "status">;

const TODO_FALLBACK_DETAILS: Record<number, TodoFallbackDetail> = {
  1: {
    task: "Bind reviewer approvals, changes requests, merge actions, and cleanup recovery to the same room workflow.",
    scope:
      "Persist reviewer decisions and next actions.\nKeep merge and cleanup actions bound to the approved handoff.\nPreserve repo-target state when cleanup must be retried.",
    doneWhen:
      "Reviewer decisions are durable, merge inputs stay bound to the approved handoff, and cleanup retries remain possible after partial success.",
    milestoneVersion: "v0.2"
  },
  2: {
    task: "Keep repository setup, workspace paths, and command execution behavior portable across Windows and Linux.",
    scope:
      "Normalize workspace paths from operator input.\nPrefer Node-based scripts over shell-specific automation.\nCover portability-sensitive behavior with tests.",
    doneWhen:
      "Local setup and workflow scripts behave consistently on Windows and Linux without shell-specific assumptions.",
    milestoneVersion: "v0.1"
  },
  3: {
    task: "Expose current work, latest execution status, and recent context without forcing operators to read the raw timeline.",
    scope:
      "Add derived focus and queue summaries for the right sidebar.\nShow latest execution summary and artifact context at a glance.\nValidate the derived room-state helpers with tests.",
    doneWhen:
      "The latest run, approval, and task states are obvious from the main room view.",
    milestoneVersion: "v0.2"
  },
  4: {
    task: "Hide unavailable auth providers and keep local sign-in paths obvious in development.",
    scope:
      "Only render configured login providers.\nKeep the local dev bypass visible when enabled.\nCover provider gating with component tests.",
    doneWhen:
      "Operators only see login actions that actually work in the current environment.",
    milestoneVersion: "v0.1"
  }
};

function normalizeLineEndings(content: string) {
  return content.replace(/\r\n/g, "\n");
}

function joinSections(current: string, next: string) {
  return current ? `${current}\n${next}` : next;
}

export function parsePrimaryTodoMilestones(content: string): WorkflowMilestoneSeed[] {
  const lines = normalizeLineEndings(content).split("\n");
  const milestones: WorkflowMilestoneSeed[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const match = /^## (DONE|NOT DONE) (v\d+\.\d+) (.+)$/.exec(lines[index]?.trim() ?? "");
    if (!match) {
      continue;
    }

    const [, rawStatus, version, title] = match;
    const rows: Array<{ result: string; codingTips: string }> = [];

    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const line = lines[cursor]?.trim() ?? "";
      if (line.startsWith("## ")) {
        break;
      }
      if (!line.startsWith("|")) {
        continue;
      }

      const cells = line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());

      if (cells.length !== 3 || cells[0] === "What" || /^-+$/.test(cells[0].replace(/\s+/g, ""))) {
        continue;
      }

      rows.push({
        result: cells[1],
        codingTips: cells[2]
      });
    }

    milestones.push({
      version,
      title,
      status: rawStatus === "DONE" ? "DONE" : "NOT_DONE",
      result: rows.map((row) => row.result).join(" "),
      codingTips: rows.map((row) => row.codingTips).join(" "),
      sortOrder: milestones.length + 1
    });
  }

  return milestones;
}

export function parseTodoItems(content: string): WorkflowTodoSeed[] {
  const lines = normalizeLineEndings(content).split("\n");
  const todos: WorkflowTodoSeed[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? "";
    const doneMatch = /^\/\/ ### DONE (\d+)\. (.+)$/.exec(line);
    if (doneMatch) {
      const number = Number(doneMatch[1]);
      const fallback = TODO_FALLBACK_DETAILS[number];
      if (!fallback) {
        continue;
      }

      todos.push({
        number,
        title: doneMatch[2].trim(),
        status: "done",
        ...fallback
      });
      continue;
    }

    const openMatch = /^### (\d+)\. (.+)$/.exec(line);
    if (!openMatch) {
      continue;
    }

    const number = Number(openMatch[1]);
    const fallback = TODO_FALLBACK_DETAILS[number] ?? {
      task: "Work the documented TODO.",
      scope: "See docs/TODO.md for scope details.",
      doneWhen: "The documented TODO is complete.",
      milestoneVersion: null
    };

    let task = "";
    let scope = "";
    let doneWhen = "";
    let activeSection: "task" | "scope" | "doneWhen" | null = null;

    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const nextLine = lines[cursor] ?? "";
      const trimmed = nextLine.trim();
      if (/^(### |\/\/ ### DONE )/.test(trimmed)) {
        break;
      }
      if (!trimmed) {
        continue;
      }

      if (trimmed.startsWith("Task:")) {
        activeSection = "task";
        task = trimmed.slice("Task:".length).trim();
        continue;
      }
      if (trimmed.startsWith("Scope:")) {
        activeSection = "scope";
        scope = trimmed.slice("Scope:".length).trim();
        continue;
      }
      if (trimmed.startsWith("Done when:")) {
        activeSection = "doneWhen";
        doneWhen = trimmed.slice("Done when:".length).trim();
        continue;
      }

      if (!activeSection) {
        continue;
      }

      if (activeSection === "task") {
        task = joinSections(task, trimmed.replace(/^- /, ""));
      }
      if (activeSection === "scope") {
        scope = joinSections(scope, trimmed.replace(/^- /, ""));
      }
      if (activeSection === "doneWhen") {
        doneWhen = joinSections(doneWhen, trimmed.replace(/^- /, ""));
      }
    }

    todos.push({
      number,
      title: openMatch[2].trim(),
      status: "open",
      task: task || fallback.task,
      scope: scope || fallback.scope,
      doneWhen: doneWhen || fallback.doneWhen,
      milestoneVersion: fallback.milestoneVersion
    });
  }

  return todos.sort((left, right) => left.number - right.number);
}

export function readWorkflowSeedState(baseDir = process.cwd()) {
  const primaryTodoPath = resolve(baseDir, "docs", "PRIMARY_TODO.md");
  const todoPath = resolve(baseDir, "docs", "TODO.md");

  return {
    milestones: parsePrimaryTodoMilestones(readFileSync(primaryTodoPath, "utf8")),
    todos: parseTodoItems(readFileSync(todoPath, "utf8"))
  };
}