import { apiSession, unauthorized } from "@/lib/auth/apiGuard";
import { fail,readJson,respond } from "@/lib/api/http";
import { api } from "@/lib/di/container";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
    if (!(await apiSession("ADMIN"))) return unauthorized();
    return respond(await api("appointmentsApiController").getById(Number((await params).id)));
}

export async function PUT(request: Request, { params }: Ctx) {
    const s = await apiSession("ADMIN");
    if (!s) return unauthorized();

    const json = await readJson(request);
    if (json === null) return respond(fail(400, { form: "JSON invalid." }));

    return respond(await api("appointmentsApiController").update(Number((await params).id), json,s.id));
}
export async function DELETE(_req: Request, { params }: Ctx) {
    if (!(await apiSession("ADMIN"))) return unauthorized();
    return respond(await api("appointmentsApiController").remove(Number((await params).id)));
}