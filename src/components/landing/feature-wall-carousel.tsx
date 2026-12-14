"use client";

import { useState, useRef } from "react";
import {
  MagnifyingGlass,
  ArrowLeft,
  ArrowRight,
  ChatCircleDots,
  PhoneDisconnect,
  BookOpenText,
  Kanban,
  CalendarBlank,
  GitBranch,
  CreditCard,
  Star,
} from "@phosphor-icons/react";

interface FeatureCardItem {
  id: string;
  title: string;
  description: string;
  accent: string;
  icon: typeof ChatCircleDots;
  tags: string[];
  extraCount: string;
  previewHeader: string;
  previewRows: { label: string; meta: string; status: string }[];
}

const FEATURES: FeatureCardItem[] = [
  {
    id: "inbox",
    title: "Unified Inbox",
    description: "Reply to every SMS, email, and web lead from one shared team workspace.",
    accent: "#299764",
    icon: ChatCircleDots,
    tags: ["Two-Way SMS", "Team Email", "Internal Notes", "Canned Replies"],
    extraCount: "+18",
    previewHeader: "Inbox · 3 Unread",
    previewRows: [
      { label: "Marcus Vance", meta: "SMS · Just now", status: "AI Drafted" },
      { label: "Elena Rostova", meta: "Email · 2m ago", status: "Booked" },
      { label: "Team Note", meta: "Alex assigned Van 2", status: "Internal" },
    ],
  },
  {
    id: "missed-call",
    title: "Missed Call Text-Back",
    description: "Keep your existing number and text back unanswered callers in 1.2 seconds.",
    accent: "#fc6d2d",
    icon: PhoneDisconnect,
    tags: ["*71 Forwarding", "1.2s Trigger", "Auto-Intake", "No Porting"],
    extraCount: "+12",
    previewHeader: "Call Forwarding · Active",
    previewRows: [
      { label: "(512) 839-4412", meta: "Unanswered 14s", status: "SMS Sent" },
      { label: "Intent Extracted", meta: "Emergency Drain", status: "High" },
      { label: "Lead Captured", meta: "Added to Pipeline", status: "Synced" },
    ],
  },
  {
    id: "knowledge",
    title: "Business Knowledge Base",
    description: "Ground every reply in your pricing sheets, service areas, and FAQs.",
    accent: "#5a3cd7",
    icon: BookOpenText,
    tags: ["Pricing PDFs", "Service Areas", "FAQs", "Live Test Bench"],
    extraCount: "+24",
    previewHeader: "Knowledge Match · 94%",
    previewRows: [
      { label: "2026 Service Pricing.pdf", meta: "148 sections indexed", status: "Active" },
      { label: "Dispatch Zip Codes", meta: "Austin Metro", status: "Grounded" },
      { label: "Emergency SLA Rules", meta: "Same-day policy", status: "Verified" },
    ],
  },
  {
    id: "pipelines",
    title: "Visual Pipelines",
    description: "Track every quote, inspection, and booked job on drag-and-drop Kanban boards.",
    accent: "#e93d82",
    icon: Kanban,
    tags: ["Kanban Boards", "Deal Values", "Stage Triggers", "Win Metrics"],
    extraCount: "+16",
    previewHeader: "Pipeline · $42,800 Open",
    previewRows: [
      { label: "New Lead (8)", meta: "$9,400 est.", status: "Auto" },
      { label: "Estimate Sent (5)", meta: "$18,200 est.", status: "Active" },
      { label: "Booked & Won (12)", meta: "$15,200 closed", status: "Paid" },
    ],
  },
  {
    id: "calendars",
    title: "24/7 Calendar Sync",
    description: "Send booking links that only show real open slots with automatic drive buffers.",
    accent: "#0091ff",
    icon: CalendarBlank,
    tags: ["Google Calendar", "Outlook 365", "Drive Buffers", "Reminders"],
    extraCount: "+14",
    previewHeader: "Tomorrow · 3 Slots Open",
    previewRows: [
      { label: "9:00 AM — Van 1", meta: "Kitchen Sink Leak", status: "Confirmed" },
      { label: "11:30 AM — Open", meta: "30m drive buffer", status: "Available" },
      { label: "2:00 PM — Van 2", meta: "AC Diagnostics", status: "Confirmed" },
    ],
  },
  {
    id: "automations",
    title: "Workflow Automations",
    description: "Build automated follow-up sequences with wait timers and smart branching.",
    accent: "#e59900",
    icon: GitBranch,
    tags: ["Triggers", "If/Else Logic", "Wait Steps", "Webhooks"],
    extraCount: "+30",
    previewHeader: "Flow: Missed Call Follow-Up",
    previewRows: [
      { label: "Trigger: Call Missed", meta: "Instant execution", status: "Step 1" },
      { label: "Wait: 15 Minutes", meta: "If no reply", status: "Step 2" },
      { label: "Send Booking Link", meta: "SMS + CRM tag", status: "Step 3" },
    ],
  },
  {
    id: "payments",
    title: "Text-to-Pay Invoicing",
    description: "Drop Apple Pay and card checkout links straight into the SMS conversation.",
    accent: "#078d3b",
    icon: CreditCard,
    tags: ["Apple Pay", "Google Pay", "Card Checkout", "Auto Receipts"],
    extraCount: "+9",
    previewHeader: "Invoice #1094 · $285.00",
    previewRows: [
      { label: "Emergency Drain Clear", meta: "Sent via SMS", status: "Paid" },
      { label: "Apple Pay •••• 4092", meta: "83% paid <1 hr", status: "Instant" },
      { label: "SMS Receipt", meta: "Delivered to client", status: "Done" },
    ],
  },
  {
    id: "reputation",
    title: "Reputation AI",
    description: "Turn completed jobs into 5-star Google reviews with drafted owner replies.",
    accent: "#3e63dd",
    icon: Star,
    tags: ["Google Business", "1-Tap Link", "Sentiment", "Reply Drafts"],
    extraCount: "+11",
    previewHeader: "Rating: 4.9 ★ (+14 this mo)",
    previewRows: [
      { label: "Sarah T. — 5.0 ★", meta: "“At my house in 45 min”", status: "Replied" },
      { label: "Review Request", meta: "Sent on Job Won", status: "Auto" },
      { label: "Sentiment Monitor", meta: "100% positive week", status: "Live" },
    ],
  },
];

export function FeatureWallCarousel() {
  const [query, setQuery] = useState("");
  const [scrollProgress, setScrollProgress] = useState(18);
  const trackRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setScrollProgress(100);
      return;
    }
    const pct = 18 + (el.scrollLeft / maxScroll) * 82;
    setScrollProgress(Math.min(100, Math.max(18, pct)));
  };

  const filtered = FEATURES.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const scrollByCards = (direction: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({
      left: direction * 404,
      behavior: "smooth",
    });
  };

  return (
    <section id="features" className="py-20 sm:py-24 bg-white">
      <div className="max-w-[1120px] mx-auto px-5">
        {/* Centered two-tone heading */}
        <div className="text-center max-w-[700px] mx-auto">
          <h2 className="font-display text-[34px] sm:text-[48px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
            Every tool your team needs,{" "}
            <span className="text-[#646464]">already connected</span>
          </h2>
          <p className="font-ui text-[16px] sm:text-[18px] text-[#646464] mt-3 tracking-[-0.25px]">
            Inbox, CRM, calendars, invoicing, and grounded AI built to work as one.
          </p>

          {/* Centered Pill Search Input */}
          <div className="mt-7 max-w-[440px] mx-auto relative">
            <MagnifyingGlass weight="bold" className="w-4 h-4 text-[#838383] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search features, like SMS, Calendar, or AI"
              className="w-full h-12 pl-11 pr-4 rounded-full bg-white border border-[#e8e8e8] text-[14px] text-[#202020] placeholder:text-[#838383] focus:outline-none focus:border-[#6647f0]/50 focus:shadow-[0_0_0_3px_rgba(102,71,240,0.12)] transition-all"
            />
          </div>
        </div>
      </div>

      {/* Horizontal Scroll-Snap Track */}
      <div className="mt-10 max-w-[1360px] mx-auto px-5">
        {filtered.length === 0 ? (
          <div className="max-w-[440px] mx-auto py-12 text-center rounded-[20px] border border-[#e8e8e8] bg-[#f8f9fa]">
            <p className="text-[14px] font-medium text-[#202020]">
              No features match &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 px-4 py-1.5 rounded-full bg-[#202020] text-white text-[12px] font-semibold"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory cu-no-scrollbar pb-3"
          >
            {filtered.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.id}
                  className="snap-start shrink-0 w-[330px] sm:w-[376px] rounded-[24px] border border-[#e8e8e8] bg-[#f8f9fa] p-6 flex flex-col justify-between hover:border-[#d4d4d4] transition-colors"
                >
                  <div>
                    {/* Icon + Title */}
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-[8px] flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: item.accent }}
                      >
                        <Icon weight="fill" className="w-4 h-4" />
                      </div>
                      <h3 className="font-display text-[19px] font-bold tracking-[-0.025em] text-[#202020]">
                        {item.title}
                      </h3>
                    </div>

                    <p className="font-ui text-[14px] leading-[1.45] text-[#646464] mt-2.5">
                      {item.description}
                    </p>

                    {/* Feature Pill Tags */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-white border border-[#e8e8e8] text-[11px] font-medium text-[#646464]"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="px-2.5 py-1 rounded-full bg-[#f0f0f0] text-[11px] font-semibold text-[#202020]">
                        {item.extraCount}
                      </span>
                    </div>
                  </div>

                  {/* Cropped Mini Product UI Preview */}
                  <div className="mt-6 rounded-[16px] bg-white border border-[#e8e8e8] p-3.5 shadow-[0_6px_18px_-10px_rgba(0,0,0,0.12)]">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#f0f0f0]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: item.accent }}
                        />
                        <span className="text-[11px] font-semibold text-[#202020]">
                          {item.previewHeader}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[#838383]">LIVE</span>
                    </div>

                    <div className="space-y-2">
                      {item.previewRows.map((r) => (
                        <div
                          key={r.label}
                          className="flex items-center justify-between text-[11px] py-1 px-2 rounded-[8px] bg-[#f8f9fa]"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold text-[#202020] truncate">
                              {r.label}
                            </div>
                            <div className="text-[10px] text-[#646464] truncate">
                              {r.meta}
                            </div>
                          </div>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                            style={{
                              backgroundColor: `${item.accent}16`,
                              color: item.accent,
                            }}
                          >
                            {r.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Progress Bar + Arrow Controls ( thin progress track) */}
        <div className="max-w-[1120px] mx-auto mt-6 flex items-center justify-between gap-4">
          <div className="w-[180px] sm:w-[240px] h-[2px] bg-[#e8e8e8] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#202020] transition-all duration-150"
              style={{ width: `${scrollProgress}%` }}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByCards(-1)}
              aria-label="Scroll features left"
              className="w-10 h-10 rounded-full border border-[#e8e8e8] bg-white hover:bg-[#f8f9fa] flex items-center justify-center text-[#202020] transition-colors"
            >
              <ArrowLeft weight="bold" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCards(1)}
              aria-label="Scroll features right"
              className="w-10 h-10 rounded-full border border-[#e8e8e8] bg-white hover:bg-[#f8f9fa] flex items-center justify-center text-[#202020] transition-colors"
            >
              <ArrowRight weight="bold" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
