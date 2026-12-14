import crypto from "crypto";
import { NextResponse } from "next/server";
import { db, messages, contactActivities } from "@/lib/db";
import { sql } from "drizzle-orm";

const WEBHOOK_TOLERANCE_SECONDS = 300;

const TRACKED_EVENTS: Record<string, string> = {
    "email.sent": "sent",
    "email.delivered": "delivered",
    "email.delivery_delayed": "delayed",
    "email.bounced": "bounced",
    "email.complained": "complained",
    "email.opened": "opened",
    "email.clicked": "clicked",
};

function verifySvixSignature(
    payload: string,
    headers: Headers,
    secret: string
): boolean {
    const svixId = headers.get("svix-id");
    const svixTimestamp = headers.get("svix-timestamp");
    const svixSignature = headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
        return false;
    }

    const timestampNum = Number(svixTimestamp);
    if (!Number.isFinite(timestampNum)) {
        return false;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - timestampNum) > WEBHOOK_TOLERANCE_SECONDS) {
        return false;
    }

    const rawSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    const secretBytes = Buffer.from(rawSecret, "base64");
    const signedContent = `${svixId}.${svixTimestamp}.${payload}`;
    const expectedSig = crypto
        .createHmac("sha256", secretBytes)
        .update(signedContent)
        .digest("base64");

    const expectedBuf = Buffer.from(expectedSig);

    return svixSignature.split(" ").some((part) => {
        const [, sig] = part.split(",");
        if (!sig) return false;
        const sigBuf = Buffer.from(sig);
        if (sigBuf.length !== expectedBuf.length) return false;
        return crypto.timingSafeEqual(sigBuf, expectedBuf);
    });
}

export async function POST(req: Request) {
    try {
        const rawBody = await req.text();
        const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim();

        if (!webhookSecret) {
            if (process.env.NODE_ENV === "production") {
                return NextResponse.json(
                    { error: "RESEND_WEBHOOK_SECRET is required in production" },
                    { status: 401 }
                );
            }
        } else {
            const valid = verifySvixSignature(rawBody, req.headers, webhookSecret);
            if (!valid) {
                return NextResponse.json(
                    { error: "Invalid webhook signature" },
                    { status: 401 }
                );
            }
        }

        const event = JSON.parse(rawBody) as {
            type?: string;
            created_at?: string;
            data?: {
                email_id?: string;
                bounce?: { message?: string; type?: string };
                click?: { link?: string };
            };
        };

        const eventType = event.type;
        const emailId = event.data?.email_id;

        if (!eventType || !emailId) {
            return NextResponse.json({ message: "Ignored malformed payload" });
        }

        const deliveryStatus = TRACKED_EVENTS[eventType];
        if (!deliveryStatus) {
            return NextResponse.json({ message: `Ignored event type: ${eventType}` });
        }

        const statusPatch: Record<string, unknown> = {
            delivery_status: deliveryStatus,
            last_event: eventType,
            last_event_at: event.created_at || new Date().toISOString(),
        };

        if (event.data?.bounce?.message) {
            statusPatch.bounce_reason = event.data.bounce.message;
        }
        if (event.data?.click?.link) {
            statusPatch.last_clicked_link = event.data.click.link;
        }

        const patchJson = JSON.stringify(statusPatch);

        await Promise.all([
            db
                .update(messages)
                .set({
                    metadata: sql`COALESCE(${messages.metadata}, '{}'::jsonb) || ${patchJson}::jsonb`,
                })
                .where(sql`${messages.metadata}->>'resend_id' = ${emailId}`),
            db
                .update(contactActivities)
                .set({
                    metadata: sql`COALESCE(${contactActivities.metadata}, '{}'::jsonb) || ${patchJson}::jsonb`,
                })
                .where(sql`${contactActivities.metadata}->>'provider_id' = ${emailId}`),
        ]);

        return NextResponse.json({ success: true, status: deliveryStatus });
    } catch (error) {
        console.error("Resend webhook processing error:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}
