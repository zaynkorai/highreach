import { getSessionWithRole } from "@/lib/auth/session";
import { auth } from "@/lib/auth/auth";
import { db, users } from "@/lib/db";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Accept a team invitation via Better Auth invitation ID.
 * GET /api/tenant/invite/accept?token=<invitationId>
 */
export async function GET(request: NextRequest) {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
        return NextResponse.redirect(new URL("/login?error=invalid_invite", request.url));
    }

    const session = await getSessionWithRole();

    if (!session) {
        const signupUrl = new URL("/signup", request.url);
        signupUrl.searchParams.set("invite", token);
        return NextResponse.redirect(signupUrl);
    }

    try {
        const result = await auth.api.acceptInvitation({
            headers: request.headers,
            body: {
                invitationId: token,
            },
        });

        const orgId = result?.invitation?.organizationId;
        const role = result?.invitation?.role || "member";

        if (orgId) {
            await db
                .update(users)
                .set({
                    tenantId: orgId,
                    role,
                    onboardingCompleted: true,
                    updatedAt: new Date(),
                })
                .where(eq(users.id, session.user.id));

            await auth.api.setActiveOrganization({
                headers: request.headers,
                body: { organizationId: orgId },
            });
        }

        return NextResponse.redirect(new URL("/dashboard", request.url));
    } catch {
        return NextResponse.redirect(new URL("/login?error=invite_expired", request.url));
    }
}
