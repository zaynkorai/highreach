import Link from "next/link";
import Image from "next/image";
import {
  Check,
  ArrowRight,
  ShieldCheck,
  LockKey,
  CloudCheck,
  CreditCard,
  ChatCircleDots,
  CalendarBlank,
  PhoneDisconnect,
  CheckCircle,
} from "@phosphor-icons/react/dist/ssr";

const ROI_METRICS = [
  {
    eyebrow: "RESPONSE TIME",
    value: "1.2s",
    desc: "Average time from unanswered call to personalized two-way SMS delivery via carrier webhook.",
  },
  {
    eyebrow: "LEAD CONVERSION",
    value: "3.4×",
    desc: "Higher booked-appointment rate compared to leaving inbound callers on standard voicemail.",
  },
  {
    eyebrow: "PAID IN <1 HR",
    value: "83%",
    desc: "Of Text-to-Pay mobile invoices settled via Apple Pay and Google Pay within 60 minutes.",
  },
  {
    eyebrow: "GOOGLE REVIEWS",
    value: "+14/mo",
    desc: "Average new 5-star reviews generated per location via automated post-job review links.",
  },
];

const PROOF_SHIELDS = [
  { top: "BEST ROI", title: "Local Services", sub: "2026", accent: "#6647f0" },
  { top: "FASTEST", title: "5-Min Setup", sub: "2026", accent: "#0091ff" },
  { top: "LEADER", title: "Speed to Lead", sub: "2026", accent: "#fc6d2d" },
  { top: "4.9 / 5", title: "User Adoption", sub: "2026", accent: "#299764" },
  { top: "TOP RATED", title: "SMS Inbox", sub: "2026", accent: "#e93d82" },
  { top: "VERIFIED", title: "10DLC Ready", sub: "2026", accent: "#3e63dd" },
];

const DOT_MATRIX = Array.from({ length: 120 }, (_, i) => i < 102);

const SECURITY_BADGES = [
  {
    icon: ShieldCheck,
    code: "10DLC A2P",
    label: "CARRIER VERIFIED",
  },
  {
    icon: LockKey,
    code: "ENCRYPTED",
    label: "ISOLATED DATA",
  },
  {
    icon: CreditCard,
    code: "PCI LEVEL 1",
    label: "SECURE PAYMENTS",
  },
  {
    icon: CloudCheck,
    code: "99.9% SLA",
    label: "ALWAYS-ON UPTIME",
  },
];

const FOOTER_COLUMNS = [
  {
    heading: "HighReach AI",
    links: [
      { label: "3-Pillar Context", href: "#ai-core" },
      { label: "Semantic Knowledge", href: "#ai-core" },
      { label: "Missed Call Text-Back", href: "#simulator" },
      { label: "Inbox Drafts", href: "#ai-core", badge: "NEW" },
      { label: "Direct Booking", href: "#ai-core" },
    ],
  },
  {
    heading: "Platform",
    links: [
      { label: "Unified Inbox 2.0", href: "#features" },
      { label: "Visual Pipelines", href: "#features" },
      { label: "24/7 Calendar Sync", href: "#features" },
      { label: "Text-to-Pay Invoicing", href: "#features" },
      { label: "Workflow Automations", href: "#features" },
    ],
  },
  {
    heading: "Industries",
    links: [
      { label: "Plumbing & HVAC", href: "#industries" },
      { label: "Dental & Clinics", href: "#industries" },
      { label: "Real Estate", href: "#industries" },
      { label: "Roofing & Solar", href: "#industries" },
      { label: "Law & Consulting", href: "#industries" },
    ],
  },
  {
    heading: "Workspace",
    links: [
      { label: "Explore Dashboard", href: "/dashboard" },
      { label: "Pricing Plans", href: "#pricing" },
      { label: "Enterprise Security", href: "#security" },
      { label: "Start 14-Day Trial", href: "/signup" },
      { label: "Account Login", href: "/login" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "10DLC Compliance", href: "#security" },
      { label: "Zero Data Training", href: "#security" },
    ],
  },
];

export function BottomCtaAndFooter() {
  return (
    <div className="bg-white font-ui">
      {/* ROI / Impact Metrics Strip */}
      <section className="py-20 sm:py-24 px-5 border-t border-[#e8e8e8]">
        <div className="max-w-[1120px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-[660px]">
              <h2 className="font-display text-[34px] sm:text-[48px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
                It&apos;s like adding a{" "}
                <span className="text-[#646464]">24/7 front desk team</span>
              </h2>
              <p className="text-[16px] text-[#646464] mt-3 leading-[1.5]">
                Stop losing high-intent jobs while your crew is in the field. Every call, text, and booking handled automatically.
              </p>
            </div>

            <Link
              href="/signup"
              className="h-[48px] px-6 rounded-[12px] bg-[#202020] hover:bg-[#202020]/85 text-white text-[15px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
            >
              Get started
            </Link>
          </div>

          <div className="mt-12 border-t border-[#e8e8e8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x divide-[#e8e8e8]">
            {ROI_METRICS.map((metric) => (
              <div
                key={metric.eyebrow}
                className="pt-7 pb-8 lg:px-7 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 border-[#e8e8e8] min-h-[230px] flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6647f0]">
                    {metric.eyebrow}
                  </div>
                  <div className="font-display text-[44px] sm:text-[50px] font-bold tracking-[-0.04em] text-[#202020] tabular-nums leading-none mt-3">
                    {metric.value}
                  </div>
                </div>
                <p className="text-[13px] leading-[1.55] text-[#646464] mt-10">
                  {metric.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2x2 Cross-Hairline Proof & Scale Bento ( signature grid) */}
      <section className="py-16 sm:py-20 px-5 bg-white">
        <div className="max-w-[1160px] mx-auto border-t border-[#e8e8e8] grid grid-cols-1 md:grid-cols-2">
          {/* Top-Left */}
          <div className="py-12 md:pr-12 border-b md:border-r border-[#e8e8e8] flex flex-col justify-between min-h-[340px]">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6647f0]">
                RATED 4.9/5 BY 1,200+ SERVICE TEAMS
              </div>
              <h2 className="font-display text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020] mt-3 max-w-[420px]">
                #1 speed-to-lead workspace for local teams
              </h2>
            </div>

            <div className="pt-8">
              <Link
                href="/signup"
                className="h-[44px] px-5 rounded-[10px] bg-[#202020] hover:bg-[#202020]/85 text-white text-[14px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                Start free trial
              </Link>
            </div>
          </div>

          {/* Top-Right: Faded Radial Cluster of Award Shields */}
          <div className="py-12 md:pl-12 border-b border-[#e8e8e8] flex items-center justify-center overflow-hidden">
            <div
              className="grid grid-cols-3 gap-4 max-w-[420px] w-full"
              style={{
                maskImage:
                  "radial-gradient(ellipse 75% 75% at 50% 50%, black 55%, transparent 100%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 75% 75% at 50% 50%, black 55%, transparent 100%)",
              }}
            >
              {PROOF_SHIELDS.map((shield) => (
                <div
                  key={shield.title}
                  className="rounded-[14px] border border-[#e8e8e8] bg-white p-3.5 text-center shadow-[0_6px_18px_-10px_rgba(0,0,0,0.12)]"
                >
                  <div
                    className="font-mono text-[9px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: shield.accent }}
                  >
                    {shield.top}
                  </div>
                  <div className="font-display text-[12px] font-bold text-[#202020] mt-1.5 leading-tight">
                    {shield.title}
                  </div>
                  <div className="font-mono text-[10px] text-[#838383] mt-1">
                    {shield.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom-Left: Minimalist Dot-Matrix Visualization */}
          <div className="py-12 md:pr-12 border-b md:border-b-0 md:border-r border-[#e8e8e8] flex flex-col items-center justify-center">
            <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-2 max-w-[360px]">
              {DOT_MATRIX.map((active, idx) => (
                <span
                  key={idx}
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: active ? "#6647f0" : "#e8e8e8",
                    opacity: active ? 0.85 : 0.7,
                  }}
                />
              ))}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#838383] mt-6 text-center">
              85% OF UNANSWERED CALLS RECOVERED BEFORE VOICEMAIL
            </div>
          </div>

          {/* Bottom-Right: Scale Stats */}
          <div className="py-12 md:pl-12 flex flex-col justify-between min-h-[320px]">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6647f0]">
                BUILT FOR EVERY STAGE
              </div>
              <h2 className="font-display text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020] mt-3 max-w-[400px]">
                Powering service teams of all sizes
              </h2>
            </div>

            <div className="pt-10 grid grid-cols-2 gap-6">
              <div>
                <div className="font-display text-[38px] font-bold tracking-[-0.035em] text-[#202020] leading-none">
                  1.2s
                </div>
                <div className="text-[13px] text-[#646464] mt-2">
                  avg missed-call SMS reply
                </div>
              </div>
              <div>
                <div className="font-display text-[38px] font-bold tracking-[-0.035em] text-[#202020] leading-none">
                  98%
                </div>
                <div className="text-[13px] text-[#646464] mt-2">
                  open rate within 3 minutes
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section ( crisp light cards) */}
      <section id="pricing" className="py-20 sm:py-24 px-5 border-t border-[#e8e8e8] bg-[#f8f9fa]/60">
        <div className="max-w-[1120px] mx-auto">
          <div className="text-center max-w-[640px] mx-auto">
            <h2 className="font-display text-[34px] sm:text-[48px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
              Simple, transparent{" "}
              <span className="text-[#646464]">pricing</span>
            </h2>
            <p className="text-[16px] text-[#646464] mt-3">
              Start with a 14-day free trial. No credit card required, cancel anytime.
            </p>
          </div>

          <div className="mt-12 max-w-[920px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Professional Plan */}
            <div className="rounded-[24px] border border-[#e8e8e8] bg-white p-8 flex flex-col justify-between shadow-[0_8px_24px_-12px_rgba(0,0,0,0.06)]">
              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#646464]">
                  Professional
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-[44px] font-bold tracking-[-0.04em] text-[#202020]">
                    $400
                  </span>
                  <span className="text-[14px] text-[#646464]">/month</span>
                </div>
                <p className="text-[14px] text-[#646464] mt-2 mb-7 leading-relaxed">
                  For active service businesses and growing teams that need complete missed-call follow-up.
                </p>

                <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#838383] mb-4">
                  WHAT&apos;S INCLUDED
                </div>
                <ul className="space-y-3 text-[14px] text-[#202020]">
                  {[
                    "Missed Call Text-Back automation",
                    "2-Way Unified Team Inbox (SMS & Email)",
                    "3,000 SMS segments included per month",
                    "Visual Deal Pipeline (Kanban)",
                    "Google & Outlook 24/7 Booking Sync",
                    "Text-to-Pay Mobile Invoicing",
                    "Automated Google Review Requests",
                    "Up to 5 team member seats",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check weight="bold" className="w-4 h-4 text-[#0091ff] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-8">
                <Link
                  href="/signup"
                  className="w-full h-[48px] rounded-[12px] bg-[#f0f0f0] hover:bg-[#dedede] text-[#202020] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
                <div className="text-[12px] text-[#838383] text-center mt-2.5">
                  No credit card required · 5-minute setup
                </div>
              </div>
            </div>

            {/* Scale & Enterprise Plan */}
            <div className="rounded-[24px] border-2 border-[#202020] bg-white p-8 flex flex-col justify-between relative shadow-[0_20px_50px_-20px_rgba(0,0,0,0.14)]">
              <div className="absolute -top-3.5 right-7 px-3 py-1 rounded-full bg-[#202020] text-white font-mono text-[10px] font-bold uppercase tracking-[0.08em]">
                FULL OPERATIONS
              </div>

              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6647f0]">
                  Scale &amp; Enterprise
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-[44px] font-bold tracking-[-0.04em] text-[#202020]">
                    $600
                  </span>
                  <span className="text-[14px] text-[#646464]">/month</span>
                </div>
                <p className="text-[14px] text-[#646464] mt-2 mb-7 leading-relaxed">
                  For multi-truck operations, high-volume clinics, and multi-location businesses.
                </p>

                <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[#838383] mb-4">
                  EVERYTHING IN PROFESSIONAL, PLUS
                </div>
                <ul className="space-y-3 text-[14px] text-[#202020]">
                  {[
                    "8,000 SMS segments included per month",
                    "Unlimited team member seats",
                    "Multi-location & territory call routing",
                    "Custom Workflow Automations & Webhooks",
                    "Priority carrier throughput (10DLC A2P)",
                    "Dedicated onboarding engineer & live setup",
                    "Priority phone & chat support",
                    "Quarterly workflow & conversion reviews",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check weight="bold" className="w-4 h-4 text-[#6647f0] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-8">
                <Link
                  href="/signup"
                  className="w-full h-[48px] rounded-[12px] bg-[#202020] hover:bg-[#202020]/85 text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
                <div className="text-[12px] text-[#838383] text-center mt-2.5">
                  No credit card required · Priority onboarding
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Security & Compliance Strip */}
      <section id="security" className="py-16 sm:py-20 px-5 border-t border-[#e8e8e8]">
        <div className="max-w-[1120px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div className="max-w-[460px]">
            <h2 className="font-display text-[30px] sm:text-[38px] font-bold leading-[1.15] tracking-[-0.03em] text-[#202020]">
              Built for{" "}
              <span className="text-[#646464]">multi-tenant reliability</span>
            </h2>
            <p className="text-[14px] text-[#646464] mt-2.5 leading-relaxed">
              Isolated workspace data, zero third-party AI training on your customer messages¹, and carrier-verified SMS delivery.
            </p>
            <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#838383] mt-4">
              24/7 MONITORING · ZERO DATA RETENTION
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {SECURITY_BADGES.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.code}
                  className="px-5 py-4 rounded-[16px] border border-[#e8e8e8] bg-[#f8f9fa] flex flex-col items-center text-center"
                >
                  <Icon weight="duotone" className="w-6 h-6 text-[#202020]" />
                  <div className="font-display text-[13px] font-bold text-[#202020] mt-2">
                    {badge.code}
                  </div>
                  <div className="font-mono text-[10px] text-[#838383] mt-0.5">
                    {badge.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Full-Bleed Mesh-Gradient CTA Banner */}
      <section className="px-3 sm:px-5 pt-10 pb-8">
        <div className="max-w-[1380px] mx-auto relative">
          {/* Overlapping top-center app icon badge */}
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 w-14 h-14 rounded-[16px] bg-white shadow-[0_12px_30px_-8px_rgba(0,0,0,0.22)] border border-white/80 flex items-center justify-center">
            <Image src="/icon.svg" alt="HighReach" width={34} height={34} />
          </div>

          <div className="rounded-[32px] cu-bottom-cta-gradient pt-16 sm:pt-20 px-5 sm:px-10 overflow-hidden text-center text-white relative">
            <div className="max-w-[780px] mx-auto relative z-10">
              <h2 className="font-display text-[36px] sm:text-[54px] lg:text-[62px] font-bold leading-[1.08] tracking-[-0.035em] text-white">
                All your leads, calls, and bookings in one place
              </h2>

              <div className="mt-7">
                <Link
                  href="/signup"
                  className="h-[52px] px-7 rounded-[12px] bg-white hover:bg-white/90 text-[#202020] text-[16px] font-semibold tracking-[-0.3px] inline-flex items-center justify-center gap-2 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.25)] transition-colors"
                >
                  <span>Start Free 14-Day Trial</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Embedded Desktop + Overlapping Dark Mobile Mockup */}
            <div className="relative max-w-[1040px] mx-auto mt-12 text-left">
              {/* Desktop Mockup Card */}
              <div className="rounded-t-[20px] bg-white text-[#202020] border border-white/40 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.35)] overflow-hidden [mask-image:linear-gradient(180deg,#000_78%,transparent)]">
                <div className="h-10 bg-[#f8f9fa] border-b border-[#e8e8e8] px-4 flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2 font-semibold text-[#202020]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#299764]" />
                    <span>Apex Home Services · Unified Inbox</span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#646464]">
                    <span>HighReach AI Active</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 min-h-[250px]">
                  <div className="hidden md:block md:col-span-3 bg-[#16171a] text-white/80 p-4 space-y-2 text-[12px]">
                    <div className="px-2.5 py-1.5 rounded bg-white/12 text-white font-semibold flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <ChatCircleDots weight="duotone" className="w-3.5 h-3.5" /> Inbox
                      </span>
                      <span className="px-1.5 rounded-full bg-[#fc6d2d] text-[10px]">
                        3
                      </span>
                    </div>
                    <div className="px-2.5 py-1.5 text-white/60 flex items-center gap-2">
                      <PhoneDisconnect weight="duotone" className="w-3.5 h-3.5" /> Missed Calls
                    </div>
                    <div className="px-2.5 py-1.5 text-white/60 flex items-center gap-2">
                      <CalendarBlank weight="duotone" className="w-3.5 h-3.5" /> Calendars
                    </div>
                  </div>

                  <div className="md:col-span-9 p-5 space-y-3">
                    {[
                      {
                        name: "Marcus Vance",
                        msg: "Pipe leaking under kitchen sink — booked tomorrow 9 AM",
                        tag: "Booked",
                        tagColor: "#299764",
                      },
                      {
                        name: "Elena Rostova",
                        msg: "New patient cleaning confirmed with Dr. Chen",
                        tag: "Synced",
                        tagColor: "#0091ff",
                      },
                      {
                        name: "Sarah Thompson",
                        msg: "Invoice #1094 paid ($285.00 via Apple Pay)",
                        tag: "Paid",
                        tagColor: "#6647f0",
                      },
                    ].map((row) => (
                      <div
                        key={row.name}
                        className="p-3 rounded-[12px] border border-[#e8e8e8] bg-[#f8f9fa] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckCircle
                            weight="fill"
                            className="w-4 h-4 shrink-0"
                            style={{ color: row.tagColor }}
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#202020]">
                              {row.name}
                            </div>
                            <div className="text-[11px] text-[#646464] truncate">
                              {row.msg}
                            </div>
                          </div>
                        </div>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0"
                          style={{
                            backgroundColor: `${row.tagColor}18`,
                            color: row.tagColor,
                          }}
                        >
                          {row.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Overlapping Dark-Mode Mobile Card (Bottom-Right) */}
              <div className="hidden lg:block absolute right-6 bottom-0 w-[250px] rounded-t-[26px] bg-[#141519] text-white border-t border-x border-white/20 p-4 shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
                <div className="flex items-center justify-between text-[11px] text-white/60 pb-2.5 border-b border-white/10">
                  <span className="font-semibold text-white">HighReach Mobile</span>
                  <span className="font-mono text-[#4ade80]">LIVE</span>
                </div>
                <div className="mt-3 space-y-2.5 text-[11px]">
                  <div className="p-2.5 rounded-[12px] bg-white/8 border border-white/10">
                    <div className="text-white/60 text-[10px]">Missed Call · 1.2s ago</div>
                    <div className="font-semibold text-white mt-0.5">
                      Auto-SMS delivered to (512) 839-4412
                    </div>
                  </div>
                  <div className="p-2.5 rounded-[12px] bg-[#6647f0]/25 border border-[#6647f0]/40">
                    <div className="text-[#c7bcff] text-[10px]">Booking Confirmed</div>
                    <div className="font-semibold text-white mt-0.5">
                      Tomorrow 9:00 AM · Van 2
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footnote Disclaimer Row */}
          <div className="max-w-[1160px] mx-auto px-2 pt-5 pb-4 text-[12px] text-[#838383] border-b border-[#e8e8e8]">
            1. Our architecture guarantees tenant row-level isolation and zero third-party model training on your customer conversations or knowledge documents.
          </div>
        </div>
      </section>

      {/* 5-Column  Footer */}
      <footer className="px-5 pt-12 pb-14 bg-white">
        <div className="max-w-[1160px] mx-auto">
          <div className="flex items-center gap-2.5 pb-10 border-b border-[#e8e8e8]">
            <Image src="/icon.svg" alt="HighReach" width={26} height={26} />
            <span className="font-display text-[20px] font-extrabold tracking-[-0.04em] text-[#202020]">
              HighReach
            </span>
          </div>

          <div className="py-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading} className="space-y-3">
                <div className="font-display text-[13px] font-bold text-[#202020]">
                  {col.heading}
                </div>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex items-center gap-1.5 text-[13px] text-[#646464] hover:text-[#202020] transition-colors"
                      >
                        <span>{link.label}</span>
                        {"badge" in link && link.badge && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#efedfd] text-[#6647f0] text-[9px] font-bold uppercase tracking-wider leading-none">
                            {link.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Utility Row */}
          <div className="pt-8 border-t border-[#e8e8e8] flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#838383]">
            <div className="text-[12px] text-[#646464]">
              TCPA &amp; 10DLC Compliant · Encrypted Data · 99.9% Uptime
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <span>&copy; {new Date().getFullYear()} HighReach</span>
              <Link href="/privacy" className="hover:text-[#202020] transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-[#202020] transition-colors">
                Terms
              </Link>
              <Link href="/login" className="hover:text-[#202020] transition-colors">
                Login
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
