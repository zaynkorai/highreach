import { type NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function updateSession(request: NextRequest) {
    const response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    const sessionCookie = getSessionCookie(request);
    const pathname = request.nextUrl.pathname;

    // Protect /dashboard and /onboarding routes
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding")) {
        if (!sessionCookie) {
            const loginUrl = new URL("/login", request.url);
            loginUrl.searchParams.set("redirect", pathname);
            return NextResponse.redirect(loginUrl);
        }
    }

    // If logged in and visiting auth pages, redirect to /dashboard
    const normalizedPath = pathname.replace(/\/$/, "") || "/";
    const isAuthRoute =
        normalizedPath === "/login" ||
        normalizedPath === "/signup" ||
        normalizedPath === "/forgot-password";

    if (sessionCookie && isAuthRoute && request.nextUrl.searchParams.get("session_expired") !== "1") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return response;
}
