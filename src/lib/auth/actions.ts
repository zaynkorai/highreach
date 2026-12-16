"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth, getAppUrl } from "./auth";
import { db, invitations, members, users } from "@/lib/db";
import { logAuditEvent, AUDIT_ACTIONS } from "@/lib/audit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loginAction(formData: FormData) {
    try {
        const email = (formData.get("email") as string)?.toLowerCase().trim();
        const password = formData.get("password") as string;

        if (!email || !password) {
            return { success: false, error: "Email and password are required" };
        }

        const reqHeaders = await headers();
        const result = await auth.api.signInEmail({
            headers: reqHeaders,
            body: {
                email,
                password,
            },
        });

        if (!result?.user) {
            return { success: false, error: "Invalid email or password" };
        }

        const [membership] = await db
            .select({ organizationId: members.organizationId })
            .from(members)
            .where(eq(members.userId, result.user.id))
            .limit(1);

        if (membership) {
            await logAuditEvent({
                tenantId: membership.organizationId,
                userId: result.user.id,
                action: AUDIT_ACTIONS.USER_SIGNED_IN,
                resourceType: "user",
                resourceId: result.user.id,
            });
        }

        return { success: true };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Invalid email or password";
        return { success: false, error: message };
    }
}

export async function signupAction(formData: FormData) {
    try {
        const email = (formData.get("email") as string)?.toLowerCase().trim();
        const password = formData.get("password") as string;
        const confirmPassword = (formData.get("confirmPassword") as string) || "";
        const fullName = (formData.get("fullName") as string)?.trim() || "";
        const businessName =
            (formData.get("businessName") as string)?.trim() ||
            (fullName ? `${fullName}'s Workspace` : `${email.split("@")[0]}'s Workspace`);
        const inviteToken = (formData.get("inviteToken") as string)?.trim();

        if (!email || !EMAIL_REGEX.test(email)) {
            return { success: false, error: "Please enter a valid email address" };
        }

        if (!password || password.length < 8) {
            return { success: false, error: "Password must be at least 8 characters" };
        }

        if (confirmPassword && password !== confirmPassword) {
            return { success: false, error: "Passwords do not match" };
        }

        if (!inviteToken && !businessName) {
            return { success: false, error: "All fields are required" };
        }

        if (inviteToken) {
            if (!UUID_REGEX.test(inviteToken)) {
                return { success: false, error: "Invalid invitation link" };
            }

            const [invite] = await db
                .select({
                    id: invitations.id,
                    email: invitations.email,
                    status: invitations.status,
                    expiresAt: invitations.expiresAt,
                })
                .from(invitations)
                .where(eq(invitations.id, inviteToken))
                .limit(1);

            if (!invite || invite.status !== "pending") {
                return { success: false, error: "Invitation is invalid or has already been used" };
            }

            if (invite.expiresAt <= new Date()) {
                return { success: false, error: "Invitation has expired" };
            }

            if (invite.email.toLowerCase() !== email) {
                return { success: false, error: "Please sign up with the email address that was invited" };
            }
        }

        const reqHeaders = await headers();
        const signupResult = await auth.api.signUpEmail({
            headers: reqHeaders,
            body: {
                email,
                password,
                name: fullName || email.split("@")[0],
                fullName: fullName || null,
            } as any,
        });

        if (!signupResult?.user) {
            return { success: false, error: "Failed to create account" };
        }

        const userId = signupResult.user.id;

        try {
            if (inviteToken) {
                const acceptResult = await auth.api.acceptInvitation({
                    headers: reqHeaders,
                    body: {
                        invitationId: inviteToken,
                    },
                });

                const orgId = acceptResult?.invitation?.organizationId;
                const role = acceptResult?.invitation?.role || "member";

                if (!orgId) {
                    throw new Error("Failed to accept invitation");
                }

                await db
                    .update(users)
                    .set({
                        tenantId: orgId,
                        role,
                        onboardingCompleted: true,
                        updatedAt: new Date(),
                    })
                    .where(eq(users.id, userId));

                await auth.api.setActiveOrganization({
                    headers: reqHeaders,
                    body: { organizationId: orgId },
                });

                await logAuditEvent({
                    tenantId: orgId,
                    userId,
                    action: AUDIT_ACTIONS.USER_SIGNED_UP,
                    resourceType: "user",
                    resourceId: userId,
                    metadata: { role, invited: true },
                });

                return { success: true };
            }

            // Create organization (tenant) for new owner
            const cleanSlug = businessName.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
            const uniqueSlug = `${cleanSlug}-${Date.now().toString(36)}`;

            const org = await auth.api.createOrganization({
                headers: reqHeaders,
                body: {
                    name: businessName,
                    slug: uniqueSlug,
                    userId,
                },
            });

            if (!org?.id) {
                throw new Error("Failed to create organization");
            }

            await db
                .update(users)
                .set({
                    tenantId: org.id,
                    role: "owner",
                    updatedAt: new Date(),
                })
                .where(eq(users.id, userId));

            await auth.api.setActiveOrganization({
                headers: reqHeaders,
                body: { organizationId: org.id },
            });

            await logAuditEvent({
                tenantId: org.id,
                userId,
                action: AUDIT_ACTIONS.USER_SIGNED_UP,
                resourceType: "user",
                resourceId: userId,
                metadata: { businessName },
            });

            return { success: true };
        } catch (provisionError) {
            await db.delete(users).where(eq(users.id, userId)).catch(() => {});
            throw provisionError;
        }
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to create account. Please try again.";
        return { success: false, error: message };
    }
}

export async function logoutAction() {
    try {
        const reqHeaders = await headers();
        const sessionData = await auth.api.getSession({ headers: reqHeaders });

        if (sessionData?.user) {
            const tenantId =
                (sessionData.session as { activeOrganizationId?: string | null })?.activeOrganizationId ||
                (sessionData.user as { tenantId?: string | null })?.tenantId;

            if (tenantId) {
                await logAuditEvent({
                    tenantId,
                    userId: sessionData.user.id,
                    action: AUDIT_ACTIONS.USER_SIGNED_OUT,
                    resourceType: "user",
                    resourceId: sessionData.user.id,
                });
            }
        }

        await auth.api.signOut({ headers: reqHeaders });
        return { success: true };
    } catch (error) {
        console.error("Logout error:", error);
        return { success: true };
    }
}

export async function requestPasswordResetAction(formData: FormData) {
    try {
        const email = (formData.get("email") as string)?.toLowerCase().trim();

        if (!email || !EMAIL_REGEX.test(email)) {
            return { success: false, error: "Please enter a valid email address" };
        }

        const appUrl = getAppUrl();

        await auth.api.requestPasswordReset({
            body: {
                email,
                redirectTo: `${appUrl}/reset-password`,
            },
        });

        return {
            success: true,
            message: "If an account exists with this email, you will receive password reset instructions shortly.",
        };
    } catch (error: any) {
        console.error("Password reset request error:", error);
        return {
            success: true,
            message: "If an account exists with this email, you will receive password reset instructions shortly.",
        };
    }
}

export async function resetPasswordAction(formData: FormData) {
    try {
        const token = (formData.get("token") as string)?.trim();
        const password = formData.get("password") as string;
        const confirmPassword = formData.get("confirmPassword") as string;

        if (!token) {
            return { success: false, error: "Invalid or missing reset token" };
        }

        if (!password || password.length < 8) {
            return { success: false, error: "Password must be at least 8 characters" };
        }

        if (password !== confirmPassword) {
            return { success: false, error: "Passwords do not match" };
        }

        await auth.api.resetPassword({
            body: {
                newPassword: password,
                token,
            },
        });

        return { success: true };
    } catch (error: any) {
        const message = error?.body?.message || error?.message || "Failed to reset password. Please try again.";
        return { success: false, error: message };
    }
}
