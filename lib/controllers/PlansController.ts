import { notFound } from "next/navigation";
import { scope } from "@/lib/di/container";

const service = () => scope().resolve("planService");

export const PlansController = {
    async index() {
        return { plans: await service().list() };
    },

    async details(id: number) {
        const r = await service().getById(id);
        if (!r.ok) notFound();
        return { plan: r.data };
    },

    createGet: () => service().createForm(),

    async editGet(id: number) {
        const r = await service().editForm(id);
        if (!r.ok) notFound();
        return r.data;
    },
};