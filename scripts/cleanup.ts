import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const DAY = 24 * 60 * 60 * 1000;

async function purgeAbandonedUsers() {
    const cutoff = new Date(Date.now() - 30 * DAY);
    const res = await prisma.user.deleteMany({
        where: {
            createdAt: { lt: cutoff },
            pets: { none: {} },
            appointments: { none: {} },
            subscriptions: { none: {} },
        },
    });
    console.log(`Useri abandonati stersi fizic: ${res.count}`);
}

async function anonymizeDeletedUsers() {
    const cutoff = new Date(Date.now() - 30 * DAY);
    const users = await prisma.user.findMany({
        where: { deletedAt: { lt: cutoff }, anonymizedAt: null },
        select: { id: true },
    });
    for (const { id } of users) {
        await prisma.user.update({
            where: { id },
            data: {
                email: `deleted-${id}@anonymized.local`,
                firstName: "Anonim",
                lastName: "Anonim",
                phone: "",
                passwordHash: "",
                anonymizedAt: new Date(),
            },
        });
    }
    console.log(`Useri anonimizati: ${users.length}`);
}

async function main() {
    await purgeAbandonedUsers();
    await anonymizeDeletedUsers();
}

main().finally(() => prisma.$disconnect());