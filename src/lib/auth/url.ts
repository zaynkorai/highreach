/**
 * Normalize a base URL or bare hostname so `new URL(...)` always receives a valid scheme.
 */
export function normalizeBaseUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim().replace(/\/+$/, "");
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed;
    }
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(trimmed);
    return `${isLocal ? "http" : "https"}://${trimmed}`;
}

/**
 * Resolve the application's base URL from environment variables with protocol normalization.
 */
export function resolveAppUrl(): string {
    const raw =
        process.env.BETTER_AUTH_URL ||
        process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.VERCEL_PROJECT_PRODUCTION_URL ||
        process.env.VERCEL_URL ||
        "http://localhost:3000";
    return normalizeBaseUrl(raw);
}
