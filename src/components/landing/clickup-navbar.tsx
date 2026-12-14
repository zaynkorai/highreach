"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CaretDown,
  CaretRight,
  List,
  X,
  ChatCircleDots,
  PhoneDisconnect,
  Kanban,
  CalendarBlank,
  GitBranch,
  Star,
  CreditCard,
  BookOpenText,
  ClipboardText,
  UsersThree,
  ShieldCheck,
} from "@phosphor-icons/react";

const PRODUCT_COLUMNS = [
  {
    title: "CAPTURE",
    items: [
      {
        name: "Missed Call Text-Back",
        desc: "Instant 1.2s SMS reply via *71 forwarding",
        icon: PhoneDisconnect,
        color: "#fc6d2d",
        bg: "#fdede7",
        href: "#simulator",
      },
      {
        name: "Unified Inbox 2.0",
        desc: "3-pane SMS, Email, and internal team notes",
        icon: ChatCircleDots,
        color: "#299764",
        bg: "#e2f8ec",
        href: "#features",
      },
      {
        name: "Lead Forms",
        desc: "Embedded forms with instant thread handoff",
        icon: ClipboardText,
        color: "#5a3cd7",
        bg: "#efedfd",
        href: "#features",
      },
    ],
  },
  {
    title: "CONVERT",
    items: [
      {
        name: "Visual Pipelines",
        desc: "Drag-and-drop Kanban deal tracking",
        icon: Kanban,
        color: "#e93d82",
        bg: "#feecfc",
        href: "#features",
      },
      {
        name: "24/7 Calendar Sync",
        desc: "Two-way Google & Outlook booking links",
        icon: CalendarBlank,
        color: "#0091ff",
        bg: "#edf6fd",
        href: "#features",
      },
      {
        name: "Text-to-Pay",
        desc: "Apple Pay & card links inside SMS",
        icon: CreditCard,
        color: "#078d3b",
        bg: "#e2f8ec",
        href: "#features",
      },
    ],
  },
  {
    title: "KNOWLEDGE & FLOWS",
    items: [
      {
        name: "HighReach AI",
        desc: "Replies grounded in your pricing and schedule",
        icon: null,
        color: "#6647f0",
        bg: "#efedfd",
        href: "#ai-core",
        isNew: true,
      },
      {
        name: "Business Knowledge",
        desc: "Instant lookup over pricing sheets & FAQs",
        icon: BookOpenText,
        color: "#4a2fff",
        bg: "#e3e5fb",
        href: "#ai-core",
      },
      {
        name: "Workflow Automations",
        desc: "Multi-step follow-ups with wait & branch rules",
        icon: GitBranch,
        color: "#e59900",
        bg: "#fef5e0",
        href: "#features",
      },
    ],
  },
  {
    title: "GROW",
    items: [
      {
        name: "Reputation AI",
        desc: "1-tap Google review requests & reply drafts",
        icon: Star,
        color: "#f46396",
        bg: "#feecfc",
        href: "#features",
      },
      {
        name: "Contacts CRM",
        desc: "Smart lists, tags, and CSV batch import",
        icon: UsersThree,
        color: "#3e63dd",
        bg: "#e3e5fb",
        href: "#features",
      },
      {
        name: "Account Security",
        desc: "Isolated workspaces & 10DLC compliance",
        icon: ShieldCheck,
        color: "#202020",
        bg: "#f0f0f0",
        href: "#security",
      },
    ],
  },
];

export function ClickUpNavbar() {
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={navRef} className="font-ui">
      {/* Top Announcement Bar */}
      <div className="w-full h-10 bg-[#f7f7f7] border-b border-[#e8e8e8] flex items-center justify-center px-4">
        <Link
          href="#ai-core"
          className="inline-flex items-center gap-1.5 text-[13px] leading-5 tracking-[-0.15px] text-[#646464] hover:text-[#202020] transition-colors truncate"
        >
          <span className="truncate">
            Instant Speed-to-Lead, grounded in your business knowledge:{" "}
            <strong className="font-semibold text-[#202020]">
              Explore HighReach AI
            </strong>
          </span>
          <CaretRight weight="bold" className="w-3.5 h-3.5 text-[#202020] shrink-0" />
        </Link>
      </div>

      {/* Sticky Primary Navbar */}
      <header className="sticky top-0 z-50 w-full h-[60px] bg-white/95 backdrop-blur-md border-b border-[#e8e8e8]/80">
        <div className="max-w-[1120px] mx-auto h-full px-5 flex items-center justify-between">
          {/* Left: Brand + Nav Links */}
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <Image
                src="/icon.svg"
                alt="HighReach"
                width={26}
                height={26}
                className="object-contain"
              />
              <span className="font-display text-[19px] font-extrabold tracking-[-0.04em] text-[#202020]">
                HighReach
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setMegaOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] transition-colors ${
                  megaOpen
                    ? "bg-[#f0f0f0] text-[#202020]"
                    : "text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0]"
                }`}
              >
                <span>Product</span>
                <CaretDown
                  weight="bold"
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    megaOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <Link
                href="#ai-core"
                className="px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0] transition-colors"
              >
                Intelligence
              </Link>
              <Link
                href="#industries"
                className="px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0] transition-colors"
              >
                Solutions
              </Link>
              <Link
                href="#pricing"
                className="px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0] transition-colors"
              >
                Pricing
              </Link>
              <Link
                href="#security"
                className="px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0] transition-colors"
              >
                Enterprise
              </Link>
            </nav>
          </div>

          {/* Right: Actions */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-[8px] text-[14px] font-medium tracking-[-0.15px] text-[#646464] hover:text-[#202020] hover:bg-[#f0f0f0] transition-colors"
            >
              Live Demo
            </Link>
            <Link
              href="/login"
              className="h-8 px-3 rounded-[8px] bg-[#f0f0f0] hover:bg-[#dedede] text-[#202020] text-[14px] font-semibold tracking-[-0.15px] inline-flex items-center justify-center transition-colors"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="h-8 px-3.5 rounded-[8px] bg-[#202020] hover:bg-[#202020]/85 text-white text-[14px] font-semibold tracking-[-0.15px] inline-flex items-center justify-center transition-colors"
            >
              Sign Up
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="md:hidden w-9 h-9 rounded-[8px] hover:bg-[#f0f0f0] flex items-center justify-center text-[#202020]"
          >
            {mobileOpen ? <X weight="bold" className="w-5 h-5" /> : <List weight="bold" className="w-5 h-5" />}
          </button>
        </div>

        {/* Product Mega-Menu Dropdown */}
        {megaOpen && (
          <div className="hidden md:block absolute left-0 right-0 top-[60px] bg-white border-b border-[#e8e8e8] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)]">
            <div className="max-w-[1120px] mx-auto px-5 py-7 grid grid-cols-4 gap-6">
              {PRODUCT_COLUMNS.map((col) => (
                <div key={col.title} className="space-y-3">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#838383] px-2">
                    {col.title}
                  </div>
                  <div className="space-y-1">
                    {col.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setMegaOpen(false)}
                          className="flex items-start gap-3 p-2 rounded-[10px] hover:bg-[#f8f9fa] transition-colors group"
                        >
                          {Icon && (
                            <div
                              className="w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 mt-0.5"
                              style={{ backgroundColor: item.bg, color: item.color }}
                            >
                              <Icon weight="duotone" className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[13px] font-semibold text-[#202020] group-hover:text-black">
                                {item.name}
                              </span>
                              {item.isNew && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#efedfd] text-[#6647f0] text-[10px] font-bold uppercase tracking-wider leading-none">
                                  NEW
                                </span>
                              )}
                            </div>
                            <p className="text-[12px] text-[#646464] leading-snug mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-[#e8e8e8] px-5 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1">
              {[
                { label: "Features", href: "#features" },
                { label: "HighReach AI", href: "#ai-core" },
                { label: "Solutions", href: "#industries" },
                { label: "Pricing", href: "#pricing" },
                { label: "Enterprise", href: "#security" },
              ].map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-[8px] text-[15px] font-medium text-[#202020] hover:bg-[#f8f9fa]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-[#e8e8e8] grid grid-cols-2 gap-2">
              <Link
                href="/login"
                className="h-10 rounded-[8px] bg-[#f0f0f0] text-[#202020] text-[14px] font-semibold flex items-center justify-center"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="h-10 rounded-[8px] bg-[#202020] text-white text-[14px] font-semibold flex items-center justify-center"
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
