import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { respond } from "@/lib/api/http";
import { api } from "@/lib/di/container";

export const dynamic = "force-dynamic";

export async function GET() {
    const s = await apiSession("ADMIN");
    if (!s) return unauthorized();
    return respond(await api("clientsApiController").getAll(s.id));
}