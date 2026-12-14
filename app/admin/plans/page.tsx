import Link from "next/link";
import { PlansController } from "@/lib/controllers/PlansController";
import ConfirmDeleteButton from "@/components/user/ConfirmDeleteButton";

import styles from "./plans.module.css";
import ConfirmDeleteButton from "@/components/user/ConfirmDeleteButton";

export const dynamic = "force-dynamic";

export default async function PlansIndexPage() {
    const { plans } = await PlansController.index();


    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <Link href="/admin" className="admBack">←</Link>

                <div className={styles.header}>
                    <div>
                        <p className={styles.kicker}>Administrare</p>
                        <h1 className={styles.title}>Planuri</h1>
                        <p className={styles.subtitle}>
                            {plans.length} {plans.length === 1 ? "plan disponibil" : "planuri disponibile"}
                        </p>
                    </div>

                    <Link href="/admin/plans/new" className={styles.btnPrimary}>
                        + Creează plan
                    </Link>
                </div>

                <div className={styles.card}>
                    {plans.length === 0 ? (
                        <div className={styles.empty}>Nu există planuri înregistrate.</div>
                    ) : (
                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                <tr>
                                    <th>Nume</th>
                                    <th>Preț</th>
                                    <th>Discount</th>
                                    <th>Prioritate</th>
                                    <th>Veterinar</th>
                                    <th>Acțiuni</th>
                                </tr>
                                </thead>
                                <tbody>
                                {plans.map((plan) => (
                                    <tr key={plan.id}>
                                        <td className={styles.cellStrong}>{plan.name}</td>
                                        <td>{plan.price} lei</td>
                                        <td>{plan.discount}%</td>
                                        <td>
                                                <span className={`${styles.badge} ${plan.priority ? styles.badgeTrue : styles.badgeFalse}`}>
                                                    {plan.priority ? "Da" : "Nu"}
                                                </span>
                                        </td>
                                        <td>{plan.adminName}</td>
                                        <td>
                                            <div className={styles.rowActions}>
                                                <Link href={`/admin/plans/${plan.id}`} className={styles.linkAction}>Detalii</Link>
                                                <Link href={`/admin/plans/${plan.id}/edit`} className={styles.linkAction}>Editează</Link>
                                                <ConfirmDeleteButton
                                                    variant="icon"
                                                    endpoint={`/api/plans/${plan.id}`}
                                                    ariaLabel={`Șterge planul ${plan.name}`}
                                                    title="Ștergi planul?"
                                                    description={<><strong>{plan.name}</strong> va fi șters definitiv.</>}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
