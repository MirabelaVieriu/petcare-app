import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { clientsApiController } from "@/lib/controllers/ClientsApiController";
import { respond } from "@/lib/api/http";

export const dynamic = "force-dynamic";

export async function GET() {
    const s = await apiSession("ADMIN");
    if (!s) return unauthorized();
    return respond(await clientsApiController.getAll(s.id));
}