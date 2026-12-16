"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    useOnboardingActions,
    useOnboardingAgent,
    useOnboardingCompany,
    useOnboardingKnowledge,
    useOnboardingProfile,
    useOnboardingStep,
    CompanySetupData,
    AgentSetupData,
} from "@/stores/onboarding-store";
import { updateOnboarding, completeOnboarding } from "./actions";
import { AuthSplitShell, SetupProgressPanel } from "@/components/auth/auth-shell";
import { StepCompany, CompanyVisual } from "./components/step-company";
import { StepAgent, AgentPreviewVisual, VOICE_OPTIONS } from "./components/step-agent";
import { StepKnowledge, KnowledgeStackVisual } from "./components/step-knowledge";
import { StepReview, ProfileReviewVisual } from "./components/step-review";
import { toast } from "sonner";

export function OnboardingClient({ userEmail }: { userEmail: string }) {
    const router = useRouter();
    const rawStep = useOnboardingStep();
    const step = rawStep < 2 || rawStep > 5 ? 2 : rawStep;

    const company = useOnboardingCompany();
    const agent = useOnboardingAgent();
    const knowledge = useOnboardingKnowledge();
    const profile = useOnboardingProfile();
    const {
        setStep,
        setCompany,
        setAgent,
        setKnowledge,
        setProfile,
        completeOnboarding: setStoreCompleted,
    } = useOnboardingActions();

    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleCompanyNext(data: CompanySetupData) {
        setIsSubmitting(true);
        try {
            const res = await updateOnboarding({
                step: 3,
                companyName: data.companyName,
                industry: data.industry,
            });
            if (!res.success) {
                toast.error(res.error || "Unable to save your company details. Please try again.");
                return;
            }
            setStep(3);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleAgentNext(data: AgentSetupData) {
        setIsSubmitting(true);
        try {
            setAgent(data);
            await updateOnboarding({ step: 4 });
            setStep(4);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleKnowledgeAnalyzed(sourceDomain: string, generatedMarkdown: string) {
        setProfile({ sourceDomain, profileMarkdown: generatedMarkdown });
        await updateOnboarding({ step: 5 });
        setStep(5);
    }

    async function handleComplete() {
        setIsSubmitting(true);
        try {
            const res = await completeOnboarding();
            if (!res.success) {
                toast.error(res.error || "Unable to finish setup. Please try again.");
                return;
            }
            setStoreCompleted();
            toast.success("Setup complete!");
            router.push("/dashboard");
        } finally {
            setIsSubmitting(false);
        }
    }

    const selectedVoice = VOICE_OPTIONS.find((v) => v.id === agent.voiceId) || VOICE_OPTIONS[2];

    const rightPanel = (() => {
        if (step === 2) {
            return (
                <SetupProgressPanel
                    stepNumber={2}
                    totalSteps={5}
                    stageLabel="Company"
                    visual={
                        <CompanyVisual
                            companyName={company.companyName}
                            industry={company.industry}
                        />
                    }
                    tags={[company.industry || "Your industry", "Hours"]}
                    title="Tell us how your business works"
                    description="Your company details shape how calls are answered, around your industry, services and hours."
                />
            );
        }

        if (step === 3) {
            return (
                <SetupProgressPanel
                    stepNumber={3}
                    totalSteps={5}
                    stageLabel="AI agent"
                    visual={
                        <AgentPreviewVisual
                            agentName={agent.agentName}
                            greeting={agent.greeting}
                            voiceId={agent.voiceId}
                        />
                    }
                    tags={[
                        `Agent · ${agent.agentName.trim() || "Lisa"}`,
                        `Voice · ${selectedVoice.name}`,
                    ]}
                    title="Shape how your agent sounds"
                    description="Choose a name, greeting and voice that fit your business. You can change each one before going live."
                />
            );
        }

        if (step === 4) {
            return (
                <SetupProgressPanel
                    stepNumber={4}
                    totalSteps={5}
                    stageLabel="Knowledge"
                    visual={<KnowledgeStackVisual mode={knowledge.sourceMode} />}
                    tags={[
                        "Knowledge",
                        knowledge.sourceMode === "website" ? "Website" : "Documents",
                    ]}
                    title="Give your agent the right context"
                    description="Add your website or documents so HighReach can build a profile from information you already trust."
                />
            );
        }

        return (
            <SetupProgressPanel
                stepNumber={5}
                totalSteps={5}
                stageLabel="Review profile"
                visual={<ProfileReviewVisual />}
                tags={["Company profile", "You approve it"]}
                title="Review what your agent can use"
                description="Check the services, hours and answers. Your agent only uses the business information you approve."
            />
        );
    })();

    return (
        <AuthSplitShell
            rightPanel={rightPanel}
            onBack={step > 2 ? () => setStep(step - 1) : undefined}
            brandHref="/dashboard"
        >
            <div data-user-email={userEmail}>
                {step === 2 && (
                    <StepCompany
                        initialData={company}
                        onChange={setCompany}
                        onNext={handleCompanyNext}
                        isSubmitting={isSubmitting}
                    />
                )}
                {step === 3 && (
                    <StepAgent
                        companyName={company.companyName}
                        initialData={agent}
                        onChange={setAgent}
                        onNext={handleAgentNext}
                        isSubmitting={isSubmitting}
                    />
                )}
                {step === 4 && (
                    <StepKnowledge
                        company={company}
                        initialData={knowledge}
                        onChange={setKnowledge}
                        onAnalyzed={handleKnowledgeAnalyzed}
                    />
                )}
                {step === 5 && (
                    <StepReview
                        profile={profile}
                        onChange={setProfile}
                        onComplete={handleComplete}
                        isSubmitting={isSubmitting}
                    />
                )}
            </div>
        </AuthSplitShell>
    );
}
