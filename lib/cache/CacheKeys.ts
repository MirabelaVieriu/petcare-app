export const CachePrefix = {
    plans: "plans:",
    appointments: "appointments:",
    clients: "clients:",
} as const;

export const CacheKeys = {
    plansAll: "plans:all",
    plan: (id: number) => `plans:id:${id}`,
    planAdmins: "plans:admins",

    appointmentsView: "appointments:view",
    appointmentsAll: "appointments:all",
    appointment: (id: number) => `appointments:id:${id}`,
    appointmentEdit: (id: number) => `appointments:edit:${id}`,
    appointmentForm: "appointments:form",

    clientsOfVet: (adminId: number) => `clients:vet:${adminId}:all`,
    client: (adminId: number, id: number) => `clients:vet:${adminId}:id:${id}`,
} as const;