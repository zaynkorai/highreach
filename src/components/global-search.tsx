"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    Building2,
    Calendar,
    CheckSquare,
    Columns3,
    Loader2,
    MessageSquare,
    PhoneCall,
    Users,
} from "lucide-react";
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command";
import type { GlobalSearchResult } from "@/types/crm";

const QUICK_NAV = [
    { label: "Contacts Directory", href: "/dashboard/pipelines/contacts", icon: Users },
    { label: "Companies", href: "/dashboard/pipelines/companies", icon: Building2 },
    { label: "Deals Board", href: "/dashboard/pipelines", icon: Columns3 },
    { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
    { label: "Unified Inbox", href: "/dashboard/inbox", icon: MessageSquare },
    { label: "Calls & Voice", href: "/dashboard/calls", icon: PhoneCall },
    { label: "Calendars", href: "/dashboard/calendars", icon: Calendar },
];

const GROUP_LABELS: Record<GlobalSearchResult["type"], string> = {
    contact: "Contacts",
    company: "Companies",
    deal: "Deals",
    conversation: "Conversations",
    appointment: "Appointments",
    task: "Tasks",
};

function ResultIcon({ type }: { type: GlobalSearchResult["type"] }) {
    switch (type) {
        case "contact": return <Users className="w-4 h-4 text-muted-foreground" />;
        case "company": return <Building2 className="w-4 h-4 text-muted-foreground" />;
        case "deal": return <Columns3 className="w-4 h-4 text-muted-foreground" />;
        case "conversation": return <MessageSquare className="w-4 h-4 text-muted-foreground" />;
        case "appointment": return <Calendar className="w-4 h-4 text-muted-foreground" />;
        case "task": return <CheckSquare className="w-4 h-4 text-muted-foreground" />;
    }
}

export function GlobalSearch() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<GlobalSearchResult[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        const handleCustomOpen = () => setOpen(true);

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("highreach:open-search", handleCustomOpen);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("highreach:open-search", handleCustomOpen);
        };
    }, []);

    useEffect(() => {
        if (!open) {
            setQuery("");
            setResults([]);
            return;
        }
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data = await res.json();
                    setResults(Array.isArray(data.results) ? data.results : []);
                }
            } catch {
                // aborted
            } finally {
                setLoading(false);
            }
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, open]);

    const go = (href: string) => {
        setOpen(false);
        router.push(href);
    };

    const grouped = results.reduce<Record<string, GlobalSearchResult[]>>((acc, item) => {
        acc[item.type] = acc[item.type] || [];
        acc[item.type].push(item);
        return acc;
    }, {});

    return (
        <CommandDialog
            open={open}
            onOpenChange={setOpen}
            title="Global Search"
            description="Search contacts, companies, deals, conversations, appointments, and tasks."
        >
            <CommandInput
                value={query}
                onValueChange={setQuery}
                placeholder="Search contacts, companies, deals, tasks..."
            />
            <CommandList>
                {loading && (
                    <div className="flex items-center justify-center py-6 text-xs text-muted-foreground gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Searching...
                    </div>
                )}

                {!loading && query.trim().length >= 2 && results.length === 0 && (
                    <CommandEmpty>No matches found.</CommandEmpty>
                )}

                {!loading &&
                    (Object.entries(grouped) as Array<[GlobalSearchResult["type"], GlobalSearchResult[]]>).map(
                        ([type, items]) => (
                            <CommandGroup key={type} heading={GROUP_LABELS[type]}>
                                {items.map((item) => (
                                    <CommandItem
                                        key={item.id}
                                        value={`${item.type} ${item.title} ${item.subtitle}`}
                                        onSelect={() => go(item.href)}
                                    >
                                        <ResultIcon type={item.type} />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium truncate">{item.title}</div>
                                            <div className="text-xs text-muted-foreground truncate">{item.subtitle}</div>
                                        </div>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        )
                    )}

                {query.trim().length < 2 && (
                    <>
                        <CommandSeparator />
                        <CommandGroup heading="Quick Navigation">
                            {QUICK_NAV.map((nav) => {
                                const Icon = nav.icon;
                                return (
                                    <CommandItem key={nav.href} value={nav.label} onSelect={() => go(nav.href)}>
                                        <Icon className="w-4 h-4 text-muted-foreground" />
                                        <span>{nav.label}</span>
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </>
                )}
            </CommandList>
        </CommandDialog>
    );
}
