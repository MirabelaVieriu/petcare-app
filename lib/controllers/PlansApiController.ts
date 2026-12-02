import { PlanAccessor } from "@/lib/accessors/PlanAccessor";
import { PlanService } from "@/lib/services/PlanService";
import { fromDelete, fromResult, type ApiResponse } from "@/lib/api/http";

type Deps = { planService: PlanService };

export class PlansApiController {
    private readonly service: PlanService;

    constructor({ planService }: Deps) {
        this.service = planService;
    }

    async getAll(): Promise<ApiResponse> {
        return { status: 200, body: await this.service.list() };
    }
    async getById(id: number) { return fromResult(await this.service.getById(id)); }
    async create(body: unknown) { return fromResult(await this.service.create(body), 201); }
    async update(id: number, body: unknown) { return fromResult(await this.service.update(id, body)); }
    async remove(id: number) { return fromDelete(await this.service.remove(id)); }
}

export const plansApiController = new PlansApiController({
    planService: new PlanService({ planAccessor: PlanAccessor }),
});