"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { opportunitySchema, OpportunityFormData } from "@/lib/validations/opportunity";
import { createOpportunity, updateOpportunity } from "../actions";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Contact } from "@/types/contact";
import { Opportunity, PipelineStage } from "@/types/pipeline";
import type { CustomFieldDef } from "@/types/crm";
import {
    listCustomFieldDefs,
    getCustomFieldValues,
    saveCustomFieldValues,
} from "@/app/dashboard/settings/custom-fields/actions";
import { CustomFieldsSection } from "@/components/crm/custom-fields-section";

interface OpportunityModalProps {
    isOpen: boolean;
    onClose: () => void;
    contacts: Contact[];
    stages: PipelineStage[];
    onSuccess: (data: Opportunity) => void;
    defaultStageId?: string;
    opportunity?: Opportunity | null;
}

export function OpportunityModal({
    isOpen,
    onClose,
    contacts,
    stages,
    onSuccess,
    defaultStageId,
    opportunity,
}: OpportunityModalProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [customFieldDefs, setCustomFieldDefs] = useState<CustomFieldDef[]>([]);
    const [customFieldVals, setCustomFieldVals] = useState<Record<string, string>>({});
    const isEditing = Boolean(opportunity);

    const {
        register,
        handleSubmit,
        setValue,
        reset,
        watch,
        formState: { errors }
    } = useForm<OpportunityFormData>({
        resolver: zodResolver(opportunitySchema) as any,
        defaultValues: {
            title: "",
            value: 0,
            status: "open",
            contactId: "",
            pipelineStageId: defaultStageId || stages[0]?.id || "",
        }
    });

    useEffect(() => {
        if (isOpen) {
            listCustomFieldDefs("opportunity")
                .then((res) => {
                    if (res.success && res.data) setCustomFieldDefs(res.data);
                })
                .catch(() => {});

            if (opportunity) {
                reset({
                    title: opportunity.title,
                    value: Number(opportunity.value) || 0,
                    status: opportunity.status,
                    contactId: opportunity.contact_id,
                    pipelineStageId: opportunity.pipeline_stage_id,
                });
                getCustomFieldValues("opportunity", opportunity.id)
                    .then((res) => {
                        if (res.success && res.data) setCustomFieldVals(res.data);
                        else setCustomFieldVals({});
                    })
                    .catch(() => setCustomFieldVals({}));
            } else {
                reset({
                    title: "",
                    value: 0,
                    status: "open",
                    contactId: "",
                    pipelineStageId: defaultStageId || stages[0]?.id || "",
                });
                setCustomFieldVals({});
            }
        }
    }, [isOpen, opportunity, defaultStageId, stages, reset]);

    const contactId = watch("contactId");
    const pipelineStageId = watch("pipelineStageId");
    const status = watch("status");

    const onSubmit = async (data: OpportunityFormData) => {
        setIsLoading(true);
        try {
            if (isEditing && opportunity) {
                const res = await updateOpportunity(opportunity.id, data);
                if (res.success) {
                    if (customFieldDefs.length > 0 && Object.keys(customFieldVals).length > 0) {
                        await saveCustomFieldValues("opportunity", opportunity.id, customFieldVals).catch(() => {});
                    }
                    toast.success("Opportunity updated successfully");
                    onSuccess(res.data as Opportunity);
                    reset();
                    onClose();
                } else {
                    toast.error(res.error || "Failed to update opportunity");
                }
            } else {
                const res = await createOpportunity(data);
                if (res.success) {
                    const created = res.data as Opportunity;
                    if (created?.id && customFieldDefs.length > 0 && Object.keys(customFieldVals).length > 0) {
                        await saveCustomFieldValues("opportunity", created.id, customFieldVals).catch(() => {});
                    }
                    toast.success("Opportunity created successfully");
                    onSuccess(created);
                    reset();
                    onClose();
                } else {
                    toast.error(res.error || "Failed to create opportunity");
                }
            }
        } catch {
            toast.error("An unexpected error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-none shadow-2xl">
                <div className="bg-zinc-900 px-6 py-7 relative">
                    <DialogHeader className="space-y-1">
                        <DialogTitle className="text-2xl font-black text-white tracking-tight">
                            {isEditing ? "Edit Opportunity" : "New Opportunity"}
                        </DialogTitle>
                        <p className="text-sm text-zinc-400 font-medium">
                            {isEditing
                                ? "Update deal details and progression."
                                : "Capture a new deal and assign it to a stage."}
                        </p>
                    </DialogHeader>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 blur-[60px] rounded-full -mr-16 -mt-16 pointer-events-none" />
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5 bg-white dark:bg-zinc-950">
                    <div className="space-y-4">
                        {/* Title */}
                        <div className="space-y-1.5">
                            <Label htmlFor="title" className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                                Opportunity Title
                            </Label>
                            <Input
                                id="title"
                                className="h-11 bg-zinc-50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] rounded-xl focus:ring-2 focus:ring-zinc-900 dark:focus:ring-white/20 transition-all font-medium"
                                placeholder="e.g. Q4 Growth Package"
                                {...register("title")}
                            />
                            {errors.title && (
                                <p className="text-[10px] font-bold text-red-500 mt-1 uppercase tracking-tight">
                                    {errors.title.message}
                                </p>
                            )}
                        </div>

                        {/* Associated Contact */}
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                                Associated Contact
                            </Label>
                            <Select
                                value={contactId}
                                onValueChange={(val) => setValue("contactId", val, { shouldValidate: true })}
                            >
                                <SelectTrigger className="h-11 bg-zinc-50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] rounded-xl">
                                    <SelectValue placeholder="Search or select contact..." />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-zinc-200 dark:border-white/[0.08] shadow-xl max-h-60">
                                    {contacts.map((contact) => (
                                        <SelectItem key={contact.id} value={contact.id} className="rounded-lg py-2">
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-white/10 flex items-center justify-center text-[10px] font-black">
                                                    {(contact.first_name[0] + (contact.last_name?.[0] || "")).toUpperCase()}
                                                </div>
                                                <span className="font-medium text-sm">
                                                    {contact.first_name} {contact.last_name}
                                                </span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.contactId && (
                                <p className="text-[10px] font-bold text-red-500 mt-1 uppercase tracking-tight">
                                    Please select a contact
                                </p>
                            )}
                        </div>

                        {/* Stage & Deal Value */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                                    Stage
                                </Label>
                                <Select
                                    value={pipelineStageId}
                                    onValueChange={(val) => setValue("pipelineStageId", val, { shouldValidate: true })}
                                >
                                    <SelectTrigger className="h-11 bg-zinc-50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] rounded-xl">
                                        <SelectValue placeholder="Stage" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        {stages.map((stage) => (
                                            <SelectItem key={stage.id} value={stage.id} className="rounded-lg">
                                                {stage.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.pipelineStageId && (
                                    <p className="text-[10px] font-bold text-red-500 mt-1 uppercase tracking-tight">
                                        Please select a stage
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="value" className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                                    Deal Value ($)
                                </Label>
                                <Input
                                    id="value"
                                    type="number"
                                    min="0"
                                    step="any"
                                    className="h-11 bg-zinc-50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] rounded-xl font-bold text-emerald-600 dark:text-emerald-400"
                                    {...register("value", { valueAsNumber: true })}
                                />
                                {errors.value && (
                                    <p className="text-[10px] font-bold text-red-500 mt-1 uppercase tracking-tight">
                                        {errors.value.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Deal Status (Open / Won / Lost) */}
                        <div className="space-y-1.5">
                            <Label className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                                Deal Status
                            </Label>
                            <Select
                                value={status}
                                onValueChange={(val: "open" | "won" | "lost") => setValue("status", val, { shouldValidate: true })}
                            >
                                <SelectTrigger className="h-11 bg-zinc-50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.08] rounded-xl">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="open" className="rounded-lg">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                                            <span className="font-medium text-sm">Open</span>
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="won" className="rounded-lg">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="font-medium text-sm text-emerald-600 dark:text-emerald-400 font-semibold">Closed Won</span>
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="lost" className="rounded-lg">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-red-500" />
                                            <span className="font-medium text-sm text-red-600 dark:text-red-400 font-semibold">Closed Lost</span>
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <CustomFieldsSection
                            compact
                            definitions={customFieldDefs}
                            values={customFieldVals}
                            onChange={(fieldDefId, value) =>
                                setCustomFieldVals((prev) => ({ ...prev, [fieldDefId]: value }))
                            }
                        />
                    </div>

                    <div className="flex items-center gap-3 pt-3">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onClose}
                            className="flex-1 h-11 rounded-xl font-bold text-zinc-500 hover:text-zinc-900 transition-all"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="flex-[2] h-11 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-black uppercase tracking-widest text-xs shadow-xl shadow-zinc-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                            {isLoading ? "Saving..." : isEditing ? "Save Changes" : "Create Deal"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

