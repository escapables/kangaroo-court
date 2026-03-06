import { DryRunAdapter } from "@/worker/adapters/dry-run";

export function getAdapter() {
  return new DryRunAdapter();
}

