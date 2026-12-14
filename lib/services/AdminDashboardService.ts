import type { PrismaClient } from "@prisma/client";
import type { DashboardAccessor } from "@/lib/accessors/dashboard";
import { CacheKeys } from "@/lib/cache/CacheKeys";
import type { ICache } from "@/lib/cache/ICache";

type Deps = {
    db: PrismaClient;
    dashboardAccessor: typeof DashboardAccessor;
    cache: ICache;
};

export class AdminDashboardService {
    private readonly db: PrismaClient;
    private readonly data: typeof DashboardAccessor;
    private readonly cache: ICache;

    constructor({ db, dashboardAccessor, cache }: Deps) {
        this.db = db;
        this.data = dashboardAccessor;
        this.cache = cache;
    }

    getDashboard(adminId: number) {
        return this.cache.getOrSet(
            CacheKeys.adminDashboard(adminId),
            () => this.data.getAdminDashboard(this.db, adminId)
        );
    }
}
