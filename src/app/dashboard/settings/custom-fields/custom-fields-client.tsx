"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toFieldKey } from "@/lib/validations/crm";
import type { CustomFieldDef, CustomFieldEntityType, CustomFieldType } from "@/types/crm";
import { createCustomFieldDef, deleteCustomFieldDef } from "./actions";

export function CustomFieldsClient({ initialDefinitions }: { initialDefinitions: CustomFieldDef[] }) {
    const [definitions, setDefinitions] = useState<CustomFieldDef[]>(initialDefinitions);
    const [entityTab, setEntityTab] = useState<CustomFieldEntityType>("contact");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    const [label, setLabel] = useState("");
    const [fieldKey, setFieldKey] = useState("");
    const [fieldType, setFieldType] = useState<CustomFieldType>("text");
    const [optionsRaw, setOptionsRaw] = useState("");
    const [isRequired, setIsRequired] = useState(false);

    const openCreate = () => {
        setLabel("");
        setFieldKey("");
        setFieldType("text");
        setOptionsRaw("");
        setIsRequired(false);
        setDialogOpen(true);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const options =
                fieldType === "select"
                    ? optionsRaw.split(",").map((s) => s.trim()).filter(Boolean)
                    : [];
            const res = await createCustomFieldDef({
                entityType: entityTab,
                label: label.trim(),
                fieldKey: fieldKey.trim() || toFieldKey(label),
                fieldType,
                options,
                isRequired,
                orderIndex: definitions.filter((d) => d.entity_type === entityTab).length,
            });
            if (!res.success) {
                toast.error(res.error || "Failed to create custom field");
                return;
            }
            setDefinitions((prev) => [...prev, res.data]);
            setDialogOpen(false);
            toast.success("Custom field created");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (def: CustomFieldDef) => {
        if (!confirm(`Delete custom field "${def.label}"? All saved values will be removed.`)) return;
        const res = await deleteCustomFieldDef(def.id);
        if (!res.success) {
            toast.error(res.error || "Failed to delete field");
            return;
        }
        setDefinitions((prev) => prev.filter((d) => d.id !== def.id));
        toast.success("Custom field deleted");
    };

    const renderList = (entityType: CustomFieldEntityType) => {
        const list = definitions.filter((d) => d.entity_type === entityType);
        if (list.length === 0) {
            return (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-zinc-200 dark:border-white/10 rounded-xl">
                    No custom fields configured for {entityType === "contact" ? "contacts" : "opportunities"} yet.
                </div>
            );
        }
        return (
            <div className="divide-y divide-zinc-100 dark:divide-white/[0.06] border border-zinc-200 dark:border-white/[0.08] rounded-2xl bg-white dark:bg-zinc-900 overflow-hidden">
                {list.map((def) => (
                    <div key={def.id} className="flex items-center justify-between px-5 py-3.5">
                        <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">{def.label}</span>
                                <Badge variant="outline" className="text-[10px] font-mono">{def.field_key}</Badge>
                                <Badge variant="secondary" className="text-[10px] capitalize">{def.field_type}</Badge>
                                {def.is_required && <Badge className="text-[10px]">Required</Badge>}
                            </div>
                            {def.field_type === "select" && def.options.length > 0 && (
                                <p className="text-xs text-muted-foreground">Options: {def.options.join(", ")}</p>
                            )}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-zinc-400 hover:text-red-500"
                            onClick={() => handleDelete(def)}
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">Custom Fields</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Define additional fields for contacts and pipeline opportunities.
                    </p>
                </div>
                <Button onClick={openCreate} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Field
                </Button>
            </div>

            <Tabs value={entityTab} onValueChange={(v) => setEntityTab(v as CustomFieldEntityType)}>
                <TabsList>
                    <TabsTrigger value="contact">Contacts</TabsTrigger>
                    <TabsTrigger value="opportunity">Opportunities</TabsTrigger>
                </TabsList>
                <TabsContent value="contact" className="mt-4">{renderList("contact")}</TabsContent>
                <TabsContent value="opportunity" className="mt-4">{renderList("opportunity")}</TabsContent>
            </Tabs>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>New {entityTab === "contact" ? "Contact" : "Opportunity"} Field</DialogTitle>
                        <DialogDescription>Fields appear automatically on record profiles.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cf-label">Label</Label>
                            <Input
                                id="cf-label"
                                required
                                value={label}
                                onChange={(e) => {
                                    setLabel(e.target.value);
                                    if (!fieldKey) setFieldKey(toFieldKey(e.target.value));
                                }}
                                placeholder="Property Size"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cf-key">Field Key</Label>
                            <Input
                                id="cf-key"
                                required
                                value={fieldKey}
                                onChange={(e) => setFieldKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))}
                                placeholder="property_size"
                                className="font-mono text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Type</Label>
                            <Select value={fieldType} onValueChange={(v) => setFieldType(v as CustomFieldType)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="text">Text</SelectItem>
                                    <SelectItem value="textarea">Long Text</SelectItem>
                                    <SelectItem value="number">Number</SelectItem>
                                    <SelectItem value="date">Date</SelectItem>
                                    <SelectItem value="boolean">Checkbox</SelectItem>
                                    <SelectItem value="select">Dropdown Select</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {fieldType === "select" && (
                            <div className="space-y-1.5">
                                <Label htmlFor="cf-options">Options (comma-separated)</Label>
                                <Input
                                    id="cf-options"
                                    value={optionsRaw}
                                    onChange={(e) => setOptionsRaw(e.target.value)}
                                    placeholder="Small, Medium, Large"
                                />
                            </div>
                        )}
                        <div className="flex items-center justify-between pt-1">
                            <Label htmlFor="cf-required">Required field</Label>
                            <Switch id="cf-required" checked={isRequired} onCheckedChange={setIsRequired} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={saving || !label.trim()}>
                                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Create Field
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
