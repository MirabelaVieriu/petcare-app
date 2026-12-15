import "server-only";
import { cache } from "react";
import {
    asClass,
    asValue,
    createContainer,
    InjectionMode,
    Lifetime,
    type AwilixContainer,
    type LifetimeType,
} from "awilix";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { Logger } from "winston";
import { rootLogger } from "@/lib/logging/logger";
import type { ICache } from "@/lib/cache/ICache";
import { MemoryCacheService } from "@/lib/cache/MemoryCacheService";

import { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import { OwnerAccessor } from "@/lib/accessors/OwnerAccessor";
import { PetAccessor } from "@/lib/accessors/PetAccessor";
import { PlanAccessor } from "@/lib/accessors/PlanAccessor";
import { UserAccessor } from "@/lib/accessors/UserAccessor";

import { AppointmentService } from "@/lib/services/AppointmentService";
import { AppointmentEventPublisher } from "@/lib/events/AppointmentEventPublisher";
import { PlanService } from "@/lib/services/PlanService";
import { PetService } from "@/lib/services/PetService";
import { ClientService } from "@/lib/services/ClientService";
import { UserDashboardService } from "@/lib/services/UserDashboardService";
import { UserPlanService } from "@/lib/services/UserPlanService";
import { AdminDashboardService } from "@/lib/services/AdminDashboardService";
import { InstanceIdService } from "@/lib/services/InstanceIdService";

import { AppointmentsApiController } from "@/lib/controllers/AppointmentsApiController";
import { PlansApiController } from "@/lib/controllers/PlansApiController";
import { ClientsApiController } from "@/lib/controllers/ClientsApiController";
import { MeApiController } from "@/lib/controllers/MeApiController";
import { AccountAccessor } from "@/lib/accessors/AcountAccessor";
import { DashboardAccessor } from "@/lib/accessors/dashboard";
export interface Cradle {
    // infrastructură
    db: PrismaClient;
    logger: Logger;
    cache: ICache;
    // nivel acces date
    appointmentAccessor: typeof AppointmentAccessor;
    ownerAccessor: typeof OwnerAccessor;
    petAccessor: typeof PetAccessor;
    planAccessor: typeof PlanAccessor;
    userAccessor: typeof UserAccessor;
    accountAccessor: typeof AccountAccessor;
    dashboardAccessor: typeof DashboardAccessor;
    // nivel servicii
    appointmentService: AppointmentService;
    appointmentEventPublisher: AppointmentEventPublisher;
    planService: PlanService;
    petService: PetService;
    clientService: ClientService;
    userDashboardService: UserDashboardService;
    userPlanService: UserPlanService;
    adminDashboardService: AdminDashboardService;
    // nivel prezentare
    appointmentsApiController: AppointmentsApiController;
    plansApiController: PlansApiController;
    clientsApiController: ClientsApiController;
    meApiController: MeApiController;
    // demonstrație durată de viață
    singletonId: InstanceIdService;
    scopedId: InstanceIdService;
    transientId: InstanceIdService;
}


function configuredLifetime(): LifetimeType {
    switch ((process.env.DI_LIFETIME ?? "scoped").toLowerCase()) {
        case "singleton": return Lifetime.SINGLETON;
        case "transient": return Lifetime.TRANSIENT;
        default: return Lifetime.SCOPED;
    }
}

function build(): AwilixContainer<Cradle> {
    const lifetime = configuredLifetime();

    const c = createContainer<Cradle>({
        injectionMode: InjectionMode.PROXY,
        strict: true,
    });

    c.register({
        //infrastructura
        db: asValue(prisma),
        logger: asValue(rootLogger),
        cache: asClass(MemoryCacheService, { lifetime: Lifetime.SINGLETON }),

        // nivel acces date

        appointmentAccessor: asValue(AppointmentAccessor),
        ownerAccessor: asValue(OwnerAccessor),
        petAccessor: asValue(PetAccessor),
        planAccessor: asValue(PlanAccessor),
        userAccessor: asValue(UserAccessor),
        accountAccessor: asValue(AccountAccessor),
        dashboardAccessor: asValue(DashboardAccessor),
        // nivel servicii
        appointmentEventPublisher: asClass(AppointmentEventPublisher, { lifetime: Lifetime.SINGLETON }),
        appointmentService: asClass(AppointmentService, { lifetime }),
        planService: asClass(PlanService, { lifetime }),
        petService: asClass(PetService, { lifetime }),
        clientService: asClass(ClientService, { lifetime }),
        userDashboardService: asClass(UserDashboardService, { lifetime }),
        userPlanService: asClass(UserPlanService, { lifetime }),
        adminDashboardService: asClass(AdminDashboardService, { lifetime }),

        // nivel prezentare
        appointmentsApiController: asClass(AppointmentsApiController, { lifetime }),
        plansApiController: asClass(PlansApiController, { lifetime }),
        clientsApiController: asClass(ClientsApiController, { lifetime }),
        meApiController: asClass(MeApiController, { lifetime }),

        singletonId: asClass(InstanceIdService, { lifetime: Lifetime.SINGLETON }),
        scopedId: asClass(InstanceIdService, { lifetime: Lifetime.SCOPED }),
        transientId: asClass(InstanceIdService, { lifetime: Lifetime.TRANSIENT }),
    });

    return c;
}

export const container = build();

export const scope = cache(() => container.createScope<Cradle>());

export const api = <K extends keyof Cradle>(name: K): Cradle[K] => scope().resolve(name);