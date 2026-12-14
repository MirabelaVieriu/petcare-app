import { NextResponse } from "next/server";
import type { DeleteMode, Result } from "@/lib/services/result";
const STATUS = { validation: 400, not_found: 404, conflict: 409, error: 500 } as const;

export function fromResult<T>(r: Result<T>, okStatus = 200): ApiResponse {
    if (!r.ok) return { status: STATUS[r.code], body: { errors: r.errors } };
    return { status: okStatus, body: r.data };
}

export function fromDelete(r: Result<DeleteMode>): ApiResponse {
    if (!r.ok) return { status: STATUS[r.code], body: { errors: r.errors } };
    return { status: 204, body: null, headers: { "X-Delete-Mode": r.data } };
}

export type ApiResponse = { status: number; body: unknown; headers?: HeadersInit };

export const fail = (status: number, errors: Record<string, string>): ApiResponse => ({
    status,
    body: { errors },
});

export function respond(res: ApiResponse, headers?: HeadersInit) {
    const mergedHeaders = new Headers(res.headers);
    if (headers) {
        const extraHeaders = new Headers(headers);
        extraHeaders.forEach((value, key) => mergedHeaders.set(key, value));
    }

    if (res.status === 204) return new NextResponse(null, { status: 204, headers: mergedHeaders });
    return NextResponse.json(res.body, { status: res.status, headers: mergedHeaders });
}

/** null = JSON invalid */
export async function readJson(req: Request): Promise<unknown | null> {
    try {
        return await req.json();
    } catch {
        return null;
    }
}

/** Permite reutilizarea parsePet (care citește FormData) pentru body JSON */
export function jsonToFormData(body: unknown): FormData {
    const fd = new FormData();
    if (body && typeof body === "object") {
        for (const [k, v] of Object.entries(body)) if (v != null) fd.append(k, String(v));
    }
    return fd;
}

export const validId = (id: number) => Number.isInteger(id) && id > 0;