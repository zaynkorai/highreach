"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { CustomFieldDef } from "@/types/crm";

interface CustomFieldsSectionProps {
    definitions: CustomFieldDef[];
    values: Record<string, string>;
    onChange: (fieldDefId: string, value: string) => void;
    compact?: boolean;
}

export function CustomFieldsSection({
    definitions,
    values,
    onChange,
    compact = false,
}: CustomFieldsSectionProps) {
    if (definitions.length === 0) return null;

    return (
        <div className={compact ? "space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800" : "space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800"}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Custom Fields
            </div>
            <div className="space-y-3">
                {definitions.map((def) => {
                    const val = values[def.id] ?? "";
                    const inputId = `cf-${def.id}`;

                    if (def.field_type === "boolean") {
                        return (
                            <div key={def.id} className="flex items-center justify-between py-1">
                                <Label htmlFor={inputId} className="text-sm font-normal">
                                    {def.label}
                                    {def.is_required && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Switch
                                    id={inputId}
                                    checked={val === "true"}
                                    onCheckedChange={(checked) => onChange(def.id, checked ? "true" : "false")}
                                />
                            </div>
                        );
                    }

                    if (def.field_type === "select") {
                        return (
                            <div key={def.id} className="space-y-1.5">
                                <Label htmlFor={inputId}>
                                    {def.label}
                                    {def.is_required && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Select
                                    value={val || "__empty__"}
                                    onValueChange={(next) => onChange(def.id, next === "__empty__" ? "" : next)}
                                >
                                    <SelectTrigger id={inputId}>
                                        <SelectValue placeholder="Select option" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__empty__">—</SelectItem>
                                        {def.options.map((opt) => (
                                            <SelectItem key={opt} value={opt}>
                                                {opt}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        );
                    }

                    if (def.field_type === "textarea") {
                        return (
                            <div key={def.id} className="space-y-1.5">
                                <Label htmlFor={inputId}>
                                    {def.label}
                                    {def.is_required && <span className="text-red-500 ml-0.5">*</span>}
                                </Label>
                                <Textarea
                                    id={inputId}
                                    required={def.is_required}
                                    value={val}
                                    onChange={(e) => onChange(def.id, e.target.value)}
                                    className="min-h-[68px]"
                                />
                            </div>
                        );
                    }

                    return (
                        <div key={def.id} className="space-y-1.5">
                            <Label htmlFor={inputId}>
                                {def.label}
                                {def.is_required && <span className="text-red-500 ml-0.5">*</span>}
                            </Label>
                            <Input
                                id={inputId}
                                required={def.is_required}
                                type={def.field_type === "number" ? "number" : def.field_type === "date" ? "date" : "text"}
                                value={val}
                                onChange={(e) => onChange(def.id, e.target.value)}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
