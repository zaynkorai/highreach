import Link from "next/link";
import {
  Database,
  MagnifyingGlass,
  ChatCircleDots,
  Lightning,
  GlobeHemisphereWest,
  CheckCircle,
  ArrowRight,
} from "@phosphor-icons/react/dist/ssr";
import { SpeedToLeadSimulator } from "./speed-to-lead-simulator";

const BENTO_CELLS = [
  {
    eyebrow: "3-PILLAR CONTEXT",
    title: "Grounded in your business",
    desc: "Combines Tenant Knowledge, CRM History, and Live Omnichannel Thread before every single reply.",
    visual: (
      <div className="mt-6 p-3.5 rounded-[14px] bg-white/[0.04] border border-white/10 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white font-semibold flex items-center gap-1.5">
            <Database weight="duotone" className="w-3.5 h-3.5 text-[#6647f0]" />
            Context Assembled
          </span>
          <span className="font-mono text-[10px] text-[#299764]">42ms</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
          <div className="px-2 py-1.5 rounded bg-white/[0.06] text-white/80 text-center">
            Knowledge
          </div>
          <div className="px-2 py-1.5 rounded bg-white/[0.06] text-white/80 text-center">
            CRM Notes
          </div>
          <div className="px-2 py-1.5 rounded bg-[#6647f0]/25 text-[#c7bcff] text-center border border-[#6647f0]/40">
            SMS Thread
          </div>
        </div>
      </div>
    ),
  },
  {
    eyebrow: "INSTANT RECALL",
    title: "Exact pricing & policy lookup",
    desc: "Searches your uploaded pricing sheets, service areas, and FAQs so every quote stays accurate.",
    visual: (
      <div className="mt-6 p-3.5 rounded-[14px] bg-white/[0.04] border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/80 font-mono">Source Match</span>
          <span className="text-[#0091ff] font-mono font-bold">96% match</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-[#6647f0] via-[#ff02f0] to-[#0091ff]" />
        </div>
        <div className="text-[11px] text-white/60 truncate">
          “Emergency drain clearing — \$285 flat dispatch fee”
        </div>
      </div>
    ),
  },
  {
    eyebrow: "BRAND VOICE",
    title: "Sounds like your best front desk",
    desc: "Configure tone, hours, dispatch rules, and pricing policies so every reply matches how your team actually talks.",
    visual: (
      <div className="mt-6 rounded-[14px] border border-white/10 bg-gradient-to-b from-[#6647f0]/15 via-white/[0.03] to-transparent p-3.5 font-mono text-[11px] space-y-2 overflow-hidden">
        {[
          { key: "tone", val: '"direct, warm, zero fluff"' },
          { key: "hours", val: '"Mon–Sat 7:00 AM–7:00 PM"' },
          { key: "dispatch", val: '"30m drive buffer"' },
          { key: "diagnostic", val: '"$89 flat fee, waived on repair"' },
        ].map((row) => (
          <div
            key={row.key}
            className="flex items-center gap-3 pb-1.5 border-b border-white/[0.06] last:border-b-0 last:pb-0"
          >
            <span className="text-white/50 w-20 shrink-0">{row.key}</span>
            <span className="text-[#a5f3fc] truncate">{row.val}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    eyebrow: "CONNECTED CHANNELS",
    title: "SMS, Email, Payments & Calendars",
    desc: "Real-time sync keeps your business line, email, scheduling, and mobile payments connected.",
    visual: (
      <div className="mt-6 p-3.5 rounded-[14px] bg-white/[0.04] border border-white/10 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#299764]/20 border border-[#299764]/40 text-[#4ade80] font-mono text-[10px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80]" />
            SYNC ACTIVE
          </span>
          <GlobeHemisphereWest weight="duotone" className="w-4 h-4 text-white/40" />
        </div>
        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-white/75">
          {["Business SMS", "Team Email", "Google Cal", "Outlook", "Apple Pay"].map((c) => (
            <span
              key={c}
              className="px-2 py-1 rounded bg-white/[0.06] border border-white/10"
            >
              {c}
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    eyebrow: "MISSED CALL CAPTURE",
    title: "Zero missed leads, day or night",
    desc: "Detects unanswered calls via *71 forwarding and launches personalized SMS intake within 1.2 seconds.",
    visual: (
      <div className="mt-6 p-3.5 rounded-[14px] bg-white/[0.04] border border-white/10 space-y-2.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-white">
          <Lightning weight="fill" className="w-3.5 h-3.5 text-[#fc6d2d]" />
          <span>Missed Call Detected</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-[#fc6d2d] via-[#ff02f0] to-[#6647f0]" />
        <div className="flex items-center justify-between text-[10px] text-white/60 font-mono">
          <span>SMS Delivered</span>
          <span className="text-white">1.2s</span>
        </div>
      </div>
    ),
  },
  {
    eyebrow: "INBOX DRAFTS",
    title: "1-click drafts & direct booking",
    desc: "Approve drafted replies in one tap or let HighReach book open dispatch windows directly on your calendar.",
    visual: (
      <div className="mt-6 p-3.5 rounded-[14px] bg-white/[0.04] border border-white/10 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] text-[#c7bcff] font-medium">
          <MagnifyingGlass weight="bold" className="w-3.5 h-3.5" />
          <span>Draft ready for Marcus Vance</span>
        </div>
        <div className="p-2 rounded bg-white/[0.06] text-[11px] text-white/80 leading-snug">
          “We have an opening tomorrow 9–11 AM with Van 2. Want me to lock that in?”
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          <span className="px-2.5 py-1 rounded bg-white text-[#202020] text-[10px] font-bold">
            Approve &amp; Send
          </span>
          <span className="text-[10px] text-white/50">Edit</span>
        </div>
      </div>
    ),
  },
];

const VALUE_PILLARS = [
  {
    eyebrow: "GROUNDED MEMORY",
    title: "Remembers every customer & quote",
    desc: "Every past SMS, call, job photo, and invoice stays attached to the contact timeline so nobody repeats themselves.",
  },
  {
    eyebrow: "FOLLOW-UP FLOWS",
    title: "Reliable multi-step sequences",
    desc: "Wait timers, conditional branching, and automatic reminders run reliably in the background.",
  },
  {
    eyebrow: "SHARED TEAM INBOX",
    title: "Your team + automated replies in one thread",
    desc: "Jump into any active AI conversation instantly, leave private team notes, or hand off to field technicians.",
  },
];

export function AiCoreSection() {
  return (
    <section id="ai-core" className="py-12 sm:py-16 bg-white">
      {/* 7a. Super Agents Hero + Warm Peach/Coral Stage hosting the Live Simulator */}
      <div className="max-w-[1120px] mx-auto px-5 text-center">
        <h2 className="font-display text-[40px] sm:text-[62px] lg:text-[74px] font-bold leading-[1.05] tracking-[-0.04em] cu-display-gradient max-w-[920px] mx-auto">
          Built for service teams that answer every lead
        </h2>
        <p className="font-ui text-[16px] sm:text-[19px] text-[#646464] mt-4 max-w-[600px] mx-auto">
          Test how HighReach turns an unanswered phone call into a qualified, scheduled job in seconds.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="h-[52px] px-6 rounded-[12px] bg-[#202020] hover:bg-[#202020]/85 text-white font-ui text-[16px] font-semibold tracking-[-0.3px] inline-flex items-center justify-center transition-colors"
          >
            Start Free 14-Day Trial
          </Link>
          <Link
            href="/dashboard"
            className="h-[52px] px-6 rounded-[12px] bg-[#f0f0f0] hover:bg-[#dedede] text-[#202020] font-ui text-[16px] font-semibold tracking-[-0.3px] inline-flex items-center justify-center transition-colors"
          >
            Explore Live Dashboard
          </Link>
        </div>
      </div>

      {/* Warm Peach-to-Coral Stage */}
      <div id="simulator" className="max-w-[1380px] mx-auto px-3 sm:px-5 mt-10">
        <div className="rounded-[32px] cu-agents-stage border border-[#fc6d2d]/15 p-5 sm:p-10 lg:p-12">
          <SpeedToLeadSimulator />
        </div>
      </div>

      {/* 7b. Full-Bleed #000000 HighReach AI Core Dark Mode Bento */}
      <div className="max-w-[1380px] mx-auto px-3 sm:px-5 mt-6">
        <div className="rounded-[32px] bg-black text-white overflow-hidden relative">
          {/* Top Header with Radial Rainbow Glow */}
          <div className="relative pt-20 sm:pt-24 pb-16 px-5 text-center overflow-hidden">
            <div className="pointer-events-none absolute inset-0 cu-brain-glow" />

            <div className="relative z-10 max-w-[820px] mx-auto">
              <div className="inline-flex items-center gap-2.5 mb-5">
                <span className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-white">
                  HighReach<sup className="text-[16px] text-[#c7bcff] ml-0.5">AI</sup>
                </span>
              </div>

              <h3 className="font-display text-[38px] sm:text-[56px] lg:text-[64px] font-bold leading-[1.06] tracking-[-0.035em] text-white">
                Replies grounded in <em className="italic font-semibold">your</em> business
              </h3>

              <p className="font-ui text-[16px] sm:text-[18px] text-[#b4b4b4] mt-4 max-w-[560px] mx-auto">
                Already plugged into your phone number, your calendar, your pricing sheets, and your team inbox.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.1em] text-white/50">
                <span>AVAILABLE EVERYWHERE</span>
                <span className="text-white/80">SMS</span>
                <span className="text-white/80">EMAIL</span>
                <span className="text-white/80">VOICE FORWARDING</span>
                <span className="text-white/80">WEB FORMS</span>
              </div>
            </div>
          </div>

          {/* 2x3 Dark Hairline Bento Grid */}
          <div className="max-w-[1160px] mx-auto px-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-white/10 rounded-[20px] overflow-hidden">
              {BENTO_CELLS.map((cell) => (
                <div
                  key={cell.eyebrow}
                  className="p-7 border-r border-b border-white/10 bg-white/[0.015] hover:bg-white/[0.03] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/50">
                      {cell.eyebrow}
                    </div>
                    <h4 className="font-display text-[20px] font-bold tracking-[-0.025em] text-white mt-2">
                      {cell.title}
                    </h4>
                    <p className="font-ui text-[14px] leading-[1.5] text-[#b4b4b4] mt-2">
                      {cell.desc}
                    </p>
                  </div>
                  {cell.visual}
                </div>
              ))}
            </div>
          </div>

          {/* Mid-section Statement + 3-Col Divided Hairline Grid */}
          <div className="max-w-[1160px] mx-auto px-5 py-20 sm:py-24">
            <div className="max-w-[680px] mx-auto text-center">
              <h3 className="font-display text-[34px] sm:text-[50px] font-bold leading-[1.08] tracking-[-0.035em] text-white">
                Built for real-time speed-to-lead
              </h3>
              <p className="font-ui text-[16px] sm:text-[18px] text-[#b4b4b4] mt-3">
                Engineered from the ground up for service teams, not generic chatbots.
              </p>
            </div>

            <div className="mt-14 border-t border-white/15 grid grid-cols-1 md:grid-cols-3 md:divide-x divide-white/15">
              {VALUE_PILLARS.map((pillar) => (
                <div
                  key={pillar.eyebrow}
                  className="pt-7 pb-8 md:px-7 first:md:pl-0 last:md:pr-0 space-y-2.5"
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/80">
                    {pillar.eyebrow}
                  </div>
                  <h4 className="font-display text-[19px] font-bold tracking-[-0.02em] text-white">
                    {pillar.title}
                  </h4>
                  <p className="font-ui text-[14px] leading-[1.55] text-[#b4b4b4]">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Closing Dark-to-Indigo-Blue Gradient Banner */}
          <div className="cu-brain-closing-gradient px-5 py-20 sm:py-28 text-center border-t border-white/10">
            <div className="max-w-[820px] mx-auto">
              <h3 className="font-display text-[40px] sm:text-[62px] lg:text-[74px] font-bold leading-[1.08] tracking-[-0.04em] cu-dark-display-gradient">
                Answers that match your pricing and schedule
              </h3>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/signup"
                  className="h-[52px] px-7 rounded-[12px] bg-white hover:bg-white/90 text-[#202020] font-ui text-[16px] font-semibold tracking-[-0.3px] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Get Started with HighReach AI</span>
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="text-[15px] font-medium text-white/85 hover:text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <ChatCircleDots weight="duotone" className="w-4 h-4" />
                  <span>Explore live inbox</span>
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[12px] text-white/70">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5 text-[#4ade80]" />
                  No number porting
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5 text-[#4ade80]" />
                  5-minute setup
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle weight="fill" className="w-3.5 h-3.5 text-[#4ade80]" />
                  14-day free trial
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
