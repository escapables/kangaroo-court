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

  it("returns null for normal messages", () => {
    expect(parseCommand("hello team")).toBeNull();
  });
});

