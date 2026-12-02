import type { PetAccessor } from "@/lib/accessors/PetAccessor";
import { parsePetJson } from "@/lib/pets/PetForm";
import { deleted, failure, success, type DeleteMode, type Result } from "./result";

type Deps = { petAccessor: typeof PetAccessor };

const validId = (id: number) => Number.isInteger(id) && id > 0;
const noPet = () => failure("not_found", { id: "Animal inexistent sau fără acces." });

export class PetService {
    private readonly data: typeof PetAccessor;

    constructor({ petAccessor }: Deps) {
        this.data = petAccessor;
    }

    async add(userId: number, body: unknown) {
        const parsed = parsePetJson(body);
        if ("error" in parsed) return failure("validation", { form: parsed.error });
        return success(await this.data.create({ userId, ...parsed.data }));
    }

    async removeOwned(userId: number, petId: number): Promise<Result<DeleteMode>> {
        const pet = validId(petId) ? await this.data.findActiveOfUser(userId, petId) : null;
        return this.purge(pet);
    }

    async removeForVet(adminId: number, petId: number): Promise<Result<DeleteMode>> {
        const pet = validId(petId) ? await this.data.findActiveOfVet(adminId, petId) : null;
        return this.purge(pet);
    }

    private async purge(pet: { id: number } | null): Promise<Result<DeleteMode>> {
        if (!pet) return noPet();
        if ((await this.data.countAppointments(pet.id)) === 0) {
            await this.data.hardDelete(pet.id);
            return deleted("hard");
        }
        await this.data.softDelete(pet.id);
        return deleted("soft");
    }
}