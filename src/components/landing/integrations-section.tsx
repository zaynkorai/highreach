import Link from "next/link";
import {
  CalendarBlank,
  ArrowsClockwise,
  PlugsConnected,
  ShieldCheck,
  ArrowRight,
} from "@phosphor-icons/react/dist/ssr";

const INTEGRATIONS = [
  {
    id: "calendars",
    title: "Google Calendar and Outlook",
    description:
      "Every appointment the AI books is sent to your calendar. The built-in calendar works without connecting anything.",
    status: "Live",
    available: true,
    icon: CalendarBlank,
    accent: "#0091ff",
    accentBg: "bg-[#0091ff]/10",
  },
  {
    id: "gohighlevel",
    title: "GoHighLevel",
    description:
      "Call summaries, contacts and outcomes pushed to your CRM after every call.",
    status: "Live",
    available: true,
    icon: ArrowsClockwise,
    accent: "#299764",
    accentBg: "bg-[#299764]/10",
  },
  {
    id: "crm-next",
    title: "Salesforce and HubSpot",
    description: "The same CRM sync, coming soon.",
    status: "Coming soon",
    available: false,
    icon: PlugsConnected,
    accent: "#6647f0",
    accentBg: "bg-[#6647f0]/10",
  },
];

export function IntegrationsSection() {
  return (
    <section
      id="integrations"
      className="py-20 sm:py-24 px-5 bg-white border-t border-[#e8e8e8]"
    >
      <div className="max-w-[1120px] mx-auto">
        <div className="max-w-[680px]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#838383]">
            INTEGRATIONS
          </div>
          <h2 className="mt-3 font-display text-[32px] sm:text-[42px] font-bold leading-[1.1] tracking-[-0.03em] text-[#202020]">
            Works with the tools you already run
          </h2>
          <p className="mt-4 text-[16px] sm:text-[18px] leading-[1.45] tracking-[-0.2px] text-[#646464]">
            Bookings land in the calendar your team already checks. Leads and
            call details flow into GoHighLevel today, with Salesforce and
            HubSpot next, so every lead is logged without anyone retyping it.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          {INTEGRATIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="rounded-[16px] border border-[#e8e8e8] bg-[#fafafa] p-6 flex flex-col justify-between transition-colors hover:border-[#d0d0d0]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-[10px] ${item.accentBg} flex items-center justify-center shrink-0`}
                    >
                      <Icon
                        weight="duotone"
                        className="w-5 h-5"
                        style={{ color: item.accent }}
                      />
                    </div>
                    <span
                      className={
                        item.available
                          ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-[-0.1px] bg-[#299764]/10 text-[#299764]"
                          : "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-[-0.1px] bg-[#f0f0f0] text-[#646464]"
                      }
                    >
                      {item.available && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#299764]" />
                      )}
                      {item.status}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-[19px] font-bold tracking-[-0.02em] text-[#202020]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-[#646464]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-[14px] border border-[#e8e8e8] bg-[#fafafa] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[14px] text-[#646464]">
            <ShieldCheck
              weight="duotone"
              className="w-5 h-5 text-[#202020] shrink-0"
            />
            <span>
              <strong className="font-semibold text-[#202020]">
                You approve access.
              </strong>{" "}
              Connect or disconnect from Settings at any time.
            </span>
          </div>
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#202020] hover:text-[#6647f0] transition-colors shrink-0"
          >
            <span>Open Settings</span>
            <ArrowRight weight="bold" className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
