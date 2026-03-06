import { PrismaClient } from "@prisma/client";

import { createPrismaClientOptions } from "@/lib/db/prisma-options";

declare global {
  var __prisma__: PrismaClient | undefined;
}

export const prisma = global.__prisma__ ?? new PrismaClient(createPrismaClientOptions());

if (process.env.NODE_ENV !== "production") {
  global.__prisma__ = prisma;
}
