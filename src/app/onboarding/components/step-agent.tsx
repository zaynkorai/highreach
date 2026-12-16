"use client";

import { useEffect, useState } from "react";
import { ArrowRight, AudioLines, Check, Play, Sparkles, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AgentSetupData, VoiceId } from "@/stores/onboarding-store";

export interface VoiceOption {
    id: VoiceId;
    name: string;
    gender: "Female" | "Male" | "Neutral";
    isDefault?: boolean;
    initials: string;
    avatarBg: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
    {
        id: "alex",
        name: "Alex",
        gender: "Neutral",
        initials: "AL",
        avatarBg: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    },
    {
        id: "james",
        name: "James",
        gender: "Male",
        initials: "JM",
        avatarBg: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
    },
    {
        id: "aria",
        name: "Aria",
        gender: "Female",
        isDefault: true,
        initials: "AR",
        avatarBg: "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300",
    },
];

const GREETING_TEMPLATES = [
    (company: string, agent: string) =>
        `Thank you for calling ${company}. This is ${agent}, how may I help you today?`,
    (company: string, agent: string) =>
        `Hello! You've reached ${company}. My name is ${agent}—what can I assist you with today?`,
    (company: string, agent: string) =>
        `Hi there, thanks for calling ${company}. This is ${agent} at the front desk. How can I direct your call?`,
];

interface StepAgentProps {
    companyName: string;
    initialData: AgentSetupData;
    onChange: (data: Partial<AgentSetupData>) => void;
    onNext: (data: AgentSetupData) => Promise<void>;
    isSubmitting: boolean;
}

export function StepAgent({
    companyName,
    initialData,
    onChange,
    onNext,
    isSubmitting,
}: StepAgentProps) {
    const [genderFilter, setGenderFilter] = useState<"All" | "Female" | "Male" | "Neutral">("All");
    const [templateIndex, setTemplateIndex] = useState(0);
    const [previewingId, setPreviewingId] = useState<VoiceId | null>(null);

    const displayCompany = companyName.trim() || "your company";

    // Pre-fill default greeting on first mount if empty
    useEffect(() => {
        if (!initialData.greeting) {
            const agentPlaceholder = initialData.agentName.trim() || "[Agent Nickname]";
            onChange({
                greeting: GREETING_TEMPLATES[0](displayCompany, agentPlaceholder),
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function handleAgentNameChange(value: string) {
        const prevToken = initialData.agentName.trim() || "[Agent Nickname]";
        const nextToken = value.trim() || "[Agent Nickname]";
        const updatedGreeting = initialData.greeting.includes(prevToken)
            ? initialData.greeting.replace(prevToken, nextToken)
            : initialData.greeting;
        onChange({ agentName: value, greeting: updatedGreeting });
    }

    function handleGenerateGreeting() {
        if (!initialData.agentName.trim()) return;
        const nextIdx = (templateIndex + 1) % GREETING_TEMPLATES.length;
        setTemplateIndex(nextIdx);
        onChange({
            greeting: GREETING_TEMPLATES[nextIdx](displayCompany, initialData.agentName.trim()),
        });
    }

    function handlePreviewVoice(voice: VoiceOption) {
        setPreviewingId(voice.id);
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const sampleText =
                initialData.greeting.replace("[Agent Nickname]", initialData.agentName || voice.name) ||
                `Hello, this is ${voice.name}. How may I help you today?`;
            const utterance = new SpeechSynthesisUtterance(sampleText);
            utterance.onend = () => setPreviewingId(null);
            utterance.onerror = () => setPreviewingId(null);
            window.speechSynthesis.speak(utterance);
        } else {
            setTimeout(() => setPreviewingId(null), 1200);
        }
    }

    const filteredVoices =
        genderFilter === "All"
            ? VOICE_OPTIONS
            : VOICE_OPTIONS.filter((v) => v.gender === genderFilter);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const finalName = initialData.agentName.trim() || "Lisa";
        const finalGreeting = initialData.greeting
            .replace("[Agent Nickname]", finalName)
            .trim();
        await onNext({
            ...initialData,
            agentName: finalName,
            greeting: finalGreeting,
        });
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="mb-5">
                <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                    Set up your AI agent
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Your agent uses these settings on every call. You can change them anytime.
                </p>
            </div>

            {/* Agent Name */}
            <div className="space-y-1.5">
                <label
                    htmlFor="agentName"
                    className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                >
                    Agent name
                </label>
                <input
                    id="agentName"
                    type="text"
                    value={initialData.agentName}
                    onChange={(e) => handleAgentNameChange(e.target.value)}
                    placeholder="e.g. Lisa"
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Keep it short. Callers hear this name in the greeting.
                </p>
            </div>

            {/* Opening Greeting */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <label
                        htmlFor="openingGreeting"
                        className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                    >
                        Opening greeting
                    </label>
                    <button
                        type="button"
                        onClick={handleGenerateGreeting}
                        disabled={!initialData.agentName.trim()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B16] hover:text-[#a83d10] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate
                    </button>
                </div>
                <textarea
                    id="openingGreeting"
                    rows={3}
                    value={initialData.greeting}
                    onChange={(e) => onChange({ greeting: e.target.value })}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all resize-none"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Pre-filled from your company and agent name. Edit it, or use Generate for another version.
                </p>
            </div>

            {/* Voice Selection */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                        Voice
                    </label>
                    <div className="flex items-center gap-1">
                        {(["All", "Female", "Male", "Neutral"] as const).map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setGenderFilter(tab)}
                                className={cn(
                                    "px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                                    genderFilter === tab
                                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                                )}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                    {filteredVoices.map((voice) => {
                        const isSelected = initialData.voiceId === voice.id;
                        const isPlaying = previewingId === voice.id;
                        return (
                            <div
                                key={voice.id}
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={0}
                                onClick={() => onChange({ voiceId: voice.id })}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        onChange({ voiceId: voice.id });
                                    }
                                }}
                                className={cn(
                                    "relative rounded-2xl border p-3 flex flex-col items-center text-center cursor-pointer transition-all",
                                    isSelected
                                        ? "border-[#C84B16] bg-[#D94826]/[0.04] ring-1 ring-[#C84B16]"
                                        : "border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20"
                                )}
                            >
                                {isSelected && (
                                    <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#C84B16] text-white flex items-center justify-center">
                                        <Check className="w-2.5 h-2.5" />
                                    </span>
                                )}
                                <div
                                    className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold mb-2",
                                        voice.avatarBg
                                    )}
                                >
                                    {voice.initials}
                                </div>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                                    {voice.name}
                                </p>
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-2">
                                    {voice.gender}
                                    {voice.isDefault ? " · Default" : ""}
                                </p>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePreviewVoice(voice);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
                                >
                                    {isPlaying ? (
                                        <Volume2 className="w-3 h-3 text-[#C84B16] animate-pulse" />
                                    ) : (
                                        <Play className="w-3 h-3" />
                                    )}
                                    Preview
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C84B16] hover:bg-[#b54212] text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition-all disabled:opacity-50"
            >
                {isSubmitting ? "Saving..." : "Continue"}
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
        </form>
    );
}

export function AgentPreviewVisual({
    agentName,
    greeting,
    voiceId,
}: {
    agentName: string;
    greeting: string;
    voiceId: VoiceId;
}) {
    const voice = VOICE_OPTIONS.find((v) => v.id === voiceId) || VOICE_OPTIONS[2];
    const displayAgent = agentName.trim() || "Lisa";
    const displayGreeting = greeting
        ? greeting.replace("[Agent Nickname]", displayAgent)
        : `Thank you for calling. This is ${displayAgent}, how may I help you today?`;

    return (
        <div className="w-full max-w-[350px] rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                        <AudioLines className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-wider text-white/75 font-medium">
                            Front desk agent
                        </p>
                        <p className="text-base font-semibold text-white">{displayAgent}</p>
                    </div>
                </div>
                <div className="w-9 h-9 rounded-full bg-white/20 border border-white/25 flex items-center justify-center">
                    <Play className="w-4 h-4 text-white fill-white" />
                </div>
            </div>

            <p className="text-xs text-white/90 leading-relaxed italic bg-black/15 rounded-xl p-3 border border-white/10">
                “{displayGreeting}”
            </p>

            <div className="text-xs text-white/80 font-medium">
                Voice: {voice.name} · {voice.gender}
            </div>
        </div>
    );
}
