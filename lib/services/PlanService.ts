import { Prisma } from "@prisma/client";
import type { PlanAccessor } from "@/lib/accessors/PlanAccessor";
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

type Deps = { planAccessor: typeof PlanAccessor };

const validId = (id: number) => Number.isInteger(id) && id > 0;
const notFound = () => failure("not_found", { id: "Planul nu există." });

function dbFailure(e: unknown): Result<never> {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === "P2002") return failure("conflict", { name: "Există deja un plan cu acest nume." });
        if (e.code === "P2003") return failure("validation", { adminId: "Veterinarul selectat nu există." });
        if (e.code === "P2025") return notFound();
    }
    console.error("PlanService:", e);
    return failure("error", { form: "A apărut o eroare la salvare." });
}

export class PlanService {
    private readonly data: typeof PlanAccessor;

    constructor({ planAccessor }: Deps) {
        this.data = planAccessor;
    }

    list(): Promise<PlanViewModel[]> {
        return this.data.getEntities();
    }

    async getById(id: number): Promise<Result<PlanViewModel>> {
        const plan = validId(id) ? await this.data.getEntityById(id) : null;
        return plan ? success(plan) : notFound();
    }

    async createForm(): Promise<{ admins: AdminOption[]; values: PlanFormValues }> {
        return { admins: await this.data.getAdminOptions(), values: emptyPlanForm };
    }

    async editForm(id: number): Promise<Result<{ plan: PlanViewModel; admins: AdminOption[]; values: PlanFormValues }>> {
        const plan = validId(id) ? await this.data.getEntityById(id) : null;
        if (!plan) return notFound();
        return success({ plan, admins: await this.data.getAdminOptions(), values: toFormValues(plan) });
    }

    async create(body: unknown): Promise<Result<PlanViewModel>> {
        const { errors, data } = validatePlanForm(readPlanJson(body));
        if (!data) return failure("validation", errors as Errors);
        try {
            const id = await this.data.addEntity(data);
            return this.getById(id);
        } catch (e) {
            return dbFailure(e);
        }
    }

    async update(id: number, body: unknown): Promise<Result<PlanViewModel>> {
        if (!validId(id) || !(await this.data.getEntityById(id))) return notFound();
        const { errors, data } = validatePlanForm(readPlanJson(body));
        if (!data) return failure("validation", errors as Errors);
        try {
            await this.data.updateEntity(id, data);
            return this.getById(id);
        } catch (e) {
            return dbFailure(e);
        }
    }

    async remove(id: number): Promise<Result<DeleteMode>> {
        if (!validId(id) || !(await this.data.getEntityById(id))) return notFound();
        try {
            if ((await this.data.countSubscriptions(id)) === 0) {
                await this.data.hardDelete(id);
                return deleted("hard");
            }
            await this.data.archive(id);
            return deleted("soft");
        } catch (e) {
            return dbFailure(e);
        }
    }
}