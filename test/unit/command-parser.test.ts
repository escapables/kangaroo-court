import { describe, expect, it } from "vitest";

import { parseCommand } from "@/lib/commands/parser";

describe("parseCommand", () => {
  it("parses slash commands", () => {
    expect(parseCommand("/receive coding_agent 1")).toEqual({
      name: "receive",
      args: ["coding_agent", "1"],
      raw: "/receive coding_agent 1"
    });
  });

  it("parses reviewer repository commands", () => {
    expect(parseCommand("/merge 42 codex/reviewer-flow")).toEqual({
      name: "merge",
      args: ["42", "codex/reviewer-flow"],
      raw: "/merge 42 codex/reviewer-flow"
    });

    expect(parseCommand("/cleanup codex/reviewer-flow")).toEqual({
      name: "cleanup",
      args: ["codex/reviewer-flow"],
      raw: "/cleanup codex/reviewer-flow"
    });
  });

  it("returns null for normal messages", () => {
    expect(parseCommand("hello team")).toBeNull();
  });
});
