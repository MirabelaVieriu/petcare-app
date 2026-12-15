import { AppointmentService } from "@/lib/services/AppointmentService";
import { PetService } from "@/lib/services/PetService";
import { UserPlanService } from "@/lib/services/UserPlanService";
import { fromDelete, fromResult } from "@/lib/api/http";

type Deps = {
    petService: PetService;
    appointmentService: AppointmentService;
    userPlanService: UserPlanService;
};

export class MeApiController {
    private readonly pets: PetService;
    private readonly appointments: AppointmentService;
    private readonly userPlans: UserPlanService;

    constructor({ petService, appointmentService, userPlanService }: Deps) {
        this.pets = petService;
        this.appointments = appointmentService;
        this.userPlans = userPlanService;
    }

    async addPet(userId: number, body: unknown) { return fromResult(await this.pets.add(userId, body), 201); }
    async removePet(userId: number, petId: number) { return fromDelete(await this.pets.removeOwned(userId, petId)); }
    async addAppointment(userId: number, body: unknown) {
        return fromResult(await this.appointments.createByUser(userId, body), 201);
    }
    async selectPlan(userId: number, body: unknown) {
        return fromResult(await this.userPlans.selectPlan(userId, body), 201);
    }
}