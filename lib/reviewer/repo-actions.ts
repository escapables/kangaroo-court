import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

type ToolName = "git" | "gh";

type ToolRunner = (tool: ToolName, args: string[], cwd: string) => Promise<{ stdout: string; stderr: string }>;

type PullRequestDetails = {
  number: number;
  state: "OPEN" | "CLOSED" | "MERGED";
  headRefName: string;
  url: string;
};

export type RepositoryActionResult = {
  summary: string;
  prNumber?: number;
  branchName?: string;
  url?: string;
};

export type PullRequestMergeTarget = {
  prNumber: number;
  branchName: string;
  url: string;
};

function resolveToolPath(tool: ToolName) {
  if (tool === "git") {
    return process.env.GIT_CLI_PATH?.trim() || "git";
  }

  return process.env.GH_CLI_PATH?.trim() || "gh";
}

function normalizeOutput(value: string | Buffer | undefined) {
  return String(value ?? "").trim();
}

const defaultRunner: ToolRunner = async (tool, args, cwd) => {
  try {
    const result = await execFileAsync(resolveToolPath(tool), args, {
      cwd,
      env: process.env,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true
    });

    return {
      stdout: normalizeOutput(result.stdout),
      stderr: normalizeOutput(result.stderr)
    };
  } catch (error) {
    const failure = error as {
      message?: string;
      stdout?: string | Buffer;
      stderr?: string | Buffer;
    };

    const message =
      normalizeOutput(failure.stderr) ||
      normalizeOutput(failure.stdout) ||
      failure.message ||
      `Failed to run ${tool}.`;

    throw new Error(message);
  }
};

async function validateRepository(repoPath: string, runner: ToolRunner) {
  if (!repoPath.trim()) {
    throw new Error("Workspace repository path is not configured.");
  }

  const result = await runner("git", ["rev-parse", "--is-inside-work-tree"], repoPath);
  if (result.stdout !== "true") {
    throw new Error(`Repository path is not a git worktree: ${repoPath}`);
  }
}

async function getCurrentBranch(repoPath: string, runner: ToolRunner) {
  const result = await runner("git", ["branch", "--show-current"], repoPath);
  return result.stdout;
}

async function hasLocalBranch(repoPath: string, branchName: string, runner: ToolRunner) {
  const result = await runner("git", ["branch", "--list", branchName], repoPath);
  return result.stdout.length > 0;
}

async function hasRemoteBranch(repoPath: string, branchName: string, runner: ToolRunner) {
  const result = await runner("git", ["ls-remote", "--heads", "origin", branchName], repoPath);
  return result.stdout.length > 0;
}

async function readPullRequestDetails(repoPath: string, prNumber: number, runner: ToolRunner) {
  const result = await runner(
    "gh",
    ["pr", "view", String(prNumber), "--json", "number,state,headRefName,url"],
    repoPath
  );

  let payload: PullRequestDetails;
  try {
    payload = JSON.parse(result.stdout) as PullRequestDetails;
  } catch {
    throw new Error(`Unable to read PR #${prNumber} details from gh.`);
  }

  if (!payload.headRefName) {
    throw new Error(`PR #${prNumber} does not expose a head branch.`);
  }

  return payload;
}

export async function cleanupBranch(input: {
  repoPath: string;
  branchName: string;
  runner?: ToolRunner;
}): Promise<RepositoryActionResult> {
  const runner = input.runner ?? defaultRunner;
  const branchName = input.branchName.trim();

  if (!branchName) {
    throw new Error("Usage: /cleanup <branch-name>.");
  }

  await validateRepository(input.repoPath, runner);

  const currentBranch = await getCurrentBranch(input.repoPath, runner);
  if (currentBranch === branchName) {
    throw new Error(`Cannot clean up '${branchName}' because it is currently checked out.`);
  }

  const remoteExists = await hasRemoteBranch(input.repoPath, branchName, runner);
  if (remoteExists) {
    await runner("git", ["push", "origin", "--delete", branchName], input.repoPath);
  }

  await runner("git", ["fetch", "origin", "--prune"], input.repoPath);

  const localExists = await hasLocalBranch(input.repoPath, branchName, runner);
  if (localExists) {
    await runner("git", ["branch", "-D", branchName], input.repoPath);
  }

  const parts = [
    remoteExists ? `Deleted remote branch ${branchName}.` : `Remote branch ${branchName} was already absent.`,
    localExists ? `Removed local branch ${branchName}.` : `Local branch ${branchName} was already absent.`,
    "Pruned origin refs."
  ];

  return {
    summary: parts.join(" "),
    branchName
  };
}

export async function resolvePullRequestMergeTarget(input: {
  repoPath: string;
  prNumber: number;
  branchName?: string;
  runner?: ToolRunner;
}): Promise<PullRequestMergeTarget> {
  const runner = input.runner ?? defaultRunner;

  if (!Number.isInteger(input.prNumber) || input.prNumber <= 0) {
    throw new Error("Usage: /merge <pr-number> [branch-name].");
  }

  await validateRepository(input.repoPath, runner);

  const pullRequest = await readPullRequestDetails(input.repoPath, input.prNumber, runner);
  if (pullRequest.state !== "OPEN") {
    throw new Error(`PR #${input.prNumber} is not open.`);
  }

  const requestedBranchName = input.branchName?.trim();
  if (requestedBranchName && requestedBranchName !== pullRequest.headRefName) {
    throw new Error(
      `PR #${input.prNumber} resolves branch '${pullRequest.headRefName}', not '${requestedBranchName}'.`
    );
  }

  return {
    prNumber: pullRequest.number,
    branchName: pullRequest.headRefName,
    url: pullRequest.url
  };
}

export async function mergePullRequest(input: {
  repoPath: string;
  prNumber: number;
  url?: string;
  runner?: ToolRunner;
}): Promise<RepositoryActionResult> {
  const runner = input.runner ?? defaultRunner;

  if (!Number.isInteger(input.prNumber) || input.prNumber <= 0) {
    throw new Error("Usage: /merge <pr-number> [branch-name].");
  }

  await validateRepository(input.repoPath, runner);
  await runner("gh", ["pr", "merge", String(input.prNumber), "--merge", "--delete-branch"], input.repoPath);

  const url = input.url?.trim() || undefined;
  const summary = url ? `Merged PR #${input.prNumber} (${url}).` : `Merged PR #${input.prNumber}.`;

  return {
    summary,
    prNumber: input.prNumber,
    url
  };
}