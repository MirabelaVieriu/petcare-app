import { Prisma, type PrismaClient } from "@prisma/client";
import type { PlanAccessor } from "@/lib/accessors/PlanAccessor";
import { CacheKeys, CachePrefix } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";
import { describeError } from "@/lib/logging/describeError";
import type { Logger } from "winston";
import { failure, success, type Result } from "./result";

type Deps = {
    db: PrismaClient;
    planAccessor: typeof PlanAccessor;
    cache: ICache;
    logger: Logger;
};

type ActiveSubscription = { id: number; planId: number; planName: string };

export class UserPlanService {
    private readonly db: PrismaClient;
    private readonly plans: typeof PlanAccessor;
    private readonly cache: ICache;
    private readonly log: Logger;

    constructor({ db, planAccessor, cache, logger }: Deps) {
        this.db = db;
        this.plans = planAccessor;
        this.cache = cache;
        this.log = logger.child({ service: "UserPlanService" });
    }

    availablePlans() {
        return this.cache.getOrSet(CacheKeys.plansAvailable, () => this.plans.getAvailableEntities());
    }

    async selectPlan(userId: number, body: unknown): Promise<Result<ActiveSubscription>> {
        const input = body && typeof body === "object" ? body as Record<string, unknown> : {};
        const planId = Number(input.planId);
        if (!Number.isInteger(planId) || planId <= 0) {
            return failure("validation", { planId: "Alege un plan valid." });
        }

        try {
            const result = await this.db.$transaction(async tx => {
                const user = await tx.user.findFirst({
                    where: { id: userId, deletedAt: null },
                    select: { id: true },
                });
                if (!user) return failure("not_found", { form: "Contul nu mai este disponibil." });

                const petCount = await tx.pet.count({ where: { userId, deletedAt: null } });
                if (petCount === 0) {
                    return failure("validation", { form: "Adaugă un animal înainte de a alege un plan." });
                }

                const plan = await tx.plan.findFirst({
                    where: { id: planId, archivedAt: null },
                    select: { id: true, name: true },
                });
                if (!plan) return failure("not_found", { planId: "Planul nu este disponibil." });

                const activeSubscription = await tx.subscription.findFirst({
                    where: { userId, active: true },
                    select: { planId: true },
                });
                if (activeSubscription?.planId === planId) {
                    return failure("conflict", { form: "Acest plan este deja activ." });
                }

                const now = new Date();
                await tx.subscription.updateMany({
                    where: { userId, active: true },
                    data: { active: false, endDate: now },
                });
                const subscription = await tx.subscription.create({
                    data: { userId, planId },
                    select: { id: true, planId: true },
                });

                return success({ ...subscription, planName: plan.name });
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

            if (result.ok) {
                this.cache.remove(CacheKeys.userDashboard(userId));
                this.cache.removeByPattern(CachePrefix.plans);
                this.log.info("User selected a plan", {
                    userId,
                    planId: result.data.planId,
                    subscriptionId: result.data.id,
                });
            }
            return result;
        } catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2034") {
                this.log.warn("Concurrent plan selection rejected", { userId, planId });
                return failure("conflict", { form: "Planul nu a putut fi activat. Încearcă din nou." });
            }
            this.log.error("User plan selection failed", { userId, planId, ...describeError(e) });
            return failure("error", { form: "Nu s-a putut activa planul." });
        }
    }
}
