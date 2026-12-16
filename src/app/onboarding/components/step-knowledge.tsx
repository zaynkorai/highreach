"use client";

import { useEffect, useRef, useState } from "react";
import {
    ArrowRight,
    CheckCircle2,
    FileText,
    Globe,
    Loader2,
    Sparkles,
    UploadCloud,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    CompanySetupData,
    KnowledgeSourceMode,
    KnowledgeSetupData,
} from "@/stores/onboarding-store";
import { toast } from "sonner";

interface StepKnowledgeProps {
    company: CompanySetupData;
    initialData: KnowledgeSetupData;
    onChange: (data: Partial<KnowledgeSetupData>) => void;
    onAnalyzed: (sourceDomain: string, generatedMarkdown: string) => Promise<void>;
}

const ANALYSIS_STAGES = [
    { id: 1, label: "Searching", detail: "Finding official sources" },
    { id: 2, label: "Researching", detail: "Extracting services & FAQs" },
    { id: 3, label: "Building", detail: "Assembling company profile" },
];

function buildProfileMarkdown(
    company: CompanySetupData,
    sourceLabel: string,
    mode: KnowledgeSourceMode
): string {
    const name = company.companyName.trim() || "Your Company";
    const industry = company.industry || "General Services";
    const services =
        company.serviceLines.length > 0
            ? company.serviceLines.map((s) => `- ${s}`).join("\n")
            : "- Core consultations & client support";

    return `# ${name}

**Industry:** ${industry}  
**Team size:** ${company.companySize || "Not specified"}  
**Source:** ${mode === "website" ? `https://${sourceLabel}` : sourceLabel}

## Overview
${name} provides ${industry.toLowerCase()} solutions tailored to client needs. Your AI agent uses this profile to answer inbound calls, qualify leads, and book appointments accurately.

## Services
${services}

## Business Hours
- Monday – Friday: 9:00 AM – 5:00 PM
- Weekends: By appointment

## Frequently Asked Questions
- **How can I schedule a consultation?** Callers can book directly through the front desk agent or request a callback.
- **Can I speak with a team member?** Urgent inquiries can be escalated to your team with a full call summary.`;
}

export function StepKnowledge({
    company,
    initialData,
    onChange,
    onAnalyzed,
}: StepKnowledgeProps) {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisStage, setAnalysisStage] = useState(1);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!isAnalyzing) return;

        const t1 = setTimeout(() => setAnalysisStage(2), 750);
        const t2 = setTimeout(() => setAnalysisStage(3), 1500);
        const t3 = setTimeout(async () => {
            const cleanDomain =
                initialData.sourceMode === "website"
                    ? initialData.websiteUrl
                          .trim()
                          .replace(/^https?:\/\//i, "")
                          .replace(/\/+$/, "")
                    : initialData.uploadedFileNames[0] || "Uploaded documents";

            const markdown = buildProfileMarkdown(company, cleanDomain, initialData.sourceMode);
            await onAnalyzed(cleanDomain, markdown);
            setIsAnalyzing(false);
        }, 2200);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
        };
    }, [isAnalyzing, company, initialData, onAnalyzed]);

    function handleFilesSelected(files: FileList | null) {
        if (!files || files.length === 0) return;
        const allowedExt = /\.(pdf|docx?|txt)$/i;
        const validNames: string[] = [];

        for (const file of Array.from(files)) {
            if (!allowedExt.test(file.name)) {
                toast.error("Please upload a PDF, Word, or text file (.pdf, .doc, .docx, .txt)");
                continue;
            }
            if (file.size > 5 * 1024 * 1024) {
                toast.error("File must be 5 MB or smaller");
                continue;
            }
            validNames.push(file.name);
        }

        if (validNames.length > 0) {
            onChange({
                uploadedFileNames: Array.from(
                    new Set([...initialData.uploadedFileNames, ...validNames])
                ),
            });
        }
    }

    function removeFile(name: string) {
        onChange({
            uploadedFileNames: initialData.uploadedFileNames.filter((f) => f !== name),
        });
    }

    function handleStartAnalysis(e: React.FormEvent) {
        e.preventDefault();
        if (initialData.sourceMode === "website") {
            const cleaned = initialData.websiteUrl.trim().replace(/^https?:\/\//i, "");
            if (!cleaned) {
                toast.error("Please enter your company website URL");
                return;
            }
        } else if (initialData.uploadedFileNames.length === 0) {
            toast.error("Please upload at least one document");
            return;
        }
        setAnalysisStage(1);
        setIsAnalyzing(true);
    }

    if (isAnalyzing) {
        const displayTarget =
            initialData.sourceMode === "website"
                ? initialData.websiteUrl.trim().replace(/^https?:\/\//i, "")
                : initialData.uploadedFileNames[0] || "your documents";

        return (
            <div className="space-y-6 py-2">
                <div>
                    <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                        {initialData.sourceMode === "website"
                            ? "Analyzing Your Website"
                            : "Analyzing Your Document"}
                    </h1>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        Reading {displayTarget} and building your company profile.
                    </p>
                </div>

                {/* 3-Step Horizontal Stepper */}
                <div className="grid grid-cols-3 gap-2">
                    {ANALYSIS_STAGES.map((stage) => {
                        const isDone = analysisStage > stage.id;
                        const isActive = analysisStage === stage.id;
                        return (
                            <div
                                key={stage.id}
                                className={cn(
                                    "rounded-xl border p-3 transition-all",
                                    isActive
                                        ? "border-[#C84B16] bg-[#D94826]/[0.05]"
                                        : isDone
                                        ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                                        : "border-zinc-200 dark:border-white/10 opacity-60"
                                )}
                            >
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
                                    {isDone ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    ) : (
                                        <span
                                            className={cn(
                                                "w-4 h-4 rounded-full text-[10px] flex items-center justify-center shrink-0",
                                                isActive
                                                    ? "bg-[#C84B16] text-white"
                                                    : "bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
                                            )}
                                        >
                                            {stage.id}
                                        </span>
                                    )}
                                    <span>{stage.label}</span>
                                </div>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                                    {stage.detail}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* Live Research Activity Card */}
                <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-zinc-950 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                                {displayTarget}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Live research activity
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live
                        </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-300 pt-1">
                        <Loader2 className="w-4 h-4 animate-spin text-[#C84B16]" />
                        <span>
                            {analysisStage === 1
                                ? `Connecting to ${displayTarget}…`
                                : analysisStage === 2
                                ? "Extracting services, hours, and FAQs…"
                                : "Formatting your company profile…"}
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleStartAnalysis} className="space-y-5">
            <div className="mb-5">
                <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                    What does your company do?
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Add your website or documents and we&apos;ll pull in your services, FAQs and the details your agent needs.
                </p>
            </div>

            {/* Mode Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={() => onChange({ sourceMode: "website" })}
                    className={cn(
                        "text-left rounded-2xl border p-4 transition-all space-y-1.5",
                        initialData.sourceMode === "website"
                            ? "border-[#C84B16] bg-[#D94826]/[0.04] ring-1 ring-[#C84B16]"
                            : "border-zinc-200 dark:border-white/10 hover:border-zinc-300"
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <Globe className="w-4 h-4 text-[#C84B16]" />
                        <span className="px-2 py-0.5 rounded-full bg-[#D94826]/10 text-[#C84B16] text-[10px] font-bold tracking-wide uppercase">
                            RECOMMENDED
                        </span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                        Import from website
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        We read your site&apos;s pages and build the profile for you.
                    </p>
                </button>

                <button
                    type="button"
                    onClick={() => onChange({ sourceMode: "documents" })}
                    className={cn(
                        "text-left rounded-2xl border p-4 transition-all space-y-1.5",
                        initialData.sourceMode === "documents"
                            ? "border-[#C84B16] bg-[#D94826]/[0.04] ring-1 ring-[#C84B16]"
                            : "border-zinc-200 dark:border-white/10 hover:border-zinc-300"
                    )}
                >
                    <FileText className="w-4 h-4 text-[#C84B16]" />
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                        Upload documents
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        Service lists, pricing sheets or FAQs as PDF, Word or text files.
                    </p>
                </button>
            </div>

            {initialData.sourceMode === "website" ? (
                <div className="space-y-1.5">
                    <label
                        htmlFor="websiteUrl"
                        className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                    >
                        Website address
                    </label>
                    <div className="flex items-center rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-950 focus-within:ring-2 focus-within:ring-[#D94826]/20 focus-within:border-[#D94826] overflow-hidden transition-all">
                        <span className="px-3.5 py-2.5 text-sm text-zinc-400 bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-white/10 select-none">
                            https://
                        </span>
                        <input
                            id="websiteUrl"
                            type="text"
                            value={initialData.websiteUrl}
                            onChange={(e) => onChange({ websiteUrl: e.target.value })}
                            placeholder="www.yourcompany.com"
                            className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none"
                        />
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        We only read public pages. Nothing on your site changes.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                        Documents
                    </label>
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-2xl border-2 border-dashed border-zinc-200 dark:border-white/15 hover:border-[#C84B16]/60 bg-zinc-50/50 dark:bg-zinc-950 p-6 text-center cursor-pointer transition-colors"
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept=".pdf,.doc,.docx,.txt,.md"
                            onChange={(e) => handleFilesSelected(e.target.files)}
                            className="hidden"
                        />
                        <UploadCloud className="w-7 h-7 text-zinc-400 mx-auto mb-2" />
                        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                            Drop file here or browse
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                            PDF, Word or TXT · up to 5 MB
                        </p>
                    </div>

                    {initialData.uploadedFileNames.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                            {initialData.uploadedFileNames.map((name) => (
                                <li
                                    key={name}
                                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-xs"
                                >
                                    <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-200 truncate">
                                        <FileText className="w-3.5 h-3.5 text-[#C84B16] shrink-0" />
                                        <span className="truncate">{name}</span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => removeFile(name)}
                                        aria-label={`Remove ${name}`}
                                        className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C84B16] hover:bg-[#b54212] text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition-all"
            >
                {initialData.sourceMode === "website" ? "Read my website" : "Read document"}
                <ArrowRight className="w-4 h-4" />
            </button>
        </form>
    );
}

export function KnowledgeStackVisual({ mode }: { mode: KnowledgeSourceMode }) {
    const items = [
        { id: "website", label: "Website", icon: Globe, active: mode === "website" },
        { id: "documents", label: "Documents", icon: FileText, active: mode === "documents" },
        { id: "profile", label: "Your company profile", icon: Sparkles, active: false },
    ];

    return (
        <div className="w-full max-w-[320px] space-y-2.5">
            {items.map((item) => {
                const Icon = item.icon;
                return (
                    <div
                        key={item.id}
                        className={cn(
                            "rounded-2xl backdrop-blur-md border px-4 py-3.5 flex items-center gap-3 transition-all",
                            item.active
                                ? "bg-white/22 border-white/40 shadow-lg scale-[1.02]"
                                : "bg-white/10 border-white/15 opacity-80"
                        )}
                    >
                        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                            <Icon className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-sm font-medium text-white">{item.label}</span>
                    </div>
                );
            })}
        </div>
    );
}
