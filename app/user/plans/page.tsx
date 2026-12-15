import Link from "next/link";
import PlanPicker from "@/components/plans/PlanPicker";
import { requireUser } from "@/lib/auth/guards";
import { scope } from "@/lib/di/container";
import styles from "./plans.module.css";

export const dynamic = "force-dynamic";

export default async function UserPlansPage() {
    const user = await requireUser();
    const [dashboard, plans] = await Promise.all([
        scope().resolve("userDashboardService").getDashboard(user),
        scope().resolve("userPlanService").availablePlans(),
    ]);

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <Link href="/user" className={styles.back}>← Înapoi la cont</Link>
                <header className={styles.header}>
                    <p className={styles.kicker}>Abonamente PetCare</p>
                    <h1>Alege planul potrivit</h1>
                    <p>Planul selectat devine activ imediat. Poți schimba planul oricând.</p>
                </header>

                {dashboard.pets.length === 0 ? (
                    <section className={styles.notice}>
                        <h2>Ai nevoie de un animal înregistrat</h2>
                        <p>Adaugă cel puțin un animal în cont înainte de a alege un plan.</p>
                        <Link href="/user#pets" className={styles.button}>Adaugă un animal</Link>
                    </section>
                ) : plans.length === 0 ? (
                    <section className={styles.notice}>
                        <p>Momentan nu există planuri disponibile.</p>
                    </section>
                ) : (
                    <>
                        {dashboard.subscription && (
                            <p className={styles.current}>
                                Plan activ: <strong>{dashboard.subscription.plan.name}</strong>.
                                Alegerea unui alt plan îl va înlocui imediat.
                            </p>
                        )}
                        <PlanPicker plans={plans} currentPlanId={dashboard.subscription?.plan.id ?? null} />
                    </>
                )}
            </div>
        </main>
    );
}
