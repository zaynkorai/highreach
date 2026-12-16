import Link from "next/link";
import { Suspense } from "react";
import { AuthSplitShell, AuthMarketingCarousel } from "@/components/auth/auth-shell";
import { SignupForm } from "./signup-form";

export const dynamic = "force-dynamic";

export default function SignupPage() {
    return (
        <AuthSplitShell rightPanel={<AuthMarketingCarousel />} brandHref="/login">
            <div className="mb-7">
                <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                    Create your account
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Tell us who you are so you can log in later.
                </p>
            </div>

            <Suspense
                fallback={
                    <div className="h-64 flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-[#D94826] border-t-transparent rounded-full animate-spin" />
                    </div>
                }
            >
                <SignupForm />
            </Suspense>

            <div className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Already have an account?{" "}
                <Link
                    href="/login"
                    className="text-[#C84B16] hover:text-[#a83d10] dark:text-[#e06236] font-semibold transition-colors"
                >
                    Log in
                </Link>
            </div>
        </AuthSplitShell>
    );
}
