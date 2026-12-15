import type { PrismaClient } from "@prisma/client";
import type { ICache } from "@/lib/cache/ICache";
import { CacheKeys } from "@/lib/cache/CacheKeys";

type Deps = { db: PrismaClient; cache: ICache };

export class UserDashboardService {
    private readonly db: PrismaClient;
    private readonly cache: ICache;

    constructor({ db, cache }: Deps) {
        this.db = db;
        this.cache = cache;
    }

    getDashboard(user: { id: number; vetId: number | null }) {
        return this.cache.getOrSet(CacheKeys.userDashboard(user.id), () => this.loadDashboard(user));
    }

    private async loadDashboard(user: { id: number; vetId: number | null }) {
        const now = new Date();
        const upcoming = { userId: user.id, deletedAt: null, date: { gte: now } };

        const [pets, appointments, upcomingCount, subscription, vet] = await Promise.all([
            this.db.pet.findMany({
                where: { userId: user.id, deletedAt: null },
                orderBy: { name: "asc" },
                select: { id: true, name: true, type: true, breed: true, age: true },
            }),
            this.db.appointment.findMany({
                where: upcoming,
                orderBy: { date: "asc" },
                take: 5,
                select: { id: true, service: true, date: true, pet: { select: { name: true } } },
            }),
            this.db.appointment.count({ where: upcoming }),
            this.db.subscription.findFirst({
                where: { userId: user.id, active: true },
                orderBy: { startDate: "desc" },
                select: {
                    startDate: true,
                    plan: {
                        select: {
                            id: true,
                            name: true,
                            price: true,
                            priority: true,
                            services: { select: { service: true, perMonth: true } },
                        },
                    },
                },
            }),
            user.vetId
                ? this.db.admin.findUnique({
                    where: { id: user.vetId },
                    select: { firstName: true, lastName: true, phone: true },
                })
                : null,
        ]);

        return { pets, appointments, upcomingCount, subscription, vet };
    }
}