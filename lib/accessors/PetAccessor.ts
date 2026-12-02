import { prisma } from "../prisma";

const withOwner = { user: { omit: { passwordHash: true } } } as const;

export class PetAccessor {
    static getAll() {
        return prisma.pet.findMany({ include: withOwner });
    }

    static getById(id: number) {
        return prisma.pet.findUnique({ where: { id }, include: withOwner });
    }

    static getByUser(userId: number) {
        return prisma.pet.findMany({ where: { userId } });
    }

    static getByType(type: string) {
        return prisma.pet.findMany({
            where: { type: { equals: type, mode: "insensitive" } },
            include: withOwner,
        });
    }

    static create(data: { userId: number; name: string; type: string; age?: number; breed?: string }) {
        return prisma.pet.create({ data });
    }

    static getByBreed(breed: string) {
        return prisma.pet.findMany({
            where: { breed: { contains: breed, mode: "insensitive" } },
        });
    }
    static countAppointments(petId: number) {
        return prisma.appointment.count({ where: { petId } });
    }
    static async hardDelete(id: number) {
        await prisma.pet.delete({ where: { id } });
    }
    static async softDelete(id: number) {
        await prisma.pet.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    static findActiveOfUser(userId: number, id: number) {
        return prisma.pet.findFirst({ where: { id, userId, deletedAt: null }, select: { id: true } });
    }
    static findActiveOfVet(adminId: number, id: number) {
        return prisma.pet.findFirst({
            where: { id, deletedAt: null, user: { vetId: adminId } },
            select: { id: true },
        });
    }
}