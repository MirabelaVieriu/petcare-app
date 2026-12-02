import type { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import { toAppointmentDto, toAppointmentDtos, type AppointmentDto } from "@/lib/dto/AppointmentDto";
import {
    readAppointmentJson,
    validateAppointmentForm,
    type AppointmentData,
} from "@/lib/models/Appoinmentviewmodel";
import { deleted, failure, success, type DeleteMode, type Errors, type Result } from "./result";

type Deps = { appointmentAccessor: typeof AppointmentAccessor };

const validId = (id: number) => Number.isInteger(id) && id > 0;
const notFound = () => failure("not_found", { id: "Programarea nu există." });

export class AppointmentService {
    private readonly data: typeof AppointmentAccessor;

    constructor({ appointmentAccessor }: Deps) {
        this.data = appointmentAccessor;
    }

    listForView() { return this.data.getEntities(); }
    formOptions() { return this.data.getFormOptions(); }
    formOptionsForUser(userId: number) { return this.data.getFormOptionsForUser(userId); }
    getForEdit(id: number) { return this.data.getEntity(id); }

    async list(): Promise<AppointmentDto[]> {
        return toAppointmentDtos(await this.data.getAllForApi());
    }

    async getById(id: number): Promise<Result<AppointmentDto>> {
        const row = validId(id) ? await this.data.getByIdForApi(id) : null;
        return row ? success(toAppointmentDto(row)) : notFound();
    }

    createByVet(body: unknown, adminId: number): Promise<Result<AppointmentDto>> {
        return this.createFrom(body, { adminId: String(adminId) });
    }

    async updateByVet(id: number, body: unknown, adminId: number): Promise<Result<AppointmentDto>> {
        if (!validId(id) || !(await this.data.getEntity(id))) return notFound();

        const v = await this.validate(body, { adminId: String(adminId) });
        if (!v.ok) return v;

        try {
            await this.data.updateEntity(id, v.data);
            return this.reload(id);
        } catch {
            return failure("validation", { form: "Client sau veterinar inexistent." });
        }
    }

    async createByUser(userId: number, body: unknown): Promise<Result<AppointmentDto>> {
        const v = await this.validate(body, { userId: String(userId) });
        if (!v.ok) return v;

        if (v.data.petId === null) {
            return failure("validation", { petId: "Alege animalul pe care îl programezi." });
        }
        if (v.data.adminId === null) {
            return failure("validation", { adminId: "Alege un veterinar." });
        }
        if (!(await this.data.adminIsActive(v.data.adminId))) {
            return failure("validation", { adminId: "Veterinarul selectat nu există." });
        }
        return this.insert(v.data);
    }

    async remove(id: number): Promise<Result<DeleteMode>> {
        const row = validId(id) ? await this.data.getEntity(id) : null;
        if (!row) return notFound();

        if (row.date < new Date()) {
            await this.data.softDelete(id);
            return deleted("soft");
        }
        await this.data.hardDelete(id);
        return deleted("hard");
    }

    private async validate(
        body: unknown,
        overrides: Partial<Record<"userId" | "adminId", string>>
    ): Promise<Result<AppointmentData>> {
        const { errors, data } = validateAppointmentForm({ ...readAppointmentJson(body), ...overrides });
        if (!data) return failure("validation", errors as Errors);

        if (!(await this.data.userIsActive(data.userId))) {
            return failure("validation", { userId: "Clientul nu există." });
        }
        if (data.petId !== null && !(await this.data.petBelongsToUser(data.petId, data.userId))) {
            return failure("validation", { petId: "Animalul nu aparține clientului ales." });
        }
        return success(data);
    }

    private async createFrom(
        body: unknown,
        overrides: Partial<Record<"userId" | "adminId", string>>
    ): Promise<Result<AppointmentDto>> {
        const v = await this.validate(body, overrides);
        return v.ok ? this.insert(v.data) : v;
    }

    private async insert(data: AppointmentData): Promise<Result<AppointmentDto>> {
        try {
            const id = await this.data.addEntity(data);
            return this.reload(id);
        } catch {
            return failure("validation", { form: "Client sau veterinar inexistent." });
        }
    }

    private async reload(id: number): Promise<Result<AppointmentDto>> {
        const row = await this.data.getByIdForApi(id);
        return row ? success(toAppointmentDto(row)) : notFound();
    }
}