import Telnyx, { TelnyxWebhook, TelnyxWebhookVerificationError } from "telnyx";

const apiKey = process.env.TELNYX_API_KEY;
const publicKey = process.env.TELNYX_PUBLIC_KEY;

if (!apiKey && process.env.NODE_ENV === "development") {
    console.warn("Missing TELNYX_API_KEY environment variable. SMS features will not work.");
}

export const telnyx = apiKey
    ? new Telnyx({
          apiKey,
          ...(publicKey ? { publicKey } : {}),
      })
    : null;

export const SMS_OPT_OUT_TAG = "sms_opted_out";

export const OPT_OUT_KEYWORDS = new Set([
    "STOP",
    "STOPALL",
    "UNSUBSCRIBE",
    "CANCEL",
    "END",
    "QUIT",
]);

export const OPT_IN_KEYWORDS = new Set([
    "START",
    "YES",
    "UNSTOP",
    "SUBSCRIBE",
]);

export function isContactOptedOut(tags: string[] | null | undefined): boolean {
    if (!Array.isArray(tags)) return false;
    return tags.includes(SMS_OPT_OUT_TAG);
}

export function normalizePhone(phone: string): string {
    const trimmed = phone.trim();
    if (trimmed.startsWith("+")) return trimmed;
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
    return trimmed;
}

export interface SendSmsParams {
    from: string;
    to: string;
    text: string;
    mediaUrls?: string[];
    webhookUrl?: string;
}

export interface SendSmsResult {
    id: string | undefined;
    status: "queued" | "sent" | "simulated";
}

/**
 * Send an outbound SMS/MMS via Telnyx SDK v5 (`telnyx.messages.send`).
 */
export async function sendTelnyxSms(params: SendSmsParams): Promise<SendSmsResult> {
    if (!telnyx) {
        throw new Error("TELNYX_API_KEY is not configured on the server");
    }

    const res = await telnyx.messages.send({
        from: normalizePhone(params.from),
        to: normalizePhone(params.to),
        text: params.text,
        ...(params.mediaUrls?.length ? { media_urls: params.mediaUrls } : {}),
        ...(params.webhookUrl ? { webhook_url: params.webhookUrl } : {}),
    });

    return {
        id: res.data?.id,
        status: "queued",
    };
}

/**
 * Verify Telnyx ED25519 webhook signature using TELNYX_PUBLIC_KEY.
 * Throws TelnyxWebhookVerificationError on invalid signature.
 */
export function verifyTelnyxWebhookSignature(
    rawBody: string,
    headers: Headers
): void {
    const key = process.env.TELNYX_PUBLIC_KEY;
    if (!key) {
        if (process.env.NODE_ENV === "production") {
            throw new TelnyxWebhookVerificationError(
                "TELNYX_PUBLIC_KEY is required in production to verify webhook signatures"
            );
        }
        return;
    }

    const headerMap: Record<string, string> = {};
    headers.forEach((value, name) => {
        headerMap[name.toLowerCase()] = value;
    });

    const verifier = new TelnyxWebhook(key);
    verifier.verify(rawBody, headerMap);
}

export { TelnyxWebhookVerificationError };
