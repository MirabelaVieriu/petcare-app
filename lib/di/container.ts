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

import { AccountAccessor } from "@/lib/accessors/AcountAccessor";
import { AppointmentAccessor } from "@/lib/accessors/Appointmentaccessor";
import { OwnerAccessor } from "@/lib/accessors/OwnerAccessor";
import { PetAccessor } from "@/lib/accessors/PetAccessor";
import { PlanAccessor } from "@/lib/accessors/PlanAccessor";
import { UserAccessor } from "@/lib/accessors/UserAccessor";

import { AppointmentService } from "@/lib/services/AppointmentService";
import { PlanService } from "@/lib/services/PlanService";
import { PetService } from "@/lib/services/PetService";
import { ClientService } from "@/lib/services/ClientService";
import { UserDashboardService } from "@/lib/services/UserDashboardService";
import { InstanceIdService } from "@/lib/services/InstanceIdService";

import { AppointmentsApiController } from "@/lib/controllers/AppointmentsApiController";
import { PlansApiController } from "@/lib/controllers/PlansApiController";
import { ClientsApiController } from "@/lib/controllers/ClientsApiController";
import { MeApiController } from "@/lib/controllers/MeApiController";

export interface Cradle {
    // nivel acces date
    db: PrismaClient;
    accountAccessor: typeof AccountAccessor;
    appointmentAccessor: typeof AppointmentAccessor;
    ownerAccessor: typeof OwnerAccessor;
    petAccessor: typeof PetAccessor;
    planAccessor: typeof PlanAccessor;
    userAccessor: typeof UserAccessor;
    // nivel servicii
    appointmentService: AppointmentService;
    planService: PlanService;
    petService: PetService;
    clientService: ClientService;
    userDashboardService: UserDashboardService;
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
        injectionMode: InjectionMode.PROXY, // constructorul primește un obiect cu dependențele
        strict: true,                       // interzice un singleton care depinde de un scoped
    });

    c.register({
        // nivel acces date
        db: asValue(prisma),
        accountAccessor: asValue(AccountAccessor),
        appointmentAccessor: asValue(AppointmentAccessor),
        ownerAccessor: asValue(OwnerAccessor),
        petAccessor: asValue(PetAccessor),
        planAccessor: asValue(PlanAccessor),
        userAccessor: asValue(UserAccessor),

        // nivel servicii
        appointmentService: asClass(AppointmentService, { lifetime }),
        planService: asClass(PlanService, { lifetime }),
        petService: asClass(PetService, { lifetime }),
        clientService: asClass(ClientService, { lifetime }),
        userDashboardService: asClass(UserDashboardService, { lifetime }),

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