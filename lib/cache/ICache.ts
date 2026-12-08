export interface CacheStats {
    hits: number;
    misses: number;
    entries: number;
    ttlSeconds: number;
    keys: string[];
}

export interface ICache {
    get<T>(key: string): T | undefined;
    set(key: string, value: unknown, ttlSeconds?: number): void;
    isSet(key: string): boolean;
    remove(key: string): void;
    /** Șterge toate cheile care încep cu prefixul dat; returnează câte au fost șterse */
    removeByPattern(prefix: string): number;
    clear(): void;
    getOrSet<T>(key: string, loader: () => Promise<T>, ttlSeconds?: number): Promise<T>;
    stats(): CacheStats;
}