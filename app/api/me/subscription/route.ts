import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { fail, readJson, respond } from "@/lib/api/http";
import { api } from "@/lib/di/container";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    const session = await apiSession("USER");
    if (!session) return unauthorized();

    const json = await readJson(req);
    if (json === null) return respond(fail(400, { form: "JSON invalid." }));

    return respond(await api("meApiController").selectPlan(session.id, json));
}
