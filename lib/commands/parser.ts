export type ParsedCommand = {
  name: string;
  args: string[];
  raw: string;
};

export function parseCommand(input: string): ParsedCommand | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith("/")) {
    return null;
  }

  const [head, ...args] = trimmed.slice(1).split(/\s+/);
  if (!head) {
    return null;
  }

  return {
    name: head.toLowerCase(),
    args,
    raw: trimmed
  };
}

