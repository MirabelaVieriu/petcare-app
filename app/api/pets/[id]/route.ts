import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { clientsApiController } from "@/lib/controllers/ClientsApiController";
import { respond } from "@/lib/api/http";
export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    const s = await apiSession("ADMIN");
    if (!s) return unauthorized();
    return respond(await clientsApiController.removePet(s.id, Number((await params).id)));
}