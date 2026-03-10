import { z } from "zod";

export const commandSchema = z.object({
  text: z.string().trim().min(1)
});

export const messageSchema = z.object({
  text: z.string().trim().min(1)
});

export const approvalActionSchema = z
  .object({
    approvalRequestId: z.string().trim().min(1),
    action: z.enum(["approve", "changes"]),
    note: z.string().trim().optional().default("")
  })
  .superRefine((value, ctx) => {
    if (value.action === "changes" && value.note.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide concrete next actions when requesting changes.",
        path: ["note"]
      });
    }
  });
