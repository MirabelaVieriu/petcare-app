"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanViewModel } from "@/lib/models/PlanViewModel";
import { serviceLabel } from "@/lib/models/Appoinmentviewmodel";
import styles from "@/app/user/plans/plans.module.css";

export default function PlanPicker({
    plans,
    currentPlanId,
}: {
    plans: PlanViewModel[];
    currentPlanId: number | null;
}) {
    const router = useRouter();
    const [pendingPlanId, setPendingPlanId] = useState<number | null>(null);
    const [error, setError] = useState("");

    async function selectPlan(plan: PlanViewModel) {
        if (
            currentPlanId !== null &&
            !window.confirm(`Planul ${plan.name} va înlocui abonamentul activ. Continui?`)
        ) return;

        setPendingPlanId(plan.id);
        setError("");
        try {
            const response = await fetch("/api/me/subscription", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ planId: plan.id }),
            });
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                setError(data?.errors?.form ?? data?.errors?.planId ?? "Nu s-a putut activa planul.");
                return;
            }

            router.push("/user");
            router.refresh();
        } catch {
            setError("Eroare de rețea. Încearcă din nou.");
        } finally {
            setPendingPlanId(null);
        }
    }

    return (
        <>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.grid}>
                {plans.map(plan => {
                    const isCurrent = currentPlanId === plan.id;
                    return (
                        <article className={styles.plan} key={plan.id}>
                            <h2>{plan.name}</h2>
                            <p className={styles.price}>{plan.price} lei / lună</p>
                            {plan.discount > 0 && <p className={styles.details}>Discount: {plan.discount}%</p>}
                            {plan.priority && <p className={styles.details}>Prioritate la programări</p>}
                            {plan.services.length > 0 && (
                                <ul className={styles.services}>
                                    {plan.services.map(service => (
                                        <li key={service.service}>
                                            {serviceLabel(service.service)}: {service.perMonth} / lună
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <button
                                type="button"
                                className={styles.button}
                                disabled={isCurrent || pendingPlanId !== null}
                                onClick={() => void selectPlan(plan)}
                            >
                                {isCurrent
                                    ? "Plan activ"
                                    : pendingPlanId === plan.id
                                        ? "Se activează..."
                                        : "Alege planul"}
                            </button>
                        </article>
                    );
                })}
            </div>
        </>
    );
}
