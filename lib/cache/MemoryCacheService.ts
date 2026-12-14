import type { Logger } from "winston";
import { describeError } from "@/lib/logging/describeError";
import type { CacheStats, ICache } from "./ICache";

type Entry = { value: unknown; expiresAt: number };
type Store = { entries: Map<string, Entry>; hits: number; misses: number };

const g = globalThis as typeof globalThis & { __petcareCache?: Store };
const store: Store = (g.__petcareCache ??= { entries: new Map(), hits: 0, misses: 0 });

type Deps = { logger: Logger };

export class MemoryCacheService implements ICache {
    private readonly ttlSeconds: number;
    private readonly log: Logger;

    constructor({ logger }: Deps) {
        const fromEnv = Number(process.env.CACHE_TTL_SECONDS);
        this.ttlSeconds = Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : 60;
        this.log = logger.child({ component: "cache" });
    }

    private live(key: string): Entry | undefined {
        const entry = store.entries.get(key);
        if (!entry) return undefined;
        if (entry.expiresAt <= Date.now()) {
            store.entries.delete(key);
            return undefined;
        }
        return entry;
    }

    get<T>(key: string): T | undefined {
        const entry = this.live(key);
        return entry === undefined ? undefined : (structuredClone(entry.value) as T);
    }

    set(key: string, value: unknown, ttlSeconds?: number): void {
        if (value === null || value === undefined) return; // null nu se memorează
        store.entries.set(key, {
            value: structuredClone(value),
            expiresAt: Date.now() + (ttlSeconds ?? this.ttlSeconds) * 1000,
        });
    }

    isSet(key: string): boolean {
        return this.live(key) !== undefined;
    }

    remove(key: string): void {
        store.entries.delete(key);
    }

    removeByPattern(prefix: string): number {
        let removed = 0;
        for (const key of [...store.entries.keys()]) {
            if (key.startsWith(prefix)) {
                store.entries.delete(key);
                removed++;
            }
        }
        if (removed > 0) this.log.debug("cache invalidated", { prefix, removed });
        return removed;
    }

    clear(): void {
        const removed = store.entries.size;
        store.entries.clear();
        this.log.info("cache cleared", { removed });
    }

    async getOrSet<T>(key: string, loader: () => Promise<T>, ttlSeconds?: number): Promise<T> {
        const hit = this.live(key);
        if (hit) {
            store.hits++;
            this.log.debug("cache hit", { key });
            return structuredClone(hit.value) as T;
        }

        store.misses++;
        this.log.debug("cache miss", { key });

        let value: T;
        try {
            value = await loader();
        } catch (e) {
            this.log.error("data access failed", { key, ...describeError(e) });
            throw e;
        }

        this.set(key, value, ttlSeconds);
        return value;
    }

    stats(): CacheStats {
        for (const key of [...store.entries.keys()]) this.live(key); // elimină intrările expirate
        return {
            hits: store.hits,
            misses: store.misses,
            entries: store.entries.size,
            ttlSeconds: this.ttlSeconds,
            keys: [...store.entries.keys()].sort(),
        };
    }
}