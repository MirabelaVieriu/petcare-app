import { OwnerAccessor } from "@/lib/accessors/OwnerAccessor";
import { PetAccessor } from "@/lib/accessors/PetAccessor";
import { UserAccessor } from "@/lib/accessors/UserAccessor";
import { ClientService } from "@/lib/services/ClientService";
import { PetService } from "@/lib/services/PetService";
import { fromDelete, fromResult, type ApiResponse } from "@/lib/api/http";

type Deps = { clientService: ClientService };

export class ClientsApiController {
    private readonly service: ClientService;

    constructor({ clientService }: Deps) {
        this.service = clientService;
    }

    async getAll(adminId: number): Promise<ApiResponse> {
        return { status: 200, body: await this.service.list(adminId) };
    }
    async getById(adminId: number, id: number) { return fromResult(await this.service.detail(adminId, id)); }
    async remove(adminId: number, id: number) { return fromDelete(await this.service.remove(adminId, id)); }
    async addPet(adminId: number, clientId: number, body: unknown) {
        return fromResult(await this.service.addPet(adminId, clientId, body), 201);
    }
    async removePet(adminId: number, petId: number) { return fromDelete(await this.service.removePet(adminId, petId)); }
}

const petService = new PetService({ petAccessor: PetAccessor });

export const clientsApiController = new ClientsApiController({
    clientService: new ClientService({
        ownerAccessor: OwnerAccessor,
        userAccessor: UserAccessor,
        petService,
    }),
});