import { create } from "zustand";
import { persist } from "zustand/middleware";

export type VoiceId = "alex" | "james" | "aria";
export type KnowledgeSourceMode = "website" | "documents";

export interface CompanySetupData {
    companyName: string;
    companySize: string;
    industry: string;
    serviceLines: string[];
}

export interface AgentSetupData {
    agentName: string;
    greeting: string;
    voiceId: VoiceId;
}

export interface KnowledgeSetupData {
    sourceMode: KnowledgeSourceMode;
    websiteUrl: string;
    uploadedFileNames: string[];
}

export interface ProfileReviewData {
    sourceDomain: string;
    profileMarkdown: string;
}

export interface OnboardingState {
    /**
     * Post-registration steps:
     * 2 = Company Details
     * 3 = AI Agent Setup
     * 4 = Knowledge Source (Website or Documents)
     * 5 = Review Company Profile (final step before payment)
     */
    currentStep: number;
    isCompleted: boolean;
    company: CompanySetupData;
    agent: AgentSetupData;
    knowledge: KnowledgeSetupData;
    profile: ProfileReviewData;
    actions: {
        setStep: (step: number) => void;
        setCompany: (data: Partial<CompanySetupData>) => void;
        setAgent: (data: Partial<AgentSetupData>) => void;
        setKnowledge: (data: Partial<KnowledgeSetupData>) => void;
        setProfile: (data: Partial<ProfileReviewData>) => void;
        completeOnboarding: () => void;
        reset: () => void;
    };
}

const initialCompany: CompanySetupData = {
    companyName: "",
    companySize: "",
    industry: "",
    serviceLines: [],
};

const initialAgent: AgentSetupData = {
    agentName: "",
    greeting: "",
    voiceId: "aria",
};

const initialKnowledge: KnowledgeSetupData = {
    sourceMode: "website",
    websiteUrl: "",
    uploadedFileNames: [],
};

const initialProfile: ProfileReviewData = {
    sourceDomain: "",
    profileMarkdown: "",
};

export const useOnboardingStore = create<OnboardingState>()(
    persist(
        (set) => ({
            currentStep: 2,
            isCompleted: false,
            company: initialCompany,
            agent: initialAgent,
            knowledge: initialKnowledge,
            profile: initialProfile,
            actions: {
                setStep: (step) => set({ currentStep: step }),
                setCompany: (data) =>
                    set((state) => ({ company: { ...state.company, ...data } })),
                setAgent: (data) =>
                    set((state) => ({ agent: { ...state.agent, ...data } })),
                setKnowledge: (data) =>
                    set((state) => ({ knowledge: { ...state.knowledge, ...data } })),
                setProfile: (data) =>
                    set((state) => ({ profile: { ...state.profile, ...data } })),
                completeOnboarding: () => set({ isCompleted: true }),
                reset: () =>
                    set({
                        currentStep: 2,
                        isCompleted: false,
                        company: initialCompany,
                        agent: initialAgent,
                        knowledge: initialKnowledge,
                        profile: initialProfile,
                    }),
            },
        }),
        {
            name: "highreach-onboarding-v2",
            partialize: (state) => ({
                currentStep: state.currentStep,
                isCompleted: state.isCompleted,
                company: state.company,
                agent: state.agent,
                knowledge: state.knowledge,
                profile: state.profile,
            }),
        }
    )
);

export const useOnboardingActions = () => useOnboardingStore((state) => state.actions);
export const useOnboardingStep = () => useOnboardingStore((state) => state.currentStep);
export const useOnboardingCompany = () => useOnboardingStore((state) => state.company);
export const useOnboardingAgent = () => useOnboardingStore((state) => state.agent);
export const useOnboardingKnowledge = () => useOnboardingStore((state) => state.knowledge);
export const useOnboardingProfile = () => useOnboardingStore((state) => state.profile);
export const useIsOnboardingCompleted = () => useOnboardingStore((state) => state.isCompleted);
