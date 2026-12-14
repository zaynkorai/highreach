"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ArrowRight,
  Wrench,
  Stethoscope,
  House,
  Sun,
  CarProfile,
  Scales,
} from "@phosphor-icons/react";

interface IndustrySolution {
  id: string;
  tabLabel: string;
  headlineDark: string;
  headlineMuted: string;
  description: string;
  replaces: string[];
  bullets: string[];
  agents: { name: string; action: string; color: string }[];
}

const SOLUTIONS: IndustrySolution[] = [
  {
    id: "trades",
    tabLabel: "Plumbing & HVAC",
    headlineDark: "Book every urgent call,",
    headlineMuted: "even on a rooftop",
    description:
      "When technicians are under a sink or in an attic, HighReach texts callers back immediately, gathers photos and addresses, and queues the dispatch.",
    replaces: ["Voicemail", "Personal Cell SMS", "Paper Estimates", "Call Centers"],
    bullets: [
      "Instant *71 missed-call text-back in 1.2 seconds",
      "Auto-collects issue photos, zip code, and urgency",
      "Sends Apple Pay checkout links before you leave the driveway",
    ],
    agents: [
      {
        name: "Dispatch Intake",
        action: "captures emergency leak details & zip code via SMS",
        color: "#fc6d2d",
      },
      {
        name: "Slot Booking",
        action: "locks in open Van 2 arrival windows with drive buffers",
        color: "#0091ff",
      },
      {
        name: "Text Invoicing",
        action: "texts Stripe Apple Pay link upon job completion",
        color: "#299764",
      },
      {
        name: "Review Follow-Up",
        action: "triggers 1-tap Google review request 2 hours post-job",
        color: "#6647f0",
      },
    ],
  },
  {
    id: "dental",
    tabLabel: "Dental & Clinics",
    headlineDark: "Fill every chair,",
    headlineMuted: "without front-desk burnout",
    description:
      "Front desks miss 30%+ of inbound calls during check-in rushes. HighReach answers via SMS, checks insurance FAQs, and books consultations 24/7.",
    replaces: ["Hold Music", "Sticky Notes", "Manual Reminders", "Voicemail"],
    bullets: [
      "Answers insurance, hours, and new-patient FAQs from your Knowledge Base",
      "Syncs directly with Google Calendar & Outlook provider schedules",
      "Automated SMS appointment reminders reduce no-shows",
    ],
    agents: [
      {
        name: "Patient Intake",
        action: "welcomes new patients and confirms visit type via SMS",
        color: "#0091ff",
      },
      {
        name: "FAQ Lookup",
        action: "answers PPO coverage & hygiene pricing accurately",
        color: "#6647f0",
      },
      {
        name: "Chair Scheduling",
        action: "books open hygiene slots with Dr. Chen automatically",
        color: "#299764",
      },
      {
        name: "Review Replies",
        action: "drafts warm responses to every 5-star Google review",
        color: "#e93d82",
      },
    ],
  },
  {
    id: "realty",
    tabLabel: "Real Estate",
    headlineDark: "Respond to buyers first,",
    headlineMuted: "win the listing",
    description:
      "In real estate, 5 minutes late means losing the buyer. HighReach replies to portal leads and missed showing calls immediately and books walkthroughs.",
    replaces: ["Slow CRM Drip", "Spreadsheets", "Missed Showing Calls"],
    bullets: [
      "Instant SMS follow-up for Zillow, web forms, and yard-sign calls",
      "Qualifies budget, timeline, and pre-approval status automatically",
      "Logs every conversation and showing stage in one visual pipeline",
    ],
    agents: [
      {
        name: "Instant Reply",
        action: "replies to new listing inquiries in under 2 seconds",
        color: "#6647f0",
      },
      {
        name: "Buyer Qualification",
        action: "gathers target neighborhood, budget, and move-in date",
        color: "#0091ff",
      },
      {
        name: "Showing Booking",
        action: "adds qualified buyers to Saturday walkthrough slots",
        color: "#299764",
      },
      {
        name: "Pipeline Sync",
        action: "moves active deals from Inquiry to Showing Scheduled",
        color: "#fc6d2d",
      },
    ],
  },
  {
    id: "roofing",
    tabLabel: "Roofing & Solar",
    headlineDark: "Turn storm surges",
    headlineMuted: "into booked inspections",
    description:
      "Handle 10× call volume after storms without dropping a single homeowner. Collect roof photos, property addresses, and inspection times automatically.",
    replaces: ["Answering Services", "Clipboards", "Scattered Texts"],
    bullets: [
      "Captures unlimited simultaneous missed calls during peak demand",
      "Routes territories and multi-truck crews cleanly in shared inbox",
      "Tracks every estimate value across visual Kanban stages",
    ],
    agents: [
      {
        name: "Storm Intake",
        action: "collects property address & damage photos via MMS",
        color: "#fc6d2d",
      },
      {
        name: "Territory Routing",
        action: "routes inspection leads to the right field estimator",
        color: "#0091ff",
      },
      {
        name: "Proposal Follow-Up",
        action: "nudges open proposals automatically after 48 hours",
        color: "#6647f0",
      },
      {
        name: "Review Requests",
        action: "builds local 5-star map pack authority automatically",
        color: "#299764",
      },
    ],
  },
  {
    id: "auto",
    tabLabel: "Auto & Detailing",
    headlineDark: "Keep bays full,",
    headlineMuted: "hands on the work",
    description:
      "Shop owners can't answer phones over air tools. HighReach quotes packages from your pricing sheet, books drop-offs, and sends text-to-pay receipts.",
    replaces: ["Missed Shop Calls", "Paper Work Orders", "Manual Quotes"],
    bullets: [
      "Quotes ceramic coating, tint, or service tiers from uploaded PDFs",
      "Confirms vehicle make, model, and drop-off window via SMS",
      "Collects deposits or final balances via Apple Pay links",
    ],
    agents: [
      {
        name: "Package Quoting",
        action: "shares exact package pricing from your service catalog",
        color: "#e93d82",
      },
      {
        name: "Bay Scheduling",
        action: "books drop-off times without overbooking shop bays",
        color: "#0091ff",
      },
      {
        name: "Pickup & Payment",
        action: "texts ready-for-pickup notice with instant pay link",
        color: "#299764",
      },
      {
        name: "Service Reminders",
        action: "schedules 6-month maintenance check-ins automatically",
        color: "#6647f0",
      },
    ],
  },
  {
    id: "legal",
    tabLabel: "Law & Consulting",
    headlineDark: "Qualify every intake,",
    headlineMuted: "never miss a client",
    description:
      "Capture urgent consultations after hours or during court sessions. HighReach gathers case details privately and schedules paid discovery calls.",
    replaces: ["Voicemail Boxes", "Intake Forms", "Phone Tag"],
    bullets: [
      "Immediate, discreet SMS intake for unanswered office lines",
      "Organizes client notes, emails, and texts in one tenant-isolated CRM",
      "Books paid or free discovery consultations on partner calendars",
    ],
    agents: [
      {
        name: "Matter Intake",
        action: "captures matter type and urgency while you are in session",
        color: "#3e63dd",
      },
      {
        name: "Conflict Screening",
        action: "gathers conflict-check details before the first call",
        color: "#6647f0",
      },
      {
        name: "Consult Booking",
        action: "schedules 30-minute discovery calls on Outlook 365",
        color: "#0091ff",
      },
      {
        name: "Thread Summary",
        action: "summarizes the full SMS thread for partner review",
        color: "#299764",
      },
    ],
  },
];

const ICON_MAP: Record<string, typeof Wrench> = {
  trades: Wrench,
  dental: Stethoscope,
  realty: House,
  roofing: Sun,
  auto: CarProfile,
  legal: Scales,
};

export function IndustrySolutionsTabs() {
  const [activeId, setActiveId] = useState<string>("trades");
  const current = SOLUTIONS.find((s) => s.id === activeId) ?? SOLUTIONS[0];
  const ActiveIcon = ICON_MAP[current.id] ?? Wrench;

  return (
    <section id="industries" className="py-20 sm:py-24 px-5 bg-white">
      <div className="max-w-[1120px] mx-auto">
        {/* Centered two-tone heading */}
        <div className="text-center max-w-[680px] mx-auto">
          <h2 className="font-display text-[34px] sm:text-[48px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
            AI solutions for{" "}
            <span className="text-[#646464]">every service team</span>
          </h2>
          <p className="font-ui text-[16px] sm:text-[18px] text-[#646464] mt-3 tracking-[-0.25px]">
            Core intake, booking, and follow-up workflows for your trade.
          </p>
        </div>

        {/*  Dashed-to-Solid Pill Tab Row */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          {SOLUTIONS.map((sol) => {
            const isActive = sol.id === activeId;
            return (
              <button
                key={sol.id}
                type="button"
                onClick={() => setActiveId(sol.id)}
                className={`px-4 py-2 rounded-full text-[13px] font-medium transition-all ${
                  isActive
                    ? "border border-solid border-[#0091ff] bg-[#edf6fd] text-[#0091ff] font-semibold"
                    : "border border-dashed border-[#d9d9d9] bg-white text-[#646464] hover:border-[#b0b0b0] hover:text-[#202020]"
                }`}
              >
                {sol.tabLabel}
              </button>
            );
          })}
        </div>

        {/* 2-Column Rounded Card Container (#f8f9fa, 32px radius) */}
        <div className="mt-8 rounded-[32px] bg-[#f8f9fa] border border-[#e8e8e8] p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#e8e8e8] text-[12px] font-semibold text-[#202020]">
              <ActiveIcon weight="duotone" className="w-4 h-4 text-[#0091ff]" />
              <span>{current.tabLabel}</span>
            </div>

            <h3 className="font-display text-[30px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
              {current.headlineDark}{" "}
              <span className="text-[#646464]">{current.headlineMuted}</span>
            </h3>

            <p className="font-ui text-[15px] sm:text-[16px] leading-[1.5] text-[#646464]">
              {current.description}
            </p>

            {/* REPLACES Row */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#838383]">
                REPLACES
              </div>
              <div className="flex flex-wrap gap-1.5">
                {current.replaces.map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 rounded-[8px] bg-white border border-[#e8e8e8] text-[12px] font-medium text-[#646464]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* 3 Checkmark Bullets */}
            <ul className="space-y-2.5 pt-1">
              {current.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-[14px] text-[#202020] leading-snug"
                >
                  <Check weight="bold" className="w-4 h-4 text-[#0091ff] shrink-0 mt-0.5" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column: 4 Stacked Elevated White Agent-Action Cards */}
          <div className="lg:col-span-6 space-y-3">
            {current.agents.map((agent) => (
              <div
                key={agent.name}
                className="p-4 rounded-[16px] bg-white border border-[#e8e8e8]/90 shadow-[0_1px_3px_0_rgba(0,0,0,0.08),0_1px_2px_-1px_rgba(0,0,0,0.08)] flex items-center gap-3.5 hover:border-[#d4d4d4] transition-colors"
              >
                <div className="shrink-0">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-[13px]"
                    style={{ backgroundColor: agent.color }}
                  >
                    {agent.name.slice(0, 2).toUpperCase()}
                  </div>
                </div>

                <div className="text-[14px] leading-snug text-[#202020]">
                  <strong className="font-semibold">{agent.name}</strong>{" "}
                  <span className="text-[#646464]">{agent.action}</span>
                </div>
              </div>
            ))}

            <div className="pt-3">
              <Link
                href="/signup"
                className="w-full sm:w-auto h-[48px] px-6 rounded-[12px] bg-[#202020] hover:bg-[#202020]/85 text-white font-ui text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore {current.tabLabel} workflow</span>
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
