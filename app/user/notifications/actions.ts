"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/guards";

export async function markNotificationRead(formData: FormData) {
    const user = await requireUser();
    const notificationId = Number(formData.get("notificationId"));
    if (!Number.isSafeInteger(notificationId) || notificationId <= 0) {
        throw new Error("Invalid notification ID.");
    }

    await prisma.notification.updateMany({
        where: { id: notificationId, userId: user.id, readAt: null },
        data: { readAt: new Date() },
    });
    revalidatePath("/user", "layout");
}
