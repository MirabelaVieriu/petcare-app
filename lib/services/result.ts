export type Errors = Record<string, string>;
export type FailCode = "validation" | "not_found" | "conflict" | "error";
export type DeleteMode = "hard" | "soft";

export type Result<T> =
    | { ok: true; data: T }
    | { ok: false; code: FailCode; errors: Errors };

export const success = <T>(data: T): Result<T> => ({ ok: true, data });
export const failure = (code: FailCode, errors: Errors): Result<never> => ({ ok: false, code, errors });
export const deleted = (mode: DeleteMode): Result<DeleteMode> => success(mode);