import { Prisma } from "@prisma/client";
import type { PlanAccessor } from "@/lib/accessors/PlanAccessor";
import { CacheKeys, CachePrefix } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";
import { describeError } from "@/lib/logging/describeError";import type { Logger } from "winston";
import {
    emptyPlanForm,
    readPlanJson,
    toFormValues,
    validatePlanForm,
    type AdminOption,
    type PlanFormValues,
    type PlanViewModel,
} from "@/lib/models/PlanViewModel";
import { deleted, failure, success, type DeleteMode, type Errors, type Result } from "./result";

type Deps = { planAccessor: typeof PlanAccessor; cache: ICache; logger: Logger};

const validId = (id: number) => Number.isInteger(id) && id > 0;
const notFound = () => failure("not_found", { id: "Planul nu există." });
/*
function dbFailure(e: unknown): Result<never> {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === "P2002") return failure("conflict", { name: "Există deja un plan cu acest nume." });
        if (e.code === "P2003") return failure("validation", { adminId: "Veterinarul selectat nu există." });
        if (e.code === "P2025") return notFound();
    }
    console.error("PlanService:", e);
    return failure("error", { form: "A apărut o eroare la salvare." });
}
*/
export class PlanService {
    private readonly data: typeof PlanAccessor;
    private readonly cache: ICache;
    private readonly log: Logger;

    constructor({ planAccessor,  cache, logger}: Deps) {
        this.data = planAccessor;
        this.cache = cache;
        this.log = logger.child({ service: "PlanService" });
    }
//citire cu cache
    list(): Promise<PlanViewModel[]> {
        return this.cache.getOrSet(CacheKeys.plansAll, () => this.data.getEntities());
    }
    private cachedPlan(id: number): Promise<PlanViewModel | null> {
        return validId(id)
            ? this.cache.getOrSet(CacheKeys.plan(id), () => this.data.getEntityById(id))
            : Promise.resolve(null);
    }

    private adminOptions(): Promise<AdminOption[]> {
        return this.cache.getOrSet(CacheKeys.planAdmins, () => this.data.getAdminOptions());
    }



    async getById(id: number): Promise<Result<PlanViewModel>> {
        const plan = await this.cachedPlan(id);
        return plan ? success(plan) : notFound();
    }

    async createForm(): Promise<{ admins: AdminOption[]; values: PlanFormValues }> {
        return { admins: await this.adminOptions(), values: emptyPlanForm };
    }

    async editForm(id: number): Promise<Result<{ plan: PlanViewModel; admins: AdminOption[]; values: PlanFormValues }>> {
        const plan = await this.cachedPlan(id);
        if (!plan) return notFound();
        return success({ plan, admins: await this.adminOptions(), values: toFormValues(plan) });
    }

    async create(body: unknown): Promise<Result<PlanViewModel>> {
        const { errors, data } = validatePlanForm(readPlanJson(body));
        if (!data) return this.reject(errors as Errors);
        try {
            const id = await this.data.addEntity(data);
            this.invalidate();
            this.log.info("Plan created", { planId: id, adminId: data.adminId });
            return this.getById(id);
        } catch (e) {
            return this.dbFailure(e, "creation");
        }
    }

    async update(id: number, body: unknown): Promise<Result<PlanViewModel>> {
        if (!validId(id) || !(await this.data.getEntityById(id))) return notFound();
        const { errors, data } = validatePlanForm(readPlanJson(body));
        if (!data) return this.reject(errors as Errors);
        try {
            await this.data.updateEntity(id, data);
            this.invalidate();
            this.log.info("Plan updated", { planId: id });
            return this.getById(id);
        } catch (e) {
            return this.dbFailure(e, "update");
        }
    }

    async remove(id: number): Promise<Result<DeleteMode>> {
        if (!validId(id) || !(await this.data.getEntityById(id))) return notFound();
        try {
            if ((await this.data.countSubscriptions(id)) === 0) {
                await this.data.hardDelete(id);
                this.invalidate();
                this.log.info("Plan deleted", { planId: id, mode: "hard" });
                return deleted("hard");
            }
            await this.data.archive(id);
            this.invalidate();
            this.log.info("Plan deleted", { planId: id, mode: "soft" });
            return deleted("soft");
        } catch (e) {
            return this.dbFailure(e, "deletion");
        }

}
//--------------
    private invalidate() {
    this.cache.removeByPattern(CachePrefix.plans);
    this.cache.removeByPattern(CachePrefix.clients);
    this.cache.removeByPattern(CachePrefix.userDashboards);
    this.cache.removeByPattern(CachePrefix.adminDashboards);
}

private reject(errors: Errors): Result<never> {
    this.log.warn("Plan validation failed", { errors });
    return failure("validation", errors);
}
    private dbFailure(e: unknown, action: string): Result<never> {
        if (e instanceof Prisma.PrismaClientKnownRequestError) {
            this.log.warn(`Plan ${action} rejected by the database`, { code: e.code });
            if (e.code === "P2002") return failure("conflict", { name: "Există deja un plan cu acest nume." });
            if (e.code === "P2003") return failure("validation", { adminId: "Veterinarul selectat nu există." });
            if (e.code === "P2025") return notFound();
        }
        this.log.error(`Plan ${action} failed`, describeError(e));
        return failure("error", { form: "A apărut o eroare la salvare." });
    }
}