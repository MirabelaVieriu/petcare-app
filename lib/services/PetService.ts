import type { PetAccessor } from "@/lib/accessors/PetAccessor";
import { parsePetJson } from "@/lib/pets/PetForm";
import type { Logger } from "winston";
import { CachePrefix } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";
import { deleted, failure, success, type DeleteMode, type Result } from "./result";

type Deps = { petAccessor: typeof PetAccessor;cache: ICache; logger: Logger };

const validId = (id: number) => Number.isInteger(id) && id > 0;
const noPet = () => failure("not_found", { id: "Animal inexistent sau fără acces." });

export class PetService {
    private readonly data: typeof PetAccessor;
    private readonly cache: ICache;
    private readonly log: Logger;

    constructor({ petAccessor, cache, logger }: Deps) {
        this.data = petAccessor;
        this.cache = cache;
        this.log = logger.child({ service: "PetService" });
    }

    async add(userId: number, body: unknown) {
        const parsed = parsePetJson(body);
        if ("error" in parsed){
            this.log.warn("Pet validation failed", { error: parsed.error });
            return failure("validation", { form: parsed.error });

        }
        const pet = await this.data.create({ userId, ...parsed.data });
        this.invalidate();
        this.log.info("Pet created", { petId: pet.id, userId });
        return success(pet);

    }

    async removeOwned(userId: number, petId: number): Promise<Result<DeleteMode>> {
        const pet = validId(petId) ? await this.data.findActiveOfUser(userId, petId) : null;
        if (!pet) return noPet();

        const detachedAppointments = await this.data.softDeleteAndDetachAppointments(pet.id);
        this.invalidate();
        this.log.info("Pet soft-deleted by owner", {
            petId: pet.id,
            userId,
            detachedAppointments,
        });
        return deleted("soft");
    }

    async removeForVet(adminId: number, petId: number): Promise<Result<DeleteMode>> {
        const pet = validId(petId) ? await this.data.findActiveOfVet(adminId, petId) : null;
        return this.purge(pet);
    }

    private async purge(pet: { id: number } | null): Promise<Result<DeleteMode>> {
        if (!pet) return noPet();
        const deletedAppointments = await this.data.deleteWithAppointments(pet.id);

        this.invalidate();
        this.log.info("Pet and associated appointments deleted", {
            petId: pet.id,
            deletedAppointments,
        });
        return deleted("hard");
    }
    private invalidate() {
        this.cache.removeByPattern(CachePrefix.clients);
        this.cache.removeByPattern(CachePrefix.appointments);
        this.cache.removeByPattern(CachePrefix.userDashboards);
        this.cache.removeByPattern(CachePrefix.adminDashboards);
    }


}