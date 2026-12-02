import type { OwnerAccessor } from "@/lib/accessors/OwnerAccessor";
import type { UserAccessor } from "@/lib/accessors/UserAccessor";
import type { PetService } from "./PetService";
import type { OwnerDetailViewModel } from "@/lib/models/OwnerViewModel";
import { deleted, failure, success, type DeleteMode, type Result } from "./result";

type Deps = {
    ownerAccessor: typeof OwnerAccessor;
    userAccessor: typeof UserAccessor;
    petService: PetService;
};

const validId = (id: number) => Number.isInteger(id) && id > 0;
const noClient = () => failure("not_found", { id: "Client inexistent sau fără acces." });

export class ClientService {
    private readonly owners: typeof OwnerAccessor;
    private readonly users: typeof UserAccessor;
    private readonly pets: PetService;

    constructor({ ownerAccessor, userAccessor, petService }: Deps) {
        this.owners = ownerAccessor;
        this.users = userAccessor;
        this.pets = petService;
    }

    list(adminId: number) {
        return this.owners.getByVet(adminId);
    }

    async detail(adminId: number, id: number): Promise<Result<OwnerDetailViewModel>> {
        const client = validId(id) ? await this.owners.getDetail(adminId, id) : null;
        return client ? success(client) : noClient();
    }

    async remove(adminId: number, id: number): Promise<Result<DeleteMode>> {
        if (!validId(id) || !(await this.owners.getDetail(adminId, id))) return noClient();

        if ((await this.users.historyCount(id)) === 0) {
            await this.users.hardDelete(id);
            return deleted("hard");
        }
        await this.users.softDelete(id);
        return deleted("soft");
    }

    async addPet(adminId: number, clientId: number, body: unknown) {
        if (!validId(clientId) || !(await this.owners.getDetail(adminId, clientId))) return noClient();
        return this.pets.add(clientId, body);
    }

    removePet(adminId: number, petId: number) {
        return this.pets.removeForVet(adminId, petId);
    }
}