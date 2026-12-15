import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/guards";
import { markNotificationRead } from "./actions";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
    const user = await requireUser();
    const notifications = await prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 100,
    });

    return (
        <section className="card">
            <div className="cardHead">
                <h1 className="pageTitle">Notificările mele</h1>
                <span className="countPill">{notifications.filter((item) => !item.readAt).length} necitite</span>
            </div>

            {notifications.length === 0 ? (
                <div className="empty">
                    <span>🔔</span>
                    <p>Nu ai notificări momentan.</p>
                </div>
            ) : (
                <ul className="notificationList">
                    {notifications.map((notification) => (
                        <li
                            key={notification.id}
                            className={`notificationItem${notification.readAt ? "" : " unread"}`}
                        >
                            <div>
                                <strong>{notification.title}</strong>
                                <p>{notification.message}</p>
                                <time dateTime={notification.createdAt.toISOString()}>
                                    {notification.createdAt.toLocaleString("ro-RO", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                        timeZone: "Europe/Bucharest",
                                    })}
                                </time>
                            </div>
                            {!notification.readAt && (
                                <form action={markNotificationRead}>
                                    <input type="hidden" name="notificationId" value={notification.id} />
                                    <button type="submit" className="notificationReadButton">
                                        Marchează citită
                                    </button>
                                </form>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
