import { z } from "zod";

export const commandSchema = z.object({
  text: z.string().trim().min(1)
});

export const messageSchema = z.object({
  text: z.string().trim().min(1)
});

export const approvalActionSchema = z.object({
  approvalRequestId: z.string().trim().min(1),
  action: z.enum(["approve", "changes"]),
  note: z.string().trim().optional().default("")
});

