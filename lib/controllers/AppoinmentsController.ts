import { scope } from "@/lib/di/container";

const service = () => scope().resolve("appointmentService");

export const AppointmentsController = {
    index: () => service().listForView(),
    createForm: () => service().formOptions(),
    getById: (id: number) => service().getForEdit(id),
};