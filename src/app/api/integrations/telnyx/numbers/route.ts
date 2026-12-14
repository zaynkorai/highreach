import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionWithRole } from "@/lib/auth/session";
import { telnyx, normalizePhone } from "@/lib/telnyx";
import { db, tenants } from "@/lib/db";
import { and, eq, ne, or } from "drizzle-orm";

const assignOrOrderSchema = z.object({
    phoneNumber: z.string().min(7, "Valid phone number is required"),
    action: z.enum(["order", "assign"]).default("order"),
    messagingProfileId: z.string().optional(),
});

export async function GET(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "owner" && session.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!telnyx) {
        return NextResponse.json(
            { error: "TELNYX_API_KEY is not configured on the server" },
            { status: 503 }
        );
    }

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "available";
    const areaCode = searchParams.get("areaCode")?.trim() || undefined;
    const countryCode = (searchParams.get("countryCode") || "US").toUpperCase();

    try {
        if (mode === "owned") {
            const owned: Array<{
                id?: string;
                phone_number?: string;
                status?: string;
                messaging_profile_id?: string | null;
            }> = [];
            for await (const num of telnyx.phoneNumbers.list({ page: { size: 25 } })) {
                owned.push({
                    id: num.id,
                    phone_number: num.phone_number,
                    status: num.status,
                    messaging_profile_id: num.messaging_profile_id,
                });
                if (owned.length >= 25) break;
            }
            return NextResponse.json({ numbers: owned });
        }

        const res = await telnyx.availablePhoneNumbers.list({
            filter: {
                country_code: countryCode,
                ...(areaCode ? { national_destination_code: areaCode } : {}),
                features: ["sms"],
                limit: 10,
            },
        });

        const numbers = (res.data || []).map((n) => ({
            phone_number: n.phone_number,
            region: n.region_information?.find((r) => r.region_type === "location")?.region_name ||
                n.region_information?.find((r) => r.region_type === "state")?.region_name ||
                countryCode,
            monthly_cost: n.cost_information?.monthly_cost,
            currency: n.cost_information?.currency || "USD",
            features: (n.features || []).map((f) => f.name).filter(Boolean),
        }));

        return NextResponse.json({ numbers });
    } catch (error: any) {
        console.error("Telnyx number lookup error:", error);
        return NextResponse.json(
            { error: error?.message || "Failed to query Telnyx numbers" },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    const session = await getSessionWithRole();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "owner" && session.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!telnyx) {
        return NextResponse.json(
            { error: "TELNYX_API_KEY is not configured on the server" },
            { status: 503 }
        );
    }

    try {
        const body = await req.json();
        const parsed = assignOrOrderSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid request" },
                { status: 400 }
            );
        }

        const formattedPhone = normalizePhone(parsed.data.phoneNumber);
        const strippedPhone = formattedPhone.replace(/^\+1/, "");

        const [claimedByOther] = await db
            .select({ id: tenants.id })
            .from(tenants)
            .where(
                and(
                    ne(tenants.id, session.tenantId),
                    or(
                        eq(tenants.phoneNumber, formattedPhone),
                        eq(tenants.phoneNumber, strippedPhone)
                    )
                )
            )
            .limit(1);

        if (claimedByOther) {
            return NextResponse.json(
                { error: "This phone number is already assigned to another workspace" },
                { status: 409 }
            );
        }

        const messagingProfileId =
            parsed.data.messagingProfileId || process.env.TELNYX_MESSAGING_PROFILE_ID;

        let orderId: string | undefined;

        if (parsed.data.action === "order") {
            const order = await telnyx.numberOrders.create({
                phone_numbers: [{ phone_number: formattedPhone }],
                ...(messagingProfileId ? { messaging_profile_id: messagingProfileId } : {}),
            });
            orderId = order.data?.id;
        }

        await db
            .update(tenants)
            .set({ phoneNumber: formattedPhone, updatedAt: new Date() })
            .where(eq(tenants.id, session.tenantId));

        return NextResponse.json({
            success: true,
            phoneNumber: formattedPhone,
            orderId,
        });
    } catch (error: any) {
        console.error("Telnyx number provisioning error:", error);
        return NextResponse.json(
            { error: error?.message || "Failed to provision phone number" },
            { status: 500 }
        );
    }
}
