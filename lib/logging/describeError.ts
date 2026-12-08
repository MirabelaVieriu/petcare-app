export function describeError(e: unknown): { error: string; stack?: string } {
    return e instanceof Error
        ? { error: e.message, stack: e.stack }
        : { error: String(e) };
}