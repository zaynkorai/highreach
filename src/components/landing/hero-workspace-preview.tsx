"use client";

import { useState } from "react";
import {
  Tray,
  UsersThree,
  Kanban,
  CalendarBlank,
  BookOpenText,
  PhoneDisconnect,
  CheckCircle,
  Pause,
  Play,
} from "@phosphor-icons/react";

type WorkspaceTab = "sms" | "missed" | "pipelines" | "calendars";

const TAB_ITEMS: { id: WorkspaceTab; label: string; color: string }[] = [
  { id: "sms", label: "# Live SMS", color: "#6647f0" },
  { id: "missed", label: "Missed Calls", color: "#fc6d2d" },
  { id: "pipelines", label: "Deal Pipeline", color: "#0091ff" },
  { id: "calendars", label: "Booked Jobs", color: "#299764" },
];

const ROWS_BY_TAB: Record<
  WorkspaceTab,
  {
    name: string;
    pill?: string;
    pillTone?: "purple" | "orange" | "green" | "blue";
    owner: string;
    ownerBg: string;
    done?: boolean;
  }[]
> = {
  sms: [
    {
      name: "Kitchen sink pipe leak — Marcus Vance",
      pill: "Auto-reply sent · 1.2s",
      pillTone: "purple",
      owner: "AR",
      ownerBg: "#6647f0",
      done: true,
    },
    {
      name: "New patient cleaning — Elena Rostova",
      pill: "Booking slot...",
      pillTone: "blue",
      owner: "DC",
      ownerBg: "#0091ff",
    },
    {
      name: "12th St walkthrough — David Sterling",
      pill: "Confirmed Sat 10 AM",
      pillTone: "green",
      owner: "SR",
      ownerBg: "#299764",
    },
    {
      name: "Emergency AC repair — Hannah Park",
      owner: "KT",
      ownerBg: "#fc6d2d",
    },
    {
      name: "Send estimate invoice — Oakridge Repipe",
      owner: "MV",
      ownerBg: "#e93d82",
    },
  ],
  missed: [
    {
      name: "(512) 839-4412 — Unanswered 14s",
      pill: "SMS delivered · 1.2s",
      pillTone: "orange",
      owner: "AR",
      ownerBg: "#fc6d2d",
      done: true,
    },
    {
      name: "(415) 670-1920 — Front desk busy",
      pill: "Patient replied",
      pillTone: "green",
      owner: "DC",
      ownerBg: "#299764",
    },
    {
      name: "(602) 441-9873 — After-hours inquiry",
      pill: "FAQ answered",
      pillTone: "purple",
      owner: "SR",
      ownerBg: "#6647f0",
    },
    {
      name: "(737) 219-8840 — Emergency drain",
      owner: "KT",
      ownerBg: "#0091ff",
    },
  ],
  pipelines: [
    {
      name: "Apex Commercial HVAC Tune-Up ($3,850)",
      pill: "Proposal opened",
      pillTone: "blue",
      owner: "MV",
      ownerBg: "#0091ff",
      done: true,
    },
    {
      name: "Oakridge Whole-Home Repipe ($8,400)",
      pill: "Estimate tomorrow",
      pillTone: "purple",
      owner: "AR",
      ownerBg: "#6647f0",
    },
    {
      name: "Downtown Dental Membership ($1,200)",
      pill: "Won · Review sent",
      pillTone: "green",
      owner: "DC",
      ownerBg: "#299764",
    },
    {
      name: "Summit Roof Inspection ($6,200)",
      owner: "SR",
      ownerBg: "#fc6d2d",
    },
  ],
  calendars: [
    {
      name: "Today 3:30 PM — Emergency Drain Clearing",
      pill: "Van 2 · Confirmed",
      pillTone: "green",
      owner: "AR",
      ownerBg: "#299764",
      done: true,
    },
    {
      name: "Tomorrow 9:00 AM — Kitchen Sink Inspection",
      pill: "Photos attached",
      pillTone: "blue",
      owner: "KT",
      ownerBg: "#0091ff",
    },
    {
      name: "Thu 2:00 PM — New Patient Consultation",
      pill: "Outlook synced",
      pillTone: "purple",
      owner: "DC",
      ownerBg: "#6647f0",
    },
    {
      name: "Fri 11:00 AM — AC Condenser Diagnostic",
      owner: "MV",
      ownerBg: "#fc6d2d",
    },
  ],
};

const PILL_STYLES = {
  purple: "bg-[#f3f0ff] text-[#6647f0]",
  orange: "bg-[#fff1eb] text-[#fc6d2d]",
  green: "bg-[#e7f8ef] text-[#078d3b]",
  blue: "bg-[#ebf6ff] text-[#0091ff]",
};

export function HeroWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("sms");
  const [angled, setAngled] = useState(true);
  const rows = ROWS_BY_TAB[activeTab];

  return (
    <div className="relative mt-10 sm:mt-14 overflow-hidden">
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 relative">
        {/* Soft white radial vignette around outer edges matching  */}
        <div
          className="relative py-6 sm:py-10"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 7%, black 82%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 7%, black 82%, transparent 100%)",
          }}
        >
          <div
            className={`relative rounded-[26px] bg-white border border-[#e8e8e8] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.16)] overflow-hidden transition-transform duration-500 origin-center ${
              angled
                ? "md:transform md:[transform:perspective(1500px)_rotateX(7deg)_rotateZ(-2.6deg)_scale(1.01)]"
                : "transform-none"
            }`}
          >
            {/* Top Workspace Strip */}
            <div className="h-11 bg-[#f8f9fa] border-b border-[#e8e8e8] px-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[13px] font-semibold text-[#202020]">
                <span className="w-5 h-5 rounded-[6px] bg-[#202020] text-white text-[10px] font-bold flex items-center justify-center">
                  AH
                </span>
                <span>Apex Home Services</span>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-[12px] text-[#646464]">
                <span className="w-2 h-2 rounded-full bg-[#299764]" />
                <span>Live line forwarding · 1.2s avg reply</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[430px]">
              {/* Dark Contrast Left Rail */}
              <div className="hidden md:flex md:col-span-2 bg-[#1e1f24] text-white/80 flex-col justify-between p-3.5">
                <div className="space-y-1.5">
                  {[
                    { icon: Tray, label: "Inbox", badge: "4", active: true },
                    { icon: PhoneDisconnect, label: "Calls", badge: "2", active: false },
                    { icon: UsersThree, label: "Contacts", active: false },
                    { icon: Kanban, label: "Pipelines", active: false },
                    { icon: CalendarBlank, label: "Planner", active: false },
                    { icon: BookOpenText, label: "Docs", active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center justify-between px-2.5 py-2.5 rounded-[10px] text-[13px] font-medium ${
                          item.active
                            ? "bg-white/14 text-white"
                            : "text-white/60"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon weight="duotone" className="w-4 h-4" />
                          <span>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="w-5 h-5 rounded-full bg-[#e93d82] text-white text-[10px] font-bold flex items-center justify-center">
                            {item.badge}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="px-2.5 py-2 rounded-[10px] bg-white/8 text-[11px] text-white/70">
                  98% replied &lt;2s
                </div>
              </div>

              {/* Right Workspace Canvas */}
              <div className="md:col-span-10 bg-white flex flex-col">
                {/* View Tabs */}
                <div className="px-6 pt-4 pb-3 border-b border-[#efefef] flex items-center gap-2 flex-wrap">
                  {TAB_ITEMS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-[8px] text-[13px] font-semibold transition-colors flex items-center gap-2 ${
                          isActive
                            ? "bg-[#f0f0f0] text-[#202020]"
                            : "text-[#646464] hover:bg-[#f8f9fa] hover:text-[#202020]"
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[3px]"
                          style={{ backgroundColor: tab.color }}
                        />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Column Header */}
                <div className="px-6 pt-5 pb-2 flex items-center justify-between text-[12px] text-[#838383]">
                  <span>Lead / Job</span>
                  <span className="hidden sm:inline pr-3">Assignee</span>
                </div>

                {/* TODAY Group Badge */}
                <div className="px-6 py-2 flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-[6px] bg-[#202020] text-white text-[11px] font-bold tracking-wide uppercase">
                    TODAY
                  </span>
                  <span className="text-[13px] font-medium text-[#838383]">
                    {rows.length}
                  </span>
                  <span className="text-[13px] font-medium text-[#646464]">
                    Prioritized by HighReach
                  </span>
                </div>

                {/* Spacious  Rows */}
                <div className="divide-y divide-[#f0f0f0] px-6 pb-8">
                  {rows.map((row) => (
                    <div
                      key={row.name}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-wrap sm:flex-nowrap">
                        {row.done ? (
                          <CheckCircle
                            weight="fill"
                            className="w-5 h-5 text-[#0091ff] shrink-0"
                          />
                        ) : (
                          <span className="w-5 h-5 rounded-full border-2 border-[#d4d4d4] shrink-0" />
                        )}

                        <span className="font-display text-[17px] sm:text-[19px] font-semibold tracking-[-0.02em] text-[#202020] truncate">
                          {row.name}
                        </span>

                        {row.pill && row.pillTone && (
                          <span
                            className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 ${PILL_STYLES[row.pillTone]}`}
                          >
                            {row.pill}
                          </span>
                        )}
                      </div>

                      <div
                        className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: row.ownerBg }}
                      >
                        {row.owner}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Left & Right Soft White Fade Overlays */}
        <div className="pointer-events-none hidden md:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white via-white/70 to-transparent z-10" />
        <div className="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-white via-white/70 to-transparent z-10" />

        {/*  Floating Circular Pause/Tilt Control at Bottom-Right */}
        <button
          type="button"
          onClick={() => setAngled((prev) => !prev)}
          aria-label={angled ? "Flatten workspace preview" : "Tilt workspace preview"}
          className="hidden md:flex absolute right-10 bottom-8 z-20 w-8 h-8 rounded-full bg-white/90 border border-[#d4d4d4] hover:border-[#202020] text-[#202020] items-center justify-center shadow-xs transition-colors"
        >
          {angled ? (
            <Pause weight="fill" className="w-3 h-3" />
          ) : (
            <Play weight="fill" className="w-3 h-3" />
          )}
        </button>
      </div>
    </div>
  );
}
