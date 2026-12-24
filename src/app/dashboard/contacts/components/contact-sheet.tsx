"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
    Loader2,
    X,
    TrendingUp,
    ExternalLink,
    CheckCircle2,
    Circle,
    Plus,
    BellOff,
    PhoneCall,
} from "lucide-react";
import { useSoftphoneStore } from "@/stores/softphone-store";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getContactOpportunities } from "@/app/dashboard/pipelines/actions";
import { listCompanyOptions } from "@/app/dashboard/pipelines/companies/actions";
import {
    listCustomFieldDefs,
    getCustomFieldValues,
    saveCustomFieldValues,
} from "@/app/dashboard/settings/custom-fields/actions";
import {
    listTasks,
    createTask,
    toggleTaskStatus,
} from "@/app/dashboard/tasks/actions";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Contact } from "@/types/contact";
import type { CustomFieldDef, TaskItem } from "@/types/crm";
import { contactSchema, ContactFormData } from "@/lib/validations/contact";
import { createContact, updateContact } from "../actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ContactTimeline } from "./contact-timeline";
import { CustomFieldsSection } from "@/components/crm/custom-fields-section";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface ContactSheetProps {
    isOpen: boolean;
    onClose: () => void;
    contact?: Contact | null;
    onSuccess?: () => void;
}

export function ContactSheet({ isOpen, onClose, contact, onSuccess }: ContactSheetProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [tagInput, setTagInput] = useState("");
    const [deals, setDeals] = useState<any[]>([]);
    const [isLoadingDeals, setIsLoadingDeals] = useState(false);

    const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);
    const [customFieldDefs, setCustomFieldDefs] = useState<CustomFieldDef[]>([]);
    const [customFieldVals, setCustomFieldVals] = useState<Record<string, string>>({});

    const [contactTasks, setContactTasks] = useState<TaskItem[]>([]);
    const [isLoadingTasks, setIsLoadingTasks] = useState(false);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [creatingTask, setCreatingTask] = useState(false);
    const openAndDial = useSoftphoneStore((s) => s.openAndDial);

    const form = useForm<ContactFormData>({
        resolver: zodResolver(contactSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            source: "manual",
            tags: [],
            companyId: null,
            dateOfBirth: "",
            dndSms: false,
            dndEmail: false,
            dndCall: false,
            dndAll: false,
            notes: "",
        },
    });

    // Load companies & contact custom field definitions once per open
    useEffect(() => {
        if (!isOpen) return;
        listCompanyOptions()
            .then((res) => {
                if (res.success && res.data) setCompanies(res.data);
            })
            .catch(() => {});

        listCustomFieldDefs("contact")
            .then((res) => {
                if (res.success && res.data) setCustomFieldDefs(res.data);
            })
            .catch(() => {});
    }, [isOpen]);

    // Reset form when contact changes or sheet opens
    useEffect(() => {
        if (!isOpen) return;
        if (contact) {
            form.reset({
                firstName: contact.first_name,
                lastName: contact.last_name || "",
                email: contact.email || "",
                phone: contact.phone || "",
                source: contact.source || "manual",
                tags: contact.tags || [],
                companyId: contact.company_id || null,
                dateOfBirth: contact.date_of_birth || "",
                dndSms: Boolean(contact.dnd_sms),
                dndEmail: Boolean(contact.dnd_email),
                dndCall: Boolean(contact.dnd_call),
                dndAll: Boolean(contact.dnd_all),
                notes: contact.notes || "",
            });
            getCustomFieldValues("contact", contact.id)
                .then((res) => {
                    if (res.success && res.data) setCustomFieldVals(res.data);
                    else setCustomFieldVals({});
                })
                .catch(() => setCustomFieldVals({}));
        } else {
            form.reset({
                firstName: "",
                lastName: "",
                email: "",
                phone: "",
                source: "manual",
                tags: [],
                companyId: null,
                dateOfBirth: "",
                dndSms: false,
                dndEmail: false,
                dndCall: false,
                dndAll: false,
                notes: "",
            });
            setCustomFieldVals({});
        }
    }, [contact, isOpen, form]);

    useEffect(() => {
        if (isOpen && contact?.id) {
            setIsLoadingDeals(true);
            getContactOpportunities(contact.id)
                .then((res) => {
                    if (res.success && res.data) setDeals(res.data);
                })
                .catch(() => setDeals([]))
                .finally(() => setIsLoadingDeals(false));

            setIsLoadingTasks(true);
            listTasks({ contactId: contact.id })
                .then((res) => {
                    if (res.success && res.data) setContactTasks(res.data);
                })
                .catch(() => setContactTasks([]))
                .finally(() => setIsLoadingTasks(false));
        } else {
            setDeals([]);
            setContactTasks([]);
        }
    }, [isOpen, contact?.id]);

    const handleAddTag = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && tagInput.trim()) {
            e.preventDefault();
            const currentTags = form.getValues("tags") || [];
            if (!currentTags.includes(tagInput.trim())) {
                form.setValue("tags", [...currentTags, tagInput.trim()]);
            }
            setTagInput("");
        }
    };

    const removeTag = (tagToRemove: string) => {
        const currentTags = form.getValues("tags") || [];
        form.setValue(
            "tags",
            currentTags.filter((tag: string) => tag !== tagToRemove)
        );
    };

    const handleCreateQuickTask = async () => {
        if (!contact?.id || !newTaskTitle.trim()) return;
        setCreatingTask(true);
        try {
            const res = await createTask({
                title: newTaskTitle.trim(),
                contactId: contact.id,
                priority: "medium",
                status: "pending",
            });
            if (res.success && res.data) {
                setContactTasks((prev) => [res.data, ...prev]);
                setNewTaskTitle("");
                toast.success("Task added");
            } else if (!res.success) {
                toast.error(res.error || "Failed to add task");
            }
        } finally {
            setCreatingTask(false);
        }
    };

    const handleToggleTask = async (task: TaskItem) => {
        const nextStatus = task.status === "completed" ? "pending" : "completed";
        const res = await toggleTaskStatus(task.id, nextStatus);
        if (res.success && res.data) {
            setContactTasks((prev) => prev.map((t) => (t.id === task.id ? res.data : t)));
        } else if (!res.success) {
            toast.error(res.error || "Failed to update task");
        }
    };

    const onSubmit = async (data: ContactFormData) => {
        setIsLoading(true);
        try {
            const payload = {
                first_name: data.firstName,
                last_name: data.lastName || null,
                email: data.email || null,
                phone: data.phone || null,
                source: data.source || null,
                tags: data.tags || [],
                company_id: data.companyId || null,
                date_of_birth: data.dateOfBirth || null,
                dnd_sms: Boolean(data.dndSms),
                dnd_email: Boolean(data.dndEmail),
                dnd_call: Boolean(data.dndCall),
                dnd_all: Boolean(data.dndAll),
                notes: data.notes ?? null,
            };

            let savedId: string | undefined;
            if (contact) {
                const result = await updateContact(contact.id, payload);
                if (!result.success) {
                    toast.error(result.error || "Failed to update contact");
                    return;
                }
                savedId = contact.id;
                toast.success("Contact updated");
            } else {
                const result = await createContact(payload);
                if (!result.success) {
                    toast.error(result.error || "Failed to create contact");
                    return;
                }
                savedId = result.data.id;
                toast.success("Contact created");
            }

            if (savedId && customFieldDefs.length > 0 && Object.keys(customFieldVals).length > 0) {
                await saveCustomFieldValues("contact", savedId, customFieldVals).catch(() => {});
            }

            if (onSuccess) onSuccess();
            onClose();
        } catch (error) {
            console.error(error);
            toast.error("An unexpected error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    const dndAll = Boolean(form.watch("dndAll"));

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent className="w-[400px] sm:w-[560px] flex flex-col h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 p-0 gap-0">
                <Tabs defaultValue="profile" className="flex flex-col h-full w-full">
                    {/* Header Section */}
                    <div className="px-6 py-6 border-b border-zinc-200 dark:border-zinc-800">
                        <SheetHeader className="mb-4 space-y-1">
                            <SheetTitle className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2">
                                    {contact ? "Edit Contact" : "Create Contact"}
                                    {contact && (
                                        <Badge variant="secondary" className="font-normal text-xs">
                                            {contact.source || "manual"}
                                        </Badge>
                                    )}
                                </span>
                                {contact?.phone && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 gap-1.5 text-xs"
                                        disabled={Boolean(contact.dnd_call || contact.dnd_all)}
                                        onClick={() =>
                                            openAndDial({
                                                toNumber: contact.phone!,
                                                contactId: contact.id,
                                                contactName: `${contact.first_name}${contact.last_name ? ` ${contact.last_name}` : ""}`,
                                            })
                                        }
                                    >
                                        <PhoneCall className="w-3.5 h-3.5" /> Call
                                    </Button>
                                )}
                            </SheetTitle>
                            <SheetDescription className="text-zinc-500 dark:text-zinc-400">
                                {contact
                                    ? "Manage contact details, DND preferences, tasks, and activity history."
                                    : "Add a new contact to your CRM."}
                            </SheetDescription>
                        </SheetHeader>

                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="profile">Profile</TabsTrigger>
                            <TabsTrigger value="tasks" disabled={!contact}>
                                Tasks{contactTasks.filter((t) => t.status !== "completed").length > 0 ? ` (${contactTasks.filter((t) => t.status !== "completed").length})` : ""}
                            </TabsTrigger>
                            <TabsTrigger value="deals" disabled={!contact}>Deals</TabsTrigger>
                            <TabsTrigger value="history" disabled={!contact}>History</TabsTrigger>
                        </TabsList>
                    </div>

                    {/* Content Section - Scrollable */}
                    <div className="flex-1 overflow-y-auto px-6 py-4">
                        <TabsContent value="profile" className="h-full mt-0 focus-visible:outline-none">
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                                {/* Name Fields */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="firstName">First Name</Label>
                                        <Input
                                            id="firstName"
                                            placeholder="Jane"
                                            {...form.register("firstName")}
                                        />
                                        {form.formState.errors.firstName && (
                                            <p className="text-sm text-red-500">
                                                {form.formState.errors.firstName.message}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="lastName">Last Name</Label>
                                        <Input
                                            id="lastName"
                                            placeholder="Doe"
                                            {...form.register("lastName")}
                                        />
                                    </div>
                                </div>

                                {/* Contact Info */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="jane@example.com"
                                            {...form.register("email")}
                                        />
                                        {form.formState.errors.email && (
                                            <p className="text-sm text-red-500">
                                                {form.formState.errors.email.message}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone</Label>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            placeholder="+15550000000"
                                            {...form.register("phone")}
                                        />
                                        {form.formState.errors.phone && (
                                            <p className="text-sm text-red-500">
                                                {form.formState.errors.phone.message}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Company & Birthday */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Company</Label>
                                        <Select
                                            value={form.watch("companyId") || "none"}
                                            onValueChange={(val) =>
                                                form.setValue("companyId", val === "none" ? null : val)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="No company" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">No company</SelectItem>
                                                {companies.map((c) => (
                                                    <SelectItem key={c.id} value={c.id}>
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="dateOfBirth">Date of Birth</Label>
                                        <Input
                                            id="dateOfBirth"
                                            type="date"
                                            {...form.register("dateOfBirth")}
                                        />
                                    </div>
                                </div>

                                {/* Source */}
                                <div className="space-y-2">
                                    <Label>Source</Label>
                                    <Select
                                        onValueChange={(val) => form.setValue("source", val)}
                                        value={form.watch("source") || "manual"}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select source" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="manual">Manual</SelectItem>
                                            <SelectItem value="referral">Referral</SelectItem>
                                            <SelectItem value="website">Website</SelectItem>
                                            <SelectItem value="advertisement">Advertisement</SelectItem>
                                            <SelectItem value="cold_outreach">Cold Outreach</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Tags */}
                                <div className="space-y-2">
                                    <Label>Tags</Label>
                                    <div className="flex flex-wrap gap-2 mb-2">
                                        {form.watch("tags")?.map((tag: string) => (
                                            <Badge key={tag} variant="secondary" className="gap-1">
                                                {tag}
                                                <X
                                                    className="h-3 w-3 cursor-pointer hover:text-red-500"
                                                    onClick={() => removeTag(tag)}
                                                />
                                            </Badge>
                                        ))}
                                    </div>
                                    <Input
                                        placeholder="Type tag and press Enter"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleAddTag}
                                    />
                                </div>

                                {/* Notes */}
                                <div className="space-y-2">
                                    <Label htmlFor="notes">Notes</Label>
                                    <Textarea
                                        id="notes"
                                        placeholder="Context or preferences for this contact..."
                                        className="min-h-[72px]"
                                        {...form.register("notes")}
                                    />
                                </div>

                                {/* Per-Channel DND */}
                                <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                                        <BellOff className="w-3.5 h-3.5" />
                                        Do Not Disturb (DND)
                                    </div>
                                    <div className="space-y-2.5 rounded-xl border border-zinc-200/80 dark:border-white/[0.08] p-3.5 bg-zinc-50/50 dark:bg-white/[0.02]">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="dnd-all" className="text-sm font-medium">
                                                Block All Channels
                                            </Label>
                                            <Switch
                                                id="dnd-all"
                                                checked={dndAll}
                                                onCheckedChange={(checked) => form.setValue("dndAll", checked)}
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-200/60 dark:border-white/[0.06]">
                                            <div className="flex items-center justify-between gap-2">
                                                <Label htmlFor="dnd-sms" className="text-xs">SMS</Label>
                                                <Switch
                                                    id="dnd-sms"
                                                    disabled={dndAll}
                                                    checked={dndAll || Boolean(form.watch("dndSms"))}
                                                    onCheckedChange={(checked) => form.setValue("dndSms", checked)}
                                                />
                                            </div>
                                            <div className="flex items-center justify-between gap-2">
                                                <Label htmlFor="dnd-email" className="text-xs">Email</Label>
                                                <Switch
                                                    id="dnd-email"
                                                    disabled={dndAll}
                                                    checked={dndAll || Boolean(form.watch("dndEmail"))}
                                                    onCheckedChange={(checked) => form.setValue("dndEmail", checked)}
                                                />
                                            </div>
                                            <div className="flex items-center justify-between gap-2">
                                                <Label htmlFor="dnd-call" className="text-xs">Calls</Label>
                                                <Switch
                                                    id="dnd-call"
                                                    disabled={dndAll}
                                                    checked={dndAll || Boolean(form.watch("dndCall"))}
                                                    onCheckedChange={(checked) => form.setValue("dndCall", checked)}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Dynamic Custom Fields */}
                                <CustomFieldsSection
                                    definitions={customFieldDefs}
                                    values={customFieldVals}
                                    onChange={(fieldDefId, value) =>
                                        setCustomFieldVals((prev) => ({ ...prev, [fieldDefId]: value }))
                                    }
                                />

                                {/* Actions Footer */}
                                <div className="flex justify-end gap-3 pt-6 mt-4 border-t border-zinc-100 dark:border-zinc-800">
                                    <Button variant="outline" type="button" onClick={onClose}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isLoading} className="bg-brand-600 hover:bg-brand-700 text-white">
                                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        {contact ? "Save Changes" : "Create Contact"}
                                    </Button>
                                </div>
                            </form>
                        </TabsContent>

                        <TabsContent value="tasks" className="h-full mt-0 focus-visible:outline-none">
                            {contact ? (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2">
                                        <Input
                                            placeholder="Add a follow-up task..."
                                            value={newTaskTitle}
                                            onChange={(e) => setNewTaskTitle(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    handleCreateQuickTask();
                                                }
                                            }}
                                        />
                                        <Button
                                            size="sm"
                                            onClick={handleCreateQuickTask}
                                            disabled={creatingTask || !newTaskTitle.trim()}
                                            className="shrink-0 gap-1"
                                        >
                                            {creatingTask ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                            Add
                                        </Button>
                                    </div>

                                    {isLoadingTasks ? (
                                        <div className="flex justify-center py-10">
                                            <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
                                        </div>
                                    ) : contactTasks.length === 0 ? (
                                        <div className="text-center py-10 text-xs text-zinc-500 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                                            No tasks linked to this contact yet.
                                        </div>
                                    ) : (
                                        <ul className="space-y-2">
                                            {contactTasks.map((t) => {
                                                const done = t.status === "completed";
                                                return (
                                                    <li
                                                        key={t.id}
                                                        className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-start gap-2.5"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleTask(t)}
                                                            className="mt-0.5 text-zinc-400 hover:text-primary"
                                                        >
                                                            {done ? (
                                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                            ) : (
                                                                <Circle className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                        <div className="flex-1 min-w-0">
                                                            <div className={cn("text-sm font-medium", done && "line-through text-zinc-400")}>
                                                                {t.title}
                                                            </div>
                                                            <div className="text-[11px] text-zinc-500 mt-0.5 flex items-center gap-2">
                                                                <span className="capitalize">{t.priority}</span>
                                                                {t.due_date && (
                                                                    <span>Due {format(new Date(t.due_date), "MMM d")}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}

                                    <div className="pt-2 text-right">
                                        <Link
                                            href="/dashboard/tasks"
                                            onClick={onClose}
                                            className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                                        >
                                            Open All Tasks <ExternalLink className="w-3 h-3" />
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-zinc-500">Save the contact first to manage tasks.</p>
                            )}
                        </TabsContent>

                        <TabsContent value="deals" className="h-full mt-0 focus-visible:outline-none">
                            {contact ? (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                                        <div>
                                            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Associated Deals</h4>
                                            <p className="text-xs text-zinc-500">Pipeline progression for this contact</p>
                                        </div>
                                        <Link
                                            href="/dashboard/pipelines"
                                            onClick={onClose}
                                            className="text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 flex items-center gap-1"
                                        >
                                            View Pipelines <ExternalLink className="w-3 h-3" />
                                        </Link>
                                    </div>

                                    {isLoadingDeals ? (
                                        <div className="flex flex-col items-center justify-center py-12 text-zinc-400 gap-2">
                                            <Loader2 className="w-6 h-6 animate-spin" />
                                            <p className="text-xs font-medium">Loading deals...</p>
                                        </div>
                                    ) : deals.length === 0 ? (
                                        <div className="text-center py-12 px-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                                            <TrendingUp className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">No deals found</p>
                                            <p className="text-xs text-zinc-500 mt-1 mb-4">No active opportunities associated with this contact.</p>
                                            <Link
                                                href="/dashboard/pipelines"
                                                onClick={onClose}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
                                            >
                                                Open Pipelines
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {deals.map((deal) => (
                                                <div
                                                    key={deal.id}
                                                    className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-white/[0.02] flex items-center justify-between"
                                                >
                                                    <div className="space-y-1">
                                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-tight">
                                                            {deal.title}
                                                        </p>
                                                        <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                                                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                                                {deal.pipeline_name}
                                                            </span>
                                                            <span>•</span>
                                                            <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-medium">
                                                                {deal.stage_name}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-col items-end gap-1">
                                                        <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                                            ${deal.value.toLocaleString()}
                                                        </span>
                                                        <span
                                                            className={cn(
                                                                "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
                                                                deal.status === "won"
                                                                    ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                                                    : deal.status === "lost"
                                                                    ? "bg-red-500/10 text-red-600 border border-red-500/20"
                                                                    : "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                                            )}
                                                        >
                                                            {deal.status}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                                    <p>Save the contact first to view deals.</p>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="history" className="h-full mt-0 focus-visible:outline-none">
                            {contact ? (
                                <ContactTimeline contactId={contact.id} />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                                    <p>Save the contact first to view history.</p>
                                </div>
                            )}
                        </TabsContent>
                    </div>
                </Tabs>
            </SheetContent>
        </Sheet>
    );
}
