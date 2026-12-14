import { Resend } from "resend";

const PLACEHOLDER_PREFIX = "re_placeholder";

export const DEFAULT_RESEND_FROM_EMAIL = "HighReach <onboarding@resend.dev>";

export function isResendConfigured(): boolean {
    const key = process.env.RESEND_API_KEY?.trim();
    return Boolean(key && !key.startsWith(PLACEHOLDER_PREFIX));
}

export function getResendFromEmail(): string {
    return process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_RESEND_FROM_EMAIL;
}

if (!isResendConfigured() && process.env.NODE_ENV === "development") {
    console.warn("Missing RESEND_API_KEY environment variable");
}

export const resend = new Resend(
    isResendConfigured() ? process.env.RESEND_API_KEY!.trim() : "re_placeholder_for_build"
);
