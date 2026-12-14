import { NextResponse } from "next/server";
import { scope } from "@/lib/di/container";

export const dynamic = "force-dynamic";

type Name = "singletonId" | "scopedId" | "transientId";

export async function GET() {
    const s = scope();
    const twice = (name: Name) => [s.resolve(name).id, s.resolve(name).id];

    return NextResponse.json({
        servicesLifetime: process.env.DI_LIFETIME ?? "scoped",
        singleton: twice("singletonId"),
        scoped: twice("scopedId"),
        transient: twice("transientId"),
    });
}