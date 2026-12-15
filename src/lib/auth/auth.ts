import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { defaultAc, ownerAc, memberAc } from "better-auth/plugins/organization/access";
import { db, users, sessions, accounts, verifications, tenants, members, invitations } from "@/lib/db";
import { resend, isResendConfigured, getResendFromEmail } from "@/lib/resend";
import { resolveAppUrl } from "./url";

export function getAppUrl(): string {
    return resolveAppUrl();
}

function getAuthSecret(): string | undefined {
    const secret =
        process.env.BETTER_AUTH_SECRET ||
        process.env.AUTH_SECRET ||
        process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === "production") {
        throw new Error("BETTER_AUTH_SECRET environment variable must be set in production");
    }
    return secret;
}

const adminAc = defaultAc.newRole({
    organization: ["update"],
    invitation: ["create", "cancel"],
    member: [],
    team: [],
    ac: ["read"],
});

const appUrl = getAppUrl();

export const auth = betterAuth({
    secret: getAuthSecret(),
    baseURL: appUrl,
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            user: users,
            session: sessions,
            account: accounts,
            verification: verifications,
            organization: tenants,
            member: members,
            invitation: invitations,
        },
    }),
    advanced: {
        database: {
            generateId: "uuid",
        },
    },
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        async sendResetPassword({ user, url }) {
            if (isResendConfigured()) {
                try {
                    await resend.emails.send({
                        from: getResendFromEmail(),
                        to: user.email,
                        subject: "Reset your HighReach password",
                        html: `
                            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
                                <h2 style="color: #111; margin-bottom: 16px;">Reset Your HighReach Password</h2>
                                <p style="color: #444; font-size: 15px; line-height: 1.5;">
                                    A password reset request was received for your HighReach account. Click the button below to choose a new password.
                                </p>
                                <div style="margin: 28px 0;">
                                    <a href="${url}" style="background-color: #d94826; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
                                        Reset Password
                                    </a>
                                </div>
                                <p style="color: #888; font-size: 13px; line-height: 1.4;">
                                    This link will expire in 60 minutes. If you did not request this, you can safely ignore this email.<br/>
                                    Link URL: <a href="${url}" style="color: #d94826;">${url}</a>
                                </p>
                            </div>
                        `,
                    });
                } catch (err) {
                    console.warn("Could not dispatch password reset email via Resend:", err);
                }
            } else {
                console.log(`[HighReach Dev Auth] Password reset link for ${user.email}: ${url}`);
            }
        },
    },
    user: {
        additionalFields: {
            tenantId: {
                type: "string",
                required: false,
            },
            fullName: {
                type: "string",
                required: false,
            },
            role: {
                type: "string",
                required: false,
                defaultValue: "member",
            },
            onboardingCompleted: {
                type: "boolean",
                required: false,
                defaultValue: false,
            },
            onboardingStep: {
                type: "number",
                required: false,
                defaultValue: 1,
            },
            industry: {
                type: "string",
                required: false,
            },
            roleInCompany: {
                type: "string",
                required: false,
            },
        },
    },
    plugins: [
        organization({
            roles: {
                owner: ownerAc,
                admin: adminAc,
                member: memberAc,
            },
            schema: {
                organization: {
                    additionalFields: {
                        phoneNumber: {
                            type: "string",
                            required: false,
                        },
                        industry: {
                            type: "string",
                            required: false,
                            defaultValue: "general",
                        },
                    },
                },
            },
            async sendInvitationEmail(data) {
                const inviteLink = `${appUrl}/signup?invite=${data.id}&email=${encodeURIComponent(data.email)}`;
                if (isResendConfigured()) {
                    try {
                        await resend.emails.send({
                            from: getResendFromEmail(),
                            to: data.email,
                            subject: `You've been invited to join ${data.organization.name} on HighReach`,
                            html: `
                                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
                                    <h2 style="color: #111; margin-bottom: 16px;">Join ${data.organization.name} on HighReach</h2>
                                    <p style="color: #444; font-size: 15px; line-height: 1.5;">
                                        ${data.inviter.user.name || data.inviter.user.email} invited you to join <strong>${data.organization.name}</strong> as a <strong>${data.role}</strong>.
                                    </p>
                                    <div style="margin: 28px 0;">
                                        <a href="${inviteLink}" style="background-color: #d94826; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
                                            Accept Invitation
                                        </a>
                                    </div>
                                    <p style="color: #888; font-size: 13px; line-height: 1.4;">
                                        Link URL: <a href="${inviteLink}" style="color: #d94826;">${inviteLink}</a>
                                    </p>
                                </div>
                            `,
                        });
                    } catch (err) {
                        console.warn("Could not dispatch invitation email via Resend:", err);
                    }
                } else {
                    console.log(`[HighReach Dev Auth] Invitation link for ${data.email}: ${inviteLink}`);
                }
            },
        }),
        nextCookies(),
    ],
});

export type Auth = typeof auth;
