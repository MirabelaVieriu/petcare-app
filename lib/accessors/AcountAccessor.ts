import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/auth/session";

export interface AccountOption { id: number; label: string }
export interface LoginOptions { vets: AccountOption[]; clients: AccountOption[] }

export const AccountAccessor = {
   /* async getVets(): Promise<AccountOption[]> {
        const admins = await prisma.admin.findMany({
            select: { id: true, firstName: true, lastName: true },
            orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        });
        return admins.map(a => ({ id: a.id, label: `${a.firstName} ${a.lastName}` }));
    },

    async getLoginOptions(): Promise<LoginOptions> {
        const [admins, users] = await Promise.all([
            prisma.admin.findMany({
                select: { id: true, firstName: true, lastName: true },
                orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
            }),
            prisma.user.findMany({
                select: { id: true, firstName: true, lastName: true },
                orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
            }),
        ]);
        return {
            vets: admins.map(a => ({ id: a.id, label: `Dr. ${a.firstName} ${a.lastName}` })),
            clients: users.map(u => ({ id: u.id, label: `${u.firstName} ${u.lastName}` })),
        };
    },*/
    async getLoginOptions(): Promise<LoginOptions> {
        const [admins, users] = await Promise.all([
            prisma.admin.findMany({
                where: { deactivatedAt: null },
                select: { id: true, firstName: true, lastName: true },
                orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
            }),
            prisma.user.findMany({
                where: { deletedAt: null },
                select: { id: true, firstName: true, lastName: true },
                orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
            }),
        ]);
        return {
            vets: admins.map(a => ({ id: a.id, label: `Dr. ${a.firstName} ${a.lastName}` })),
            clients: users.map(u => ({ id: u.id, label: `${u.firstName} ${u.lastName}` })),
        };
    },

    async exists(role: Role, id: number): Promise<boolean> {
        if (role === "ADMIN") return (await prisma.admin.count({ where: { id, deactivatedAt: null } })) > 0;
        return (await prisma.user.count({ where: { id, deletedAt: null } })) > 0;
    },
    async getName(role: Role, id: number): Promise<string | null> {
        const row = role === "ADMIN"
            ? await prisma.admin.findUnique({ where: { id }, select: { firstName: true, lastName: true } })
            : await prisma.user.findUnique({ where: { id }, select: { firstName: true, lastName: true } });
        return row ? `${row.firstName} ${row.lastName}` : null;
    },

    getAdmin(id: number) {
        return prisma.admin.findUnique({ where: { id }, omit: { passwordHash: true } });
    },

    getUser(id: number) {
        return prisma.user.findUnique({ where: { id }, omit: { passwordHash: true } });
    },

    getAdminForLogin(email: string) {
        return prisma.admin.findUnique({ where: { email } });
    },

    getAdminId(id: number) {
       // return prisma.admin.findUnique({ where: { id }, select: { id: true } });
        return prisma.admin.findFirst({ where: { id, deactivatedAt: null }, select: { id: true } });

    },

    getAdminIdByEmail(email: string) {
        return prisma.admin.findUnique({ where: { email }, select: { id: true } });
    },

    countAdmins() {
       // return prisma.admin.count();
        return prisma.admin.count({ where: { deactivatedAt: null } });

    },

  /*  async getName(role: Role, id: number): Promise<string | null> {
        const row = role === "ADMIN"
            ? await prisma.admin.findUnique({ where: { id }, select: { firstName: true, lastName: true } })
            : await prisma.user.findUnique({ where: { id }, select: { firstName: true, lastName: true } });
        return row ? `${row.firstName} ${row.lastName}` : null;
    },*/
};