"use client";

import { useState, useRef, useEffect } from "react";
import { Building2, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { CompanySetupData } from "@/stores/onboarding-store";
import { toast } from "sonner";

export const INDUSTRY_SERVICE_LINES: Record<string, string[]> = {
    Insurance: [
        "Insurance Intake",
    ],
    "Accounting & Tax": [
        "Comptroller Services",
        "Business Consulting",
        "Audit & Support",
        "Payroll",
        "Financial Statement Preparation",
        "Bookkeeping",
    ],
    "Personal Care, Health & Wellness": [
        "Float Therapy & Infrared Sauna Studios",
        "Life & Wellness Coaching",
        "Nutrition & Dietitian Consulting",
        "Acupuncture & Traditional Chinese Medicine",
        "Chiropractic Care",
        "Group Fitness & Dance Studios",
        "Yoga & Pilates Studios",
        "Personal Training & Fitness Coaching",
        "Massage Therapy",
        "Skincare & Esthetics Studios",
        "Nail Salons",
        "Hair Salons & Barbershops",
    ],
    "Real Estate": [
        "Mortgage Brokerage",
        "Real Estate Appraisal",
        "Content & Digital Marketing",
        "Virtual Staging & 3D Tours",
        "Photography & Drone Footage",
        "HOA Management",
        "Commercial Property Management",
        "Short-Term Rental (STR) Management",
        "RE Attorney / Transaction Coordinator",
        "Title & Escrow Services",
        "Flat-Fee MLS Listing",
        "Buyer's Agent Services",
        "Residential Brokerage",
    ],
    "Digital Services": [
        "Voice AI Agent",
        "AI Strategy Intake",
        "Hosted VoIP (Cloud Telephony)",
        "Managed IT Services",
        "Cybersecurity Services",
    ],
    "Home Services": [
        "Water Treatment & Softener Services",
        "Insulation Installation & Upgrades",
        "Air Duct & Dryer Vent Cleaning",
        "Chimney Sweeping & Inspection",
        "Septic Tank Servicing",
        "Gutter Cleaning & Installation",
        "Fence & Deck Installation",
        "Drywall & Plastering",
        "Flooring Installation & Refinishing",
        "Kitchen & Bathroom Remodeling",
        "Pool Cleaning & Maintenance",
        "Pet Care (Dog Walking / Boarding / Grooming)",
        "Home Inspection",
        "Painting (Interior & Exterior)",
        "Handyman Services",
        "Snow Removal",
        "Lawn Care & Landscaping",
        "Pressure Washing",
        "Window Cleaning",
        "Pest Control",
        "House Cleaning",
        "Roofing",
        "Electrical Services",
        "Plumbing",
        "HVAC",
    ],
};

export const INDUSTRIES = Object.keys(INDUSTRY_SERVICE_LINES);

interface StepCompanyProps {
    initialData: CompanySetupData;
    onChange: (data: Partial<CompanySetupData>) => void;
    onNext: (data: CompanySetupData) => Promise<void>;
    isSubmitting: boolean;
}

export function StepCompany({
    initialData,
    onChange,
    onNext,
    isSubmitting,
}: StepCompanyProps) {
    const [industryOpen, setIndustryOpen] = useState(false);
    const [servicesOpen, setServicesOpen] = useState(false);
    const industryRef = useRef<HTMLDivElement>(null);
    const servicesRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (industryRef.current && !industryRef.current.contains(event.target as Node)) {
                setIndustryOpen(false);
            }
            if (servicesRef.current && !servicesRef.current.contains(event.target as Node)) {
                setServicesOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const availableServices = initialData.industry
        ? INDUSTRY_SERVICE_LINES[initialData.industry] || []
        : [];

    function selectIndustry(industry: string) {
        onChange({ industry, serviceLines: [] });
        setIndustryOpen(false);
    }

    function toggleServiceLine(service: string) {
        const exists = initialData.serviceLines.includes(service);
        const next = exists
            ? initialData.serviceLines.filter((s) => s !== service)
            : [...initialData.serviceLines, service];
        onChange({ serviceLines: next });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!initialData.companyName.trim() || !initialData.companySize.trim()) {
            return;
        }
        const parsedSize = Number(initialData.companySize);
        if (!Number.isInteger(parsedSize) || parsedSize < 1 || parsedSize > 999999) {
            toast.error("Firm size must be between 1 and 999,999.");
            return;
        }
        if (!initialData.industry || initialData.serviceLines.length === 0) {
            toast.error("Unable to save your company details. Please select an industry and at least one service line.");
            return;
        }
        await onNext(initialData);
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="mb-6">
                <h1 className="text-2xl sm:text-[26px] font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                    Tell us about your company
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    This helps your agent introduce your company correctly on every call.
                </p>
            </div>

            <div className="space-y-1.5">
                <label
                    htmlFor="companyName"
                    className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                >
                    Company name
                </label>
                <input
                    id="companyName"
                    type="text"
                    required
                    value={initialData.companyName}
                    onChange={(e) => onChange({ companyName: e.target.value })}
                    placeholder="e.g. Pendoah"
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                />
            </div>

            <div className="space-y-1.5">
                <label
                    htmlFor="companySize"
                    className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                >
                    Company size
                </label>
                <input
                    id="companySize"
                    type="text"
                    inputMode="numeric"
                    required
                    value={initialData.companySize}
                    onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
                        const clamped = digits ? String(Math.min(Number(digits), 999999)) : "";
                        onChange({ companySize: clamped });
                    }}
                    placeholder="e.g. 25"
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#D94826]/20 focus:border-[#D94826] transition-all"
                />
            </div>

            {/* Industry Dropdown */}
            <div className="space-y-1.5" ref={industryRef}>
                <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Industry
                </label>
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setIndustryOpen((o) => !o)}
                        className={cn(
                            "w-full flex items-center justify-between bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-left transition-all",
                            initialData.industry
                                ? "text-zinc-900 dark:text-white"
                                : "text-zinc-400 dark:text-zinc-500"
                        )}
                    >
                        <span>{initialData.industry || "Select industry"}</span>
                        <ChevronDown
                            className={cn(
                                "w-4 h-4 text-zinc-400 transition-transform",
                                industryOpen && "rotate-180"
                            )}
                        />
                    </button>

                    {industryOpen && (
                        <div className="absolute z-30 mt-1.5 w-full rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 shadow-lg py-1.5 max-h-60 overflow-auto">
                            {INDUSTRIES.map((ind) => {
                                const selected = initialData.industry === ind;
                                return (
                                    <button
                                        key={ind}
                                        type="button"
                                        onClick={() => selectIndustry(ind)}
                                        className={cn(
                                            "w-full flex items-center justify-between px-3.5 py-2 text-sm text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors",
                                            selected
                                                ? "text-[#C84B16] font-medium bg-[#D94826]/5"
                                                : "text-zinc-700 dark:text-zinc-200"
                                        )}
                                    >
                                        <span>{ind}</span>
                                        {selected && <Check className="w-4 h-4 text-[#C84B16]" />}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Service Lines Multi-select (appears after Industry is selected) */}
            {initialData.industry && (
                <div className="space-y-1.5" ref={servicesRef}>
                    <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                        Service lines
                    </label>
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setServicesOpen((o) => !o)}
                            className={cn(
                                "w-full flex items-center justify-between bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-left transition-all",
                                initialData.serviceLines.length > 0
                                    ? "text-zinc-900 dark:text-white"
                                    : "text-zinc-400 dark:text-zinc-500"
                            )}
                        >
                            <span className="truncate pr-2">
                                {initialData.serviceLines.length > 0
                                    ? initialData.serviceLines.join(", ")
                                    : "Select service lines"}
                            </span>
                            <ChevronDown
                                className={cn(
                                    "w-4 h-4 shrink-0 text-zinc-400 transition-transform",
                                    servicesOpen && "rotate-180"
                                )}
                            />
                        </button>

                        {servicesOpen && (
                            <div className="absolute z-30 mt-1.5 w-full rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 shadow-lg py-1.5 max-h-60 overflow-auto">
                                {availableServices.map((service) => {
                                    const checked = initialData.serviceLines.includes(service);
                                    return (
                                        <button
                                            key={service}
                                            type="button"
                                            onClick={() => toggleServiceLine(service)}
                                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors"
                                        >
                                            <span
                                                className={cn(
                                                    "w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0",
                                                    checked
                                                        ? "bg-[#C84B16] border-[#C84B16] text-white"
                                                        : "border-zinc-300 dark:border-zinc-600"
                                                )}
                                            >
                                                {checked && <Check className="w-3 h-3" />}
                                            </span>
                                            <span>{service}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#C84B16] hover:bg-[#b54212] text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition-all disabled:opacity-50"
            >
                {isSubmitting ? "Saving..." : "Next"}
            </button>
        </form>
    );
}

export function CompanyVisual({ companyName, industry }: { companyName: string; industry: string }) {
    return (
        <div className="w-full max-w-[320px] space-y-2.5">
            {[0, 1, 2].map((idx) => (
                <div
                    key={idx}
                    className={cn(
                        "rounded-2xl backdrop-blur-md border p-4 flex items-center gap-3.5 transition-all",
                        idx === 0
                            ? "bg-white/18 border-white/30 shadow-lg"
                            : idx === 1
                            ? "bg-white/12 border-white/20 scale-[0.97]"
                            : "bg-white/8 border-white/15 scale-[0.94]"
                    )}
                >
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                        {idx === 0 && companyName ? (
                            <>
                                <p className="text-sm font-semibold text-white truncate">{companyName}</p>
                                <p className="text-xs text-white/75 truncate">
                                    {industry || "Company profile"}
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="h-2.5 w-28 rounded-full bg-white/35" />
                                <div className="h-2 w-20 rounded-full bg-white/20" />
                            </>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
