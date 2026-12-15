import type { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import type { Logger } from "winston";
import { CacheKeys, CachePrefix } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";
import { toAppointmentDto, toAppointmentDtos, type AppointmentDto } from "@/lib/dto/AppointmentDto";
import { describeError } from "@/lib/logging/describeError";
import type {
    AppointmentEventPublisher,
    AppointmentEventType,
} from "@/lib/events/AppointmentEventPublisher";
import {
    readAppointmentJson,
    validateAppointmentForm,
    type AppointmentData,
} from "@/lib/models/Appoinmentviewmodel";
import { deleted, failure, success, type DeleteMode, type Errors, type Result } from "./result";

type Deps = { appointmentAccessor: typeof AppointmentAccessor;
    cache: ICache;
    logger: Logger;
    appointmentEventPublisher: AppointmentEventPublisher;
};

const validId = (id: number) => Number.isInteger(id) && id > 0;
const notFound = () => failure("not_found", { id: "Programarea nu există." });

export class AppointmentService {
    private readonly data: typeof AppointmentAccessor;
    private readonly cache: ICache;
    private readonly log: Logger;
    private readonly events: AppointmentEventPublisher;

    constructor({ appointmentAccessor, cache, logger, appointmentEventPublisher }: Deps) {
        this.data = appointmentAccessor;
        this.cache = cache;
        this.log = logger.child({ service: "AppointmentService" });
        this.events = appointmentEventPublisher;
    }

    listForView() {
        return this.cache.getOrSet(CacheKeys.appointmentsView, () => this.data.getEntities());
    }

    formOptions() {
        return this.cache.getOrSet(CacheKeys.appointmentForm, () => this.data.getFormOptions());
    }
    formOptionsForUser(userId: number) {
        return this.cache.getOrSet(
            CacheKeys.appointmentFormForUser(userId),
            () => this.data.getFormOptionsForUser(userId)
        );
    }
    getForEdit(id: number) {
        return validId(id) ? this.cache.getOrSet(CacheKeys.appointmentEdit(id), () => this.data.getEntity(id))
            : Promise.resolve(null);
    }

    list(): Promise<AppointmentDto[]> {
        return this.cache.getOrSet(CacheKeys.appointmentsAll, async () =>
            toAppointmentDtos(await this.data.getAllForApi())
        );    }

    async getById(id: number): Promise<Result<AppointmentDto>> {
        const dto = validId(id)
            ? await this.cache.getOrSet<AppointmentDto | null>(CacheKeys.appointment(id), async () => {
                const row = await this.data.getByIdForApi(id);
                return row ? toAppointmentDto(row) : null;
            })
            : null;
        return dto ? success(dto) : notFound();
    }

    async createByVet(body: unknown, adminId: number): Promise<Result<AppointmentDto>> {
        const result = await this.validate(body, { adminId: String(adminId) });
        if (!result.ok) return result;
        if (result.data.petId === null) {
            return this.reject({ petId: "Alege un animal pentru programare." });
        }
        return this.insert(result.data);
    }

    async updateByVet(id: number, body: unknown, adminId: number): Promise<Result<AppointmentDto>> {
        if (!validId(id) || !(await this.data.getEntity(id))) return notFound();

        const v = await this.validate(body, { adminId: String(adminId) });
        if (!v.ok) return v;

        try {
            await this.data.updateEntity(id, v.data);
        } catch (e) {
            this.log.error("Appointment update failed", { appointmentId: id, ...describeError(e) });
            return failure("validation", { form: "Client sau veterinar inexistent." });
        }

        this.invalidate();
        this.log.info("Appointment updated", { appointmentId: id, adminId });
        await this.publishEvent("appointment.updated", id, v.data);
        return this.reload(id);
    }
    async createByUser(userId: number, body: unknown): Promise<Result<AppointmentDto>> {
        const v = await this.validate(body, { userId: String(userId) });
        if (!v.ok) return v;

        if (v.data.petId === null) {
            return this.reject({ petId: "Alege animalul pe care îl programezi." });
        }
        if (v.data.adminId === null) {
            return this.reject({ adminId: "Alege un veterinar." });
        }
        if (!(await this.data.adminIsActive(v.data.adminId))) {
            return this.reject({ adminId: "Veterinarul selectat nu există." });
        }
        return this.insert(v.data);
    }

    async remove(id: number): Promise<Result<DeleteMode>> {
        const row = validId(id) ? await this.data.getEntity(id) : null;
        if (!row) return notFound();

        const mode: DeleteMode = "soft";
        await this.data.softDelete(id);

        this.invalidate();
        await this.publishEvent("appointment.deleted", id, row, mode);
        this.log.info("Appointment deleted", { appointmentId: id, mode });
        return deleted(mode);
    }

    //-------------------
    private invalidate() {
        this.cache.removeByPattern(CachePrefix.appointments);
        this.cache.removeByPattern(CachePrefix.clients);
        this.cache.removeByPattern(CachePrefix.userDashboards);
        this.cache.removeByPattern(CachePrefix.adminDashboards);
    }
    private reject(errors: Errors): Result<never> {
        this.log.warn("Appointment validation failed", { errors });
        return failure("validation", errors);
    }


    private async validate(
        body: unknown,
        overrides: Partial<Record<"userId" | "adminId", string>>
    ): Promise<Result<AppointmentData>> {
        const { errors, data } = validateAppointmentForm({ ...readAppointmentJson(body), ...overrides });
        if (!data) return failure("validation", errors as Errors);

        if (!(await this.data.userIsActive(data.userId))) {
            return this.reject({ userId: "Clientul nu există." });
        }
        if (data.petId !== null && !(await this.data.petBelongsToUser(data.petId, data.userId))) {
            return this.reject({ petId: "Animalul nu aparține clientului ales." });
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
        let id: number;
        try {
            id = await this.data.addEntity(data);
        } catch (e) {
            this.log.error("Appointment creation failed", { userId: data.userId, ...describeError(e) });
            return failure("validation", { form: "Client sau veterinar inexistent." });
        }

        this.invalidate();
        this.log.info("Appointment created", {
            appointmentId: id,
            userId: data.userId,
            petId: data.petId,
            adminId: data.adminId,
            service: data.service,
        });
        await this.publishEvent("appointment.created", id, data);
        return this.reload(id);
    }

    private async publishEvent(
        eventType: AppointmentEventType,
        id: number,
        data: Pick<AppointmentData, "userId" | "petId" | "adminId" | "service" | "date">,
        deletionMode?: "soft" | "hard"
    ): Promise<void> {
        try {
            await this.events.publish(eventType, {
                id,
                clientId: data.userId,
                petId: data.petId,
                vetId: data.adminId,
                service: data.service,
                date: data.date.toISOString(),
                ...(deletionMode ? { deletionMode } : {}),
            });
        } catch (e) {
            this.log.error("Appointment event could not be published to Kafka", {
                eventType,
                appointmentId: id,
                ...describeError(e),
            });
        }
    }
    

    private async reload(id: number): Promise<Result<AppointmentDto>> {
        const row = await this.data.getByIdForApi(id);
        return row ? success(toAppointmentDto(row)) : notFound();
    }
}