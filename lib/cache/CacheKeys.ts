export const CachePrefix = {
    plans: "plans:",
    appointments: "appointments:",
    clients: "clients:",
    userDashboards: "dashboard:user:",
    adminDashboards: "dashboard:admin:",
} as const;

export const CacheKeys = {
    plansAll: "plans:all",
    plansAvailable: "plans:available",
    plan: (id: number) => `plans:id:${id}`,
    planAdmins: "plans:admins",

    appointmentsView: "appointments:view",
    appointmentsAll: "appointments:all",
    appointment: (id: number) => `appointments:id:${id}`,
    appointmentEdit: (id: number) => `appointments:edit:${id}`,
    appointmentForm: "appointments:form",
    appointmentFormForUser: (userId: number) => `appointments:form:user:${userId}`,

    clientsOfVet: (adminId: number) => `clients:vet:${adminId}:all`,
    client: (adminId: number, id: number) => `clients:vet:${adminId}:id:${id}`,
    userDashboard: (userId: number) => `${CachePrefix.userDashboards}${userId}`,
    adminDashboard: (adminId: number) => `${CachePrefix.adminDashboards}${adminId}`,
} as const;