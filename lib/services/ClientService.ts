import type { OwnerAccessor } from "@/lib/accessors/OwnerAccessor";
import type { UserAccessor } from "@/lib/accessors/UserAccessor";
import type { PetService } from "./PetService";
import type { Logger } from "winston";
import { CacheKeys, CachePrefix } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";
import type { OwnerViewModel,OwnerDetailViewModel } from "@/lib/models/OwnerViewModel";
import { deleted, failure, success, type DeleteMode, type Result } from "./result";

type Deps = {
    ownerAccessor: typeof OwnerAccessor;
    userAccessor: typeof UserAccessor;
    petService: PetService;
    cache: ICache;
    logger: Logger;
};

const validId = (id: number) => Number.isInteger(id) && id > 0;
const noClient = () => failure("not_found", { id: "Client inexistent sau fără acces." });

export class ClientService {
    private readonly owners: typeof OwnerAccessor;
    private readonly users: typeof UserAccessor;
    private readonly pets: PetService;
    private readonly cache: ICache;
    private readonly log: Logger;

    constructor({ ownerAccessor, userAccessor, petService, cache, logger }: Deps) {
        this.owners = ownerAccessor;
        this.users = userAccessor;
        this.pets = petService;
        this.cache = cache;
        this.log = logger.child({ service: "ClientService" });
    }


    list(adminId: number): Promise<OwnerViewModel[]> {
    return this.cache.getOrSet(CacheKeys.clientsOfVet(adminId), () => this.owners.getByVet(adminId));
    }

    async detail(adminId: number, id: number): Promise<Result<OwnerDetailViewModel>> {
        const client = validId(id)
            ? await this.cache.getOrSet(CacheKeys.client(adminId, id), () => this.owners.getDetail(adminId, id))
            : null;
        return client ? success(client) : noClient();
    }

    async remove(adminId: number, id: number): Promise<Result<DeleteMode>> {
        if (!validId(id) || !(await this.owners.getDetail(adminId, id))) return noClient();
        const mode: DeleteMode = (await this.users.historyCount(id)) === 0 ? "hard" : "soft";
        if (mode === "hard") await this.users.hardDelete(id);
        else await this.users.softDelete(id);

        this.cache.removeByPattern(CachePrefix.clients);
        this.cache.removeByPattern(CachePrefix.appointments);
        this.cache.removeByPattern(CachePrefix.userDashboards);
        this.cache.removeByPattern(CachePrefix.adminDashboards);
        this.log.info("Client deleted", { clientId: id, adminId, mode });
        return deleted(mode);
    }

    async addPet(adminId: number, clientId: number, body: unknown) {
        if (!validId(clientId) || !(await this.owners.getDetail(adminId, clientId))) return noClient();
        return this.pets.add(clientId, body);
    }

    removePet(adminId: number, petId: number) {
        return this.pets.removeForVet(adminId, petId);
    }
}