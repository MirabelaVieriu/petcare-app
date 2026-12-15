import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/guards";
import { markNotificationRead } from "./actions";
import Link from "next/link";
import styles from "./notifications.module.css";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
    const user = await requireUser();
    const notifications = await prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 100,
    });

    return (
        <section className={styles.card}>
            <div className={styles.header}>
                <div>
                    <p className={styles.kicker}>Actualizări cont</p>
                    <h1>Notificările mele</h1>
                    <span className={styles.count}>
                        {notifications.filter((item) => !item.readAt).length} necitite
                    </span>
                </div>
                <Link href="/user" className={styles.close} aria-label="Închide notificările" title="Închide">
                    ×
                </Link>
            </div>

            {notifications.length === 0 ? (
                <div className={styles.empty}>
                    <span>🔔</span>
                    <p>Nu ai notificări momentan.</p>
                </div>
            ) : (
                <ul className={styles.list}>
                    {notifications.map((notification) => (
                        <li
                            key={notification.id}
                            className={`${styles.item}${notification.readAt ? "" : ` ${styles.unread}`}`}
                        >
                            <div className={styles.content}>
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
                                    <button type="submit" className={styles.readButton}>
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
