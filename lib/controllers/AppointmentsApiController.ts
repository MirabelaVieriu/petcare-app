import { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import { AppointmentService } from "@/lib/services/AppointmentService";
import { fromDelete, fromResult, type ApiResponse } from "@/lib/api/http";

type Deps = { appointmentService: AppointmentService };

export class AppointmentsApiController {
    private readonly service: AppointmentService;

    constructor({ appointmentService }: Deps) {
        this.service = appointmentService;
    }

    async getAll(): Promise<ApiResponse> {
        return { status: 200, body: await this.service.list() };
    }
    async getById(id: number) { return fromResult(await this.service.getById(id)); }
    async create(body: unknown, adminId: number) { return fromResult(await this.service.createByVet(body, adminId), 201); }
    async update(id: number, body: unknown, adminId: number) { return fromResult(await this.service.updateByVet(id, body, adminId)); }
    async remove(id: number) { return fromDelete(await this.service.remove(id)); }
}

export const appointmentsApiController = new AppointmentsApiController({
    appointmentService: new AppointmentService({ appointmentAccessor: AppointmentAccessor }),
});