"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    Calendar,
    ChevronLeft,
    PhoneCall,
    Sparkles,
    UserCheck,
    BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthSplitShellProps {
    children: React.ReactNode;
    rightPanel: React.ReactNode;
    onBack?: () => void;
    backHref?: string;
    brandHref?: string;
}

export function AuthSplitShell({
    children,
    rightPanel,
    onBack,
    backHref,
    brandHref = "/login",
}: AuthSplitShellProps) {
    return (
        <div className="min-h-screen bg-[#f2f0ed] dark:bg-zinc-950 flex items-center justify-center p-4 sm:p-6 lg:p-8">
            <div className="w-full max-w-[1140px] bg-white dark:bg-zinc-900 rounded-[28px] shadow-[0_20px_60px_-24px_rgba(24,18,14,0.14)] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[700px]">
                {/* Left Form Pane */}
                <div className="flex flex-col justify-between p-7 sm:p-10 lg:p-12">
                    <div>
                        <div className="flex items-center justify-between mb-8">
                            <Link
                                href={brandHref}
                                className="inline-flex items-center gap-2.5 group/logo"
                            >
                                <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-[#D94826]/10 flex items-center justify-center border border-[#D94826]/20">
                                    <Image
                                        src="/icon.svg"
                                        alt="HighReach"
                                        width={24}
                                        height={24}
                                        className="object-contain"
                                    />
                                </div>
                                <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
                                    HighReach
                                </span>
                            </Link>

                            {onBack ? (
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    Go back
                                </button>
                            ) : backHref ? (
                                <Link
                                    href={backHref}
                                    className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    Go back
                                </Link>
                            ) : null}
                        </div>

                        {children}
                    </div>

                    {/* Footer */}
                    <footer className="mt-10 pt-4 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
                        <span>© {new Date().getFullYear()} HighReach</span>
                        <div className="flex items-center gap-2">
                            <Link
                                href="/privacy"
                                className="hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                            >
                                Privacy
                            </Link>
                            <span>·</span>
                            <Link
                                href="/terms"
                                className="hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                            >
                                Terms
                            </Link>
                        </div>
                    </footer>
                </div>

                {/* Right Warm Terracotta Panel (Desktop) */}
                <div className="hidden lg:flex p-3.5">
                    <div className="w-full h-full rounded-[22px] relative overflow-hidden flex flex-col justify-between p-8 text-white bg-[radial-gradient(ellipse_at_top_right,_#e06236_0%,_#c84b1f_42%,_#8a3e28_82%,_#5c382c_100%)]">
                        {/* Subtle noise/highlight overlay */}
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.14),transparent_50%)]" />
                        <div className="relative z-10 flex flex-col justify-between h-full">
                            {rightPanel}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

interface SetupProgressPanelProps {
    stepNumber: number;
    totalSteps?: number;
    stageLabel: string;
    visual: React.ReactNode;
    tags: string[];
    title: string;
    description: string;
}

export function SetupProgressPanel({
    stepNumber,
    totalSteps = 5,
    stageLabel,
    visual,
    tags,
    title,
    description,
}: SetupProgressPanelProps) {
    return (
        <>
            {/* Top Pills */}
            <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    HighReach
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95">
                    Step {stepNumber} of {totalSteps} · {stageLabel}
                </div>
            </div>

            {/* Center Contextual Visual */}
            <div className="my-auto py-8 flex items-center justify-center">
                {visual}
            </div>

            {/* Bottom Summary + Progress Dots */}
            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    {tags.map((tag) => (
                        <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-medium text-white/95"
                        >
                            {tag}
                        </span>
                    ))}
                </div>

                <div className="rounded-2xl bg-black/20 backdrop-blur-md border border-white/15 p-5">
                    <h2 className="text-lg font-semibold tracking-tight text-white mb-1.5">
                        {title}
                    </h2>
                    <p className="text-sm text-white/80 leading-relaxed">
                        {description}
                    </p>
                </div>

                {/* Progress Dots */}
                <div className="flex items-center gap-1.5 pt-1" aria-label={`Step ${stepNumber} of ${totalSteps}`}>
                    {Array.from({ length: totalSteps }).map((_, idx) => {
                        const isActive = idx + 1 === stepNumber;
                        const isCompleted = idx + 1 < stepNumber;
                        return (
                            <span
                                key={idx}
                                className={cn(
                                    "h-1.5 rounded-full transition-all duration-300",
                                    isActive
                                        ? "w-7 bg-white"
                                        : isCompleted
                                        ? "w-1.5 bg-white/80"
                                        : "w-1.5 bg-white/35"
                                )}
                            />
                        );
                    })}
                </div>
            </div>
        </>
    );
}

const CAROUSEL_SLIDES = [
    {
        tags: ["AI receptionist", "Answers 24/7"],
        heading: "Every call answered, even at 2 AM.",
        body: "Your agent greets callers, answers questions from your knowledge base and books appointments while you work.",
        visual: (
            <div className="w-full max-w-[340px] space-y-3">
                <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-4 shadow-lg">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                                <PhoneCall className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <p className="text-xs text-white/75 font-medium">
                                    Incoming call · 2:04 AM
                                </p>
                                <p className="text-sm font-semibold text-white">
                                    Answered by Lisa
                                </p>
                            </div>
                        </div>
                        <div className="flex items-end gap-0.5 h-5">
                            {[40, 85, 60, 100, 50].map((h, i) => (
                                <span
                                    key={i}
                                    style={{ height: `${h}%` }}
                                    className="w-1 rounded-full bg-white/90"
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-3.5 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-400/20 border border-emerald-300/30 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-emerald-200" />
                    </div>
                    <p className="text-xs font-medium text-white/95">
                        Booked Free consultation · Tue 10:00 AM
                    </p>
                </div>
            </div>
        ),
    },
    {
        tags: ["Escalations", "Call forwarding"],
        heading: "Hand off to a person the moment a caller asks.",
        body: "Set trigger phrases and a forwarding number. Calls that need you land in Escalations with a summary.",
        visual: (
            <div className="w-full max-w-[340px] space-y-3">
                <div className="rounded-2xl rounded-bl-sm bg-white/15 backdrop-blur-md border border-white/25 px-4 py-3 text-sm font-medium text-white">
                    “Can I speak to a real person?”
                </div>
                <div className="rounded-2xl bg-black/25 backdrop-blur-md border border-white/20 p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                        <UserCheck className="w-3.5 h-3.5" />
                        Escalated · trigger “real person”
                    </div>
                    <p className="text-sm font-semibold text-white">
                        Forwarded to Samir
                    </p>
                    <p className="text-xs text-white/80 leading-relaxed">
                        Wants a quote for monthly bookkeeping. Prefers a call back after 5 PM.
                    </p>
                </div>
            </div>
        ),
    },
    {
        tags: ["Call logs", "Analytics"],
        heading: "See what callers want, hour by hour.",
        body: "Transcripts, recordings and AI summaries for every call, plus the hours your phone rings most.",
        visual: (
            <div className="w-full max-w-[340px] rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-xs text-white/75">Calls by hour · this week</p>
                        <p className="text-sm font-semibold text-white">Busiest 6–7 PM</p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-xs font-semibold text-emerald-100">
                        <BarChart3 className="w-3 h-3" />
                        +18%
                    </span>
                </div>
                <div className="grid grid-cols-10 items-end gap-1.5 h-24 pt-2">
                    {[28, 42, 35, 58, 48, 65, 52, 74, 100, 62].map((val, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                            <div
                                style={{ height: `${val}%` }}
                                className={cn(
                                    "w-full rounded-t-md transition-all",
                                    idx === 8 ? "bg-white" : "bg-white/35"
                                )}
                            />
                            <span className="text-[10px] text-white/70">
                                {(idx + 9) % 12 || 12}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        ),
    },
];

export function AuthMarketingCarousel() {
    const [activeIndex, setActiveIndex] = useState(0);
    const slide = CAROUSEL_SLIDES[activeIndex];

    const goPrev = () =>
        setActiveIndex((prev) => (prev === 0 ? CAROUSEL_SLIDES.length - 1 : prev - 1));
    const goNext = () =>
        setActiveIndex((prev) => (prev === CAROUSEL_SLIDES.length - 1 ? 0 : prev + 1));

    return (
        <>
            {/* Top Pills */}
            <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    HighReach
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95">
                    AI voice receptionist
                </div>
            </div>

            {/* Center Mock UI */}
            <div className="my-auto py-8 flex items-center justify-center">
                {slide.visual}
            </div>

            {/* Bottom Summary + Controls */}
            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    {slide.tags.map((tag) => (
                        <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-medium text-white/95"
                        >
                            {tag}
                        </span>
                    ))}
                </div>

                <div className="rounded-2xl bg-black/20 backdrop-blur-md border border-white/15 p-5">
                    <h2 className="text-lg font-semibold tracking-tight text-white mb-1.5">
                        {slide.heading}
                    </h2>
                    <p className="text-sm text-white/80 leading-relaxed">
                        {slide.body}
                    </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                        {CAROUSEL_SLIDES.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setActiveIndex(idx)}
                                aria-label={`Show slide ${idx + 1}`}
                                className={cn(
                                    "h-1.5 rounded-full transition-all duration-300",
                                    idx === activeIndex
                                        ? "w-7 bg-white"
                                        : "w-1.5 bg-white/40 hover:bg-white/60"
                                )}
                            />
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous slide"
                            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next slide"
                            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition-colors"
                        >
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
