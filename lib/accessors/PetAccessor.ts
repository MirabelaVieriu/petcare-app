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
    static deleteWithAppointments(id: number): Promise<number> {
        return prisma.$transaction(async tx => {
            const appointments = await tx.appointment.findMany({
                where: { petId: id },
                select: { id: true },
            });
            const appointmentIds = appointments.map(appointment => appointment.id);

            if (appointmentIds.length > 0) {
                await tx.notification.deleteMany({
                    where: { appointmentId: { in: appointmentIds } },
                });
                await tx.appointment.deleteMany({ where: { id: { in: appointmentIds } } });
            }

            await tx.pet.delete({ where: { id } });
            return appointmentIds.length;
        });
    }
    static softDeleteAndDetachAppointments(id: number): Promise<number> {
        return prisma.$transaction(async tx => {
            const detached = await tx.appointment.updateMany({
                where: { petId: id },
                data: { petId: null },
            });
            await tx.pet.update({ where: { id }, data: { deletedAt: new Date() } });
            return detached.count;
        });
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