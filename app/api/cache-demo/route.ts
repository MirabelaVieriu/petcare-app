import { NextResponse } from "next/server";
import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { CacheKeys } from "@/lib/cache/CacheKeys";
import { scope } from "@/lib/di/container";

export const dynamic = "force-dynamic";

async function timed(fn: () => Promise<unknown>) {
    const start = performance.now();
    await fn();
    return Math.round((performance.now() - start) * 100) / 100;
}

export async function GET() {
    if (!(await apiSession("ADMIN"))) return unauthorized();

    const s = scope();
    const cache = s.resolve("cache");
    const plans = s.resolve("planService");

    const wasCached = cache.isSet(CacheKeys.plansAll);
    const firstCallMs = await timed(() => plans.list());
    const secondCallMs = await timed(() => plans.list());

    return NextResponse.json({
        firstCallWasCached: wasCached,
        firstCallMs,
        secondCallMs,
        stats: cache.stats(),
    });
}

export async function DELETE() {
    if (!(await apiSession("ADMIN"))) return unauthorized();
    scope().resolve("cache").clear();
    return new NextResponse(null, { status: 204 });
}