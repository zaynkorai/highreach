import {
  PhoneDisconnect,
  Voicemail,
  Table,
  ChatSlash,
  CalendarX,
  Clock,
} from "@phosphor-icons/react/dist/ssr";

const FRAGMENTED_NODES = [
  {
    label: "Voicemail",
    icon: Voicemail,
    tone: "#fc6d2d",
    pos: "left-[9%] top-[16%] -rotate-6",
  },
  {
    label: "Missed Calls",
    icon: PhoneDisconnect,
    tone: "#f0382d",
    pos: "left-[21%] bottom-[16%] rotate-6",
  },
  {
    label: "Personal SMS",
    icon: ChatSlash,
    tone: "#6647f0",
    pos: "left-[46%] top-[8%] -rotate-3",
  },
  {
    label: "Spreadsheets",
    icon: Table,
    tone: "#299764",
    pos: "left-[52%] bottom-[12%] rotate-6",
  },
  {
    label: "Phone Tag",
    icon: CalendarX,
    tone: "#0091ff",
    pos: "right-[24%] top-[18%] rotate-3",
  },
  {
    label: "Late Quotes",
    icon: Clock,
    tone: "#e93d82",
    pos: "right-[10%] bottom-[18%] -rotate-6",
  },
];

const FLOATING_QUESTIONS = [
  { text: "Did anyone call them back?", pos: "right-[18%] top-[24%]" },
  { text: "Where's that quote from Tuesday?", pos: "right-[5%] top-[50%]" },
  { text: "Are we free tomorrow at 2 PM?", pos: "right-[14%] bottom-[12%]" },
];

const STATS = [
  {
    title: "Missed Calls",
    lead: "62% of SMB calls",
    body: "go unanswered while teams are on job sites or with clients",
  },
  {
    title: "Voicemail Drop-Off",
    lead: "85% of callers",
    body: "never leave a voicemail and immediately dial the next business",
  },
  {
    title: "Slow Follow-Up",
    lead: "2.4 hours average",
    body: "reply delay costs up to 7× in lost inbound conversion",
  },
];

export function ContextSprawlSection() {
  return (
    <section className="py-20 sm:py-24 px-5 bg-white">
      <div className="max-w-[1120px] mx-auto">
        <div className="max-w-[780px] mx-auto text-center">
          <h2 className="font-display text-[34px] sm:text-[48px] font-bold leading-[1.12] tracking-[-0.035em] text-[#202020]">
            78% of leads buy from the first responder{" "}
            <span className="text-[#646464]">
              – and voicemail is where deals die
            </span>
          </h2>
          <p className="font-ui text-[16px] sm:text-[18px] leading-[1.45] tracking-[-0.25px] text-[#646464] mt-4 max-w-[600px] mx-auto">
            Disconnected phones, sticky notes, and separate booking apps leave customers waiting while competitors answer first.
          </p>
        </div>

        {/* Floating Open-Canvas Tangled Ribbon (No Box Border, Soft Side Fade) */}
        <div className="relative mt-10 h-[280px] sm:h-[310px] overflow-hidden">
          <svg
            viewBox="0 0 1120 310"
            fill="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cu-ribbon-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f4f4f4" stopOpacity="0" />
                <stop offset="15%" stopColor="#d9d9d9" stopOpacity="1" />
                <stop offset="50%" stopColor="#c8c8c8" stopOpacity="1" />
                <stop offset="85%" stopColor="#dcdcdc" stopOpacity="1" />
                <stop offset="100%" stopColor="#f4f4f4" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M30 220 C 170 250, 210 60, 350 90 C 480 115, 450 265, 590 220 C 710 180, 740 45, 890 130 C 970 175, 1030 140, 1100 160"
              stroke="url(#cu-ribbon-grad)"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d="M70 110 C 220 40, 290 260, 440 165 C 580 75, 650 270, 790 175 C 890 105, 960 220, 1080 185"
              stroke="url(#cu-ribbon-grad)"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>

          {/* Tilted Floating App Tiles */}
          {FRAGMENTED_NODES.map((node) => {
            const Icon = node.icon;
            return (
              <div
                key={node.label}
                title={node.label}
                className={`absolute ${node.pos} hidden sm:flex w-13 h-13 rounded-[16px] bg-white border border-[#efefef] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.14)] items-center justify-center`}
              >
                <Icon
                  weight="duotone"
                  className="w-6 h-6"
                  style={{ color: node.tone }}
                />
              </div>
            );
          })}

          {/* Floating Speech Question Pills */}
          <div className="relative z-10 h-full flex flex-col sm:block items-center justify-center gap-3 p-4">
            {FLOATING_QUESTIONS.map((q) => (
              <div
                key={q.text}
                className={`sm:absolute ${q.pos} px-4 py-2.5 rounded-[14px] bg-white/95 backdrop-blur-xs border border-[#efefef] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.12)] font-ui text-[13px] font-medium text-[#202020]`}
              >
                {q.text}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 3-Column Hairline Stats with  Chamfered Left Rule */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          {STATS.map((stat) => (
            <div key={stat.title} className="relative pl-6 pt-3 pb-2">
              <div
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-[#e5e5e5] via-[#e5e5e5] to-transparent"
                aria-hidden="true"
              />
              <h3 className="font-display text-[20px] font-bold tracking-[-0.025em] text-[#202020]">
                {stat.title}
              </h3>
              <p className="font-ui text-[14px] leading-[1.45] text-[#646464] mt-1.5">
                <strong className="font-semibold text-[#202020]">
                  {stat.lead}
                </strong>{" "}
                {stat.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
