
import { prisma } from "./prisma";

export async function logAction(
  userId: string | null | undefined,
  action: string,
  details: string
) {
  try {
    if (!userId) return;

    await prisma.adminLog.create({
      data: {
        userId,
        action,
        details,
      },
    });
  } catch (error) {
    console.error("Failed to save admin log:", error);
  }
}