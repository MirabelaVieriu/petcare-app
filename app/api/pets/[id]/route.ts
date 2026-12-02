import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { respond } from "@/lib/api/http";
import { api } from "@/lib/di/container";
export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    const s = await apiSession("ADMIN");
    if (!s) return unauthorized();
    return respond(await api("clientsApiController").removePet(s.id, Number((await params).id)));
}