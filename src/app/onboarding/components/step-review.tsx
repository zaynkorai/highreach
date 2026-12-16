"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, CheckCircle2, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfileReviewData } from "@/stores/onboarding-store";
import { toast } from "sonner";

interface StepReviewProps {
    profile: ProfileReviewData;
    onChange: (data: Partial<ProfileReviewData>) => void;
    onComplete: () => Promise<void>;
    isSubmitting: boolean;
}

export function StepReview({
    profile,
    onChange,
    onComplete,
    isSubmitting,
}: StepReviewProps) {
    const [tab, setTab] = useState<"preview" | "edit">("preview");
    const [copied, setCopied] = useState(false);

    const wordCount = useMemo(() => {
        const trimmed = profile.profileMarkdown.trim();
        if (!trimmed) return 0;
        return trimmed.split(/\s+/).length;
    }, [profile.profileMarkdown]);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(profile.profileMarkdown);
            setCopied(true);
            toast.success("Copied company profile");
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error("Unable to copy to clipboard");
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        await onComplete();
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="mb-4">
                <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                    Review your company profile
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Built from {profile.sourceDomain || "your source"}. Your agent answers every call using this profile, so check it before you continue.
                </p>
            </div>

            {/* Profile Viewer / Editor Card */}
            <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-950 overflow-hidden">
                {/* Header Toolbar */}
                <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-zinc-900/50">
                    <div className="inline-flex rounded-lg bg-zinc-200/70 dark:bg-zinc-800 p-0.5">
                        <button
                            type="button"
                            onClick={() => setTab("preview")}
                            className={cn(
                                "px-3 py-1 rounded-md text-xs font-semibold transition-all",
                                tab === "preview"
                                    ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-xs"
                                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                            )}
                        >
                            Preview
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab("edit")}
                            className={cn(
                                "px-3 py-1 rounded-md text-xs font-semibold transition-all",
                                tab === "edit"
                                    ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-xs"
                                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                            )}
                        >
                            Edit
                        </button>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>{wordCount} words</span>
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white transition-colors"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                            Copy
                        </button>
                    </div>
                </div>

                {/* Body */}
                {tab === "preview" ? (
                    <div className="p-4 max-h-[260px] overflow-y-auto space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                        {profile.profileMarkdown.split("\n").map((line, i) => {
                            if (line.startsWith("# ")) {
                                return (
                                    <h3 key={i} className="text-base font-bold text-zinc-900 dark:text-white">
                                        {line.slice(2)}
                                    </h3>
                                );
                            }
                            if (line.startsWith("## ")) {
                                return (
                                    <h4 key={i} className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 pt-2">
                                        {line.slice(3)}
                                    </h4>
                                );
                            }
                            if (line.startsWith("- ")) {
                                return (
                                    <p key={i} className="text-xs leading-relaxed pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[#C84B16]">
                                        {line.slice(2)}
                                    </p>
                                );
                            }
                            if (!line.trim()) return <div key={i} className="h-1" />;
                            return (
                                <p key={i} className="text-xs leading-relaxed">
                                    {line.replace(/\*\*/g, "")}
                                </p>
                            );
                        })}
                    </div>
                ) : (
                    <textarea
                        aria-label="Edit company profile markdown"
                        value={profile.profileMarkdown}
                        onChange={(e) => onChange({ profileMarkdown: e.target.value })}
                        rows={11}
                        className="w-full p-4 bg-white dark:bg-zinc-950 font-mono text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none resize-none"
                    />
                )}
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {tab === "preview"
                    ? "Missing something, like prices or your address? Add it in Edit. You can update this later in Knowledge base."
                    : "Standard Markdown — headings, bold, bullet lists, and links are all supported."}
            </p>

            <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C84B16] hover:bg-[#b54212] text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition-all disabled:opacity-50"
            >
                {isSubmitting ? "Saving…" : "Looks good, continue"}
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
        </form>
    );
}

export function ProfileReviewVisual() {
    const items = ["Identity", "Services", "Hours", "FAQs"];
    return (
        <div className="w-full max-w-[320px] rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 shadow-lg space-y-3">
            <p className="text-sm font-semibold text-white">Company profile</p>
            <div className="space-y-2">
                {items.map((item) => (
                    <div
                        key={item}
                        className="flex items-center gap-2.5 rounded-xl bg-black/15 border border-white/10 px-3 py-2 text-xs font-medium text-white/95"
                    >
                        <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>{item}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
