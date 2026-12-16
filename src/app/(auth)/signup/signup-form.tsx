"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signupAction } from "@/lib/auth/actions";
import { Eye, EyeOff, ShieldCheck, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function getReadableError(message: string): string {
    const errorMap: Record<string, string> = {
        "Invalid login credentials": "Incorrect email or password",
        "Email not confirmed": "Please check your email to confirm your account",
        "User already registered": "An account with this email already exists",
        "Password should be at least 6 characters": "Password must be at least 8 characters",
        "Unable to validate email address: invalid format": "Please enter a valid email address",
        "Email rate limit exceeded": "Too many attempts. Please wait a few minutes and try again.",
        "over_email_send_rate_limit": "Too many attempts. Please wait a few minutes and try again.",
        "Signup requires a valid password": "Please enter a password",
        "Anonymous sign-ins are disabled": "Please enter your email and password",
    };

    for (const [key, value] of Object.entries(errorMap)) {
        if (message.toLowerCase().includes(key.toLowerCase())) {
            return value;
        }
    }

    if (message.toLowerCase().includes("rate limit")) {
        return "Too many attempts. Please wait a few minutes and try again.";
    }

    if (message.toLowerCase().includes("invalid") && message.toLowerCase().includes("email")) {
        return "Please enter a valid email address (e.g., you@firm.com)";
    }

    return message;
}

interface PasswordRule {
    id: string;
    label: string;
    test: (pw: string) => boolean;
}

const PASSWORD_RULES: PasswordRule[] = [
    { id: "length", label: "8–128 characters", test: (pw) => pw.length >= 8 && pw.length <= 128 },
    { id: "upper", label: "One uppercase letter (A–Z)", test: (pw) => /[A-Z]/.test(pw) },
    { id: "lower", label: "One lowercase letter (a–z)", test: (pw) => /[a-z]/.test(pw) },
    { id: "number", label: "One number (0–9)", test: (pw) => /[0-9]/.test(pw) },
    { id: "special", label: "One special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export function SignupForm() {
    const searchParams = useSearchParams();
    const inviteToken = searchParams.get("invite");

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);

    const passwordChecks = useMemo(
        () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })),
        [password]
    );

    const passedCount = useMemo(
        () => passwordChecks.filter((r) => r.passed).length,
        [passwordChecks]
    );

    const strengthMeta = useMemo(() => {
        if (passedCount <= 2) {
            return { label: "Weak", segments: 1, barClass: "bg-red-500", textClass: "text-red-600 dark:text-red-400" };
        }
        if (passedCount === 3) {
            return { label: "Fair", segments: 2, barClass: "bg-amber-500", textClass: "text-amber-600 dark:text-amber-400" };
        }
        if (passedCount === 4) {
            return { label: "Good", segments: 3, barClass: "bg-lime-600", textClass: "text-lime-700 dark:text-lime-400" };
        }
        return { label: "Strong", segments: 4, barClass: "bg-emerald-600", textClass: "text-emerald-700 dark:text-emerald-400" };
    }, [passedCount]);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!agreedToTerms) return;

        setIsLoading(true);
        setError(null);

        if (passedCount < PASSWORD_RULES.length) {
            setError("Please meet all password requirements before continuing.");
            setIsLoading(false);
            return;
        }

        const formData = new FormData(e.currentTarget);
        const res = await signupAction(formData);

        if (!res.success) {
            setError(getReadableError(res.error || "Failed to create account"));
            setIsLoading(false);
            return;
        }

        toast.success("Account created successfully");
        window.location.href = inviteToken ? "/dashboard" : "/onboarding";
    }

    function handleSocialAuth(provider: "Google" | "Apple") {
        toast.info(`${provider} sign-up is not configured yet. Please use Work email.`);
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {inviteToken && (
                <div className="p-3.5 bg-[#D94826]/10 border border-[#D94826]/20 rounded-xl flex items-start gap-2.5 text-xs text-[#C84B16] font-medium">
                    <Users className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                        <div className="font-semibold text-[13px]">Team Workspace Invitation</div>
                        <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
                            Create your account below to accept your invitation and join the workspace.
                        </p>
                    </div>
                </div>
            )}

            {inviteToken && <input type="hidden" name="inviteToken" value={inviteToken} />}

            {error && (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-sm p-3 rounded-xl">
                    {error}
                </div>
            )}

            <div className="space-y-1.5">
                <label htmlFor="fullName" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Full name
                </label>
                <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Your name"
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                />
            </div>

            <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Work email
                </label>
                <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@firm.com"
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                />
            </div>

            <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Password
                </label>
                <div className="relative">
                    <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        maxLength={128}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                    >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                </div>

                {/* Dynamic Password Strength Meter */}
                {password.length > 0 && (
                    <div className="pt-2 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-500 dark:text-zinc-400 font-medium">
                                Password Strength:{" "}
                                <span className={cn("font-semibold", strengthMeta.textClass)}>
                                    {strengthMeta.label}
                                </span>
                            </span>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                            {[0, 1, 2, 3].map((segment) => (
                                <div
                                    key={segment}
                                    className={cn(
                                        "h-1.5 rounded-full transition-colors",
                                        segment < strengthMeta.segments
                                            ? strengthMeta.barClass
                                            : "bg-zinc-200 dark:bg-zinc-800"
                                    )}
                                />
                            ))}
                        </div>

                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 pt-0.5">
                            {passwordChecks.map((rule) => (
                                <li
                                    key={rule.id}
                                    className={cn(
                                        "flex items-center gap-1.5 text-xs transition-colors",
                                        rule.passed
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : "text-zinc-500 dark:text-zinc-400"
                                    )}
                                >
                                    {rule.passed ? (
                                        <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                        <X className="w-3.5 h-3.5 shrink-0 text-red-500" />
                                    )}
                                    <span>{rule.label}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Terms & Privacy Checkbox */}
            <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                <input
                    type="checkbox"
                    required
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#C84B16] focus:ring-[#D94826] accent-[#C84B16]"
                />
                <span className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    I have read and agree to the{" "}
                    <Link
                        href="/terms"
                        className="text-[#C84B16] hover:underline font-medium"
                    >
                        Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                        href="/privacy"
                        className="text-[#C84B16] hover:underline font-medium"
                    >
                        Privacy Policy
                    </Link>
                    .
                </span>
            </label>

            <button
                type="submit"
                disabled={!agreedToTerms || isLoading}
                className="w-full rounded-full bg-[#C84B16] hover:bg-[#b54212] text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            >
                {inviteToken
                    ? isLoading
                        ? "Joining workspace..."
                        : "Accept & Join Workspace"
                    : isLoading
                    ? "Creating account..."
                    : "Create account"}
            </button>

            {/* OR Divider */}
            <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-zinc-200 dark:border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white dark:bg-zinc-900 px-3 text-zinc-400 font-medium">
                        OR
                    </span>
                </div>
            </div>

            {/* Social Auth Buttons */}
            <div className="space-y-2.5">
                <button
                    type="button"
                    onClick={() => handleSocialAuth("Google")}
                    className="w-full flex items-center justify-center gap-2.5 rounded-full border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 py-2.5 px-4 text-sm font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                            fill="#34A853"
                            d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                        />
                        <path
                            fill="#FBBC05"
                            d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                        />
                        <path
                            fill="#EA4335"
                            d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                    </svg>
                    Sign up with Google
                </button>

                <button
                    type="button"
                    onClick={() => handleSocialAuth("Apple")}
                    className="w-full flex items-center justify-center gap-2.5 rounded-full border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 py-2.5 px-4 text-sm font-medium text-zinc-800 dark:text-zinc-200 transition-colors"
                >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                    </svg>
                    Sign up with Apple
                </button>
            </div>
        </form>
    );
}
