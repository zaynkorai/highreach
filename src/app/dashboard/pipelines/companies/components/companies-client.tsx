"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Building2, Edit2, Globe, Loader2, Mail, Phone, Plus, Search, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import type { CompanyRecord } from "@/types/crm";
import { createCompany, deleteCompany, getCompanyContacts, updateCompany } from "../actions";

interface LinkedContact {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string | null;
    phone: string | null;
}

export function CompaniesClient({ initialCompanies }: { initialCompanies: CompanyRecord[] }) {
    const [companies, setCompanies] = useState<CompanyRecord[]>(initialCompanies);
    const [search, setSearch] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<CompanyRecord | null>(null);
    const [saving, setSaving] = useState(false);
    const [viewing, setViewing] = useState<CompanyRecord | null>(null);
    const [linkedContacts, setLinkedContacts] = useState<LinkedContact[]>([]);
    const [loadingContacts, setLoadingContacts] = useState(false);

    const [form, setForm] = useState({
        name: "",
        domain: "",
        website: "",
        industry: "",
        phone: "",
        email: "",
        address: "",
        notes: "",
    });

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return companies;
        return companies.filter((c) =>
            `${c.name} ${c.domain || ""} ${c.industry || ""} ${c.email || ""}`.toLowerCase().includes(q)
        );
    }, [companies, search]);

    const openCreate = () => {
        setEditing(null);
        setForm({ name: "", domain: "", website: "", industry: "", phone: "", email: "", address: "", notes: "" });
        setDialogOpen(true);
    };

    const openEdit = (company: CompanyRecord) => {
        setEditing(company);
        setForm({
            name: company.name,
            domain: company.domain || "",
            website: company.website || "",
            industry: company.industry || "",
            phone: company.phone || "",
            email: company.email || "",
            address: company.address || "",
            notes: company.notes || "",
        });
        setDialogOpen(true);
    };

    const openDetails = async (company: CompanyRecord) => {
        setViewing(company);
        setLoadingContacts(true);
        const res = await getCompanyContacts(company.id);
        if (res.success && res.data) {
            setLinkedContacts(res.data);
        } else {
            setLinkedContacts([]);
        }
        setLoadingContacts(false);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        setSaving(true);
        try {
            if (editing) {
                const res = await updateCompany(editing.id, form);
                if (!res.success) {
                    toast.error(res.error || "Failed to update company");
                    return;
                }
                setCompanies((prev) =>
                    prev.map((c) => (c.id === editing.id ? { ...res.data, contacts_count: c.contacts_count } : c))
                );
                toast.success("Company updated");
            } else {
                const res = await createCompany(form);
                if (!res.success) {
                    toast.error(res.error || "Failed to create company");
                    return;
                }
                setCompanies((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
                toast.success("Company created");
            }
            setDialogOpen(false);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (company: CompanyRecord) => {
        if (!confirm(`Delete "${company.name}"? Linked contacts will remain and be unlinked.`)) return;
        const res = await deleteCompany(company.id);
        if (!res.success) {
            toast.error(res.error || "Failed to delete company");
            return;
        }
        setCompanies((prev) => prev.filter((c) => c.id !== company.id));
        if (viewing?.id === company.id) setViewing(null);
        toast.success("Company deleted");
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-foreground">Companies</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Manage B2B accounts and linked contacts.
                    </p>
                </div>
                <Button onClick={openCreate} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Company
                </Button>
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search companies..."
                    className="pl-9 bg-white dark:bg-zinc-900"
                />
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.08] rounded-2xl overflow-hidden">
                {filtered.length === 0 ? (
                    <div className="py-16 text-center text-sm text-muted-foreground">
                        <Building2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No companies found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-50/50 dark:bg-white/[0.02] border-b border-zinc-200 dark:border-white/[0.08]">
                                <tr>
                                    <th className="px-6 py-3.5 font-semibold">Company</th>
                                    <th className="px-6 py-3.5 font-semibold">Industry</th>
                                    <th className="px-6 py-3.5 font-semibold">Contact Info</th>
                                    <th className="px-6 py-3.5 font-semibold">Contacts</th>
                                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                                {filtered.map((company) => (
                                    <tr key={company.id} className="group hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                                        <td className="px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => openDetails(company)}
                                                className="text-left hover:underline font-semibold text-foreground"
                                            >
                                                {company.name}
                                            </button>
                                            {(company.domain || company.website) && (
                                                <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                                    <Globe className="w-3 h-3" /> {company.domain || company.website}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-muted-foreground">
                                            {company.industry || "-"}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-muted-foreground space-y-0.5">
                                            {company.email && <div className="flex items-center gap-1.5"><Mail className="w-3 h-3" /> {company.email}</div>}
                                            {company.phone && <div className="flex items-center gap-1.5"><Phone className="w-3 h-3" /> {company.phone}</div>}
                                            {!company.email && !company.phone && "-"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <Badge variant="secondary" className="gap-1 text-xs">
                                                <Users className="w-3 h-3" /> {company.contacts_count ?? 0}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(company)}>
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-red-500" onClick={() => handleDelete(company)}>
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editing ? "Edit Company" : "Add Company"}</DialogTitle>
                        <DialogDescription>Store account details to link multiple contacts.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSave} className="space-y-3.5">
                        <div className="space-y-1">
                            <Label htmlFor="co-name">Name</Label>
                            <Input id="co-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Heating & Air" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor="co-domain">Domain</Label>
                                <Input id="co-domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="acme.com" />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="co-industry">Industry</Label>
                                <Input id="co-industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="HVAC" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor="co-email">Email</Label>
                                <Input id="co-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="hello@acme.com" />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="co-phone">Phone (E.164)</Label>
                                <Input id="co-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+15551234567" />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="co-website">Website</Label>
                            <Input id="co-website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://acme.com" />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="co-address">Address</Label>
                            <Input id="co-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Main St, Austin, TX" />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="co-notes">Notes</Label>
                            <Textarea id="co-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-[70px]" />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={saving || !form.name.trim()}>
                                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                {editing ? "Save Changes" : "Create Company"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Sheet open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
                <SheetContent className="sm:max-w-md">
                    {viewing && (
                        <div className="space-y-6">
                            <SheetHeader>
                                <SheetTitle>{viewing.name}</SheetTitle>
                                <SheetDescription>{viewing.industry || "Company Account"}</SheetDescription>
                            </SheetHeader>
                            <div className="space-y-2 text-sm">
                                {viewing.domain && <div><span className="text-muted-foreground">Domain:</span> {viewing.domain}</div>}
                                {viewing.website && <div><span className="text-muted-foreground">Website:</span> {viewing.website}</div>}
                                {viewing.email && <div><span className="text-muted-foreground">Email:</span> {viewing.email}</div>}
                                {viewing.phone && <div><span className="text-muted-foreground">Phone:</span> {viewing.phone}</div>}
                                {viewing.address && <div><span className="text-muted-foreground">Address:</span> {viewing.address}</div>}
                                {viewing.notes && <p className="text-xs text-muted-foreground pt-2 whitespace-pre-wrap">{viewing.notes}</p>}
                            </div>
                            <div className="space-y-2 pt-4 border-t border-zinc-200 dark:border-white/[0.08]">
                                <h4 className="text-sm font-semibold">Linked Contacts ({linkedContacts.length})</h4>
                                {loadingContacts ? (
                                    <div className="py-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                                ) : linkedContacts.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">No contacts linked to this company yet. Assign a company inside any contact profile.</p>
                                ) : (
                                    <ul className="space-y-2">
                                        {linkedContacts.map((c) => (
                                            <li key={c.id} className="p-3 rounded-lg border border-zinc-200 dark:border-white/[0.08] text-xs">
                                                <div className="font-semibold text-foreground">{c.firstName} {c.lastName}</div>
                                                <div className="text-muted-foreground">{c.email || c.phone || "No contact info"}</div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}
