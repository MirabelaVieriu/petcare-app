import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth/guards";
import { logoutAction } from "@/lib/actions/auth";
import { nunito } from "@/lib/fonts";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function UserLayout({ children }: { children: ReactNode }) {
    const user = await requireUser();
    const unreadNotifications = await prisma.notification.count({
        where: { userId: user.id, readAt: null },
    });

    return (
        <div className={`clientShell ${nunito.className}`}>
            <header className="topbar">
                <div className="brand">
                    <span className="brandLogo">🐾</span>
                    <div>
                        <strong>PetCare</strong>
                        <small>Zona utilizatorului</small>
                    </div>
                </div>

                <div className="topbarRight">
                    <span>{user.firstName} {user.lastName}</span>
                    <Link href="/user/notifications" className="notificationNav">
                        🔔 Notificări{unreadNotifications > 0 ? ` (${unreadNotifications})` : ""}
                    </Link>
                    <form action={logoutAction}>
                        <button type="submit" className="logoutBtn">Delogare</button>
                    </form>
                </div>
            </header>

            <main className="clientMain">{children}</main>
        </div>
    );
}
