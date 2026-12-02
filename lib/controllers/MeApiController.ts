import { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import { PetAccessor } from "@/lib/accessors/PetAccessor";
import { AppointmentService } from "@/lib/services/AppointmentService";
import { PetService } from "@/lib/services/PetService";
import { fromDelete, fromResult } from "@/lib/api/http";

type Deps = { petService: PetService; appointmentService: AppointmentService };

export class MeApiController {
    private readonly pets: PetService;
    private readonly appointments: AppointmentService;

    constructor({ petService, appointmentService }: Deps) {
        this.pets = petService;
        this.appointments = appointmentService;
    }

    async addPet(userId: number, body: unknown) { return fromResult(await this.pets.add(userId, body), 201); }
    async removePet(userId: number, petId: number) { return fromDelete(await this.pets.removeOwned(userId, petId)); }
    async addAppointment(userId: number, body: unknown) {
        return fromResult(await this.appointments.createByUser(userId, body), 201);
    }
}

export const meApiController = new MeApiController({
    petService: new PetService({ petAccessor: PetAccessor }),
    appointmentService: new AppointmentService({ appointmentAccessor: AppointmentAccessor }),
});