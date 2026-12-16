import Link from "next/link";
import { CaretRight, Star } from "@phosphor-icons/react/dist/ssr";
import { ClickUpNavbar } from "../components/landing/clickup-navbar";
import { HeroWorkspacePreview } from "../components/landing/hero-workspace-preview";
import { ContextSprawlSection } from "../components/landing/context-sprawl-section";
import { FeatureWallCarousel } from "../components/landing/feature-wall-carousel";
import { AiCoreSection } from "../components/landing/ai-core-section";
import { IndustrySolutionsTabs } from "../components/landing/industry-solutions-tabs";
import { IntegrationsSection } from "../components/landing/integrations-section";
import { BottomCtaAndFooter } from "../components/landing/bottom-cta-footer";

const TRUSTED_BRANDS = [
  "Apex Home",
  "Downtown Dental",
  "Sterling Realty",
  "Metro HVAC",
  "Summit Roofing",
  "BrightSmile",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-[#202020] font-ui selection:bg-[#6647f0] selection:text-white">
      <ClickUpNavbar />

      <main>
        {/* Hero Section (Left-Aligned  Lockup) */}
        <section className="pt-14 sm:pt-20 pb-6 bg-white">
          <div className="max-w-[1120px] mx-auto px-5">
            {/* Animated Rainbow Conic-Gradient-Bordered Pill */}
            <Link
              href="#ai-core"
              className="cu-rainbow-pill group hover:scale-[1.01] transition-transform"
            >
              <span className="cu-rainbow-pill-inner inline-flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-semibold tracking-[-0.15px] text-[#202020]">
                <span>Try HighReach AI</span>
                <CaretRight weight="bold" className="w-3.5 h-3.5 text-[#646464] group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>

            {/* Hero H1 */}
            <h1 className="mt-6 font-display text-[42px] sm:text-[54px] lg:text-[60px] font-bold leading-[1.08] tracking-[-0.035em] text-[#202020] max-w-[1040px]">
              One Workspace built to capture and convert
            </h1>

            {/* Hero Subtitle */}
            <p className="mt-5 font-ui text-[18px] sm:text-[22px] leading-[1.35] tracking-[-0.4px] text-[#646464] max-w-[680px]">
              HighReach connects your calls, texts, calendars, and CRM to AI that replies in seconds, books jobs, and closes leads.
            </p>

            {/* Primary & Secondary CTA Row + Inline 5-Star Review Lockup */}
            <div className="mt-8 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-3.5">
              <div className="flex flex-col items-start">
                <Link
                  href="/signup"
                  className="w-full sm:w-auto h-[52px] px-6 rounded-[12px] bg-[#202020] hover:bg-[#202020]/85 text-white text-[17px] font-semibold tracking-[-0.36px] inline-flex items-center justify-center transition-colors"
                >
                  Start Free 14-Day Trial
                </Link>
                <span className="mt-2 text-[12px] text-[#838383] pl-1">
                  No credit card required. 5-minute setup.
                </span>
              </div>

              <Link
                href="/dashboard"
                className="w-full sm:w-auto h-[52px] px-6 rounded-[12px] bg-[#f0f0f0] hover:bg-[#dedede] text-[#202020] text-[17px] font-semibold tracking-[-0.36px] inline-flex items-center justify-center transition-colors"
              >
                Explore Dashboard
              </Link>

              <div className="flex items-center gap-2 sm:h-[52px] sm:pl-3">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      weight="fill"
                      className="w-4 h-4 text-[#ffc53d]"
                    />
                  ))}
                </div>
                <span className="text-[13px] text-[#646464] tracking-[-0.15px]">
                  <strong className="font-semibold text-[#202020]">4.9/5</strong>{" "}
                  from 1,200+ service teams
                </span>
              </div>
            </div>
          </div>

          {/* Tilted Interactive Workspace Showcase */}
          <HeroWorkspacePreview />
        </section>

        {/* Social Proof Logo Strip */}
        <section className="py-10 px-5 border-y border-[#e8e8e8] bg-white">
          <div className="max-w-[1120px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#838383] shrink-0">
              TRUSTED BY GROWING TEAMS
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-x-9 gap-y-3">
              {TRUSTED_BRANDS.map((brand) => (
                <span
                  key={brand}
                  className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#838383] hover:text-[#202020] transition-colors select-none"
                >
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Problem / Context Sprawl Section */}
        <ContextSprawlSection />

        {/* Interactive Searchable Feature Wall Carousel */}
        <FeatureWallCarousel />

        {/* Super Agents Stage (Simulator) + Full-Bleed Dark HighReach AI Bento */}
        <AiCoreSection />

        {/* Dashed-to-Solid Interactive Industry Solutions Tabs */}
        <IndustrySolutionsTabs />

        {/* Calendar & CRM Integrations */}
        <IntegrationsSection />

        {/* ROI Metrics + Pricing + Security + Mesh-Gradient CTA + 5-Column Footer */}
        <BottomCtaAndFooter />
      </main>
    </div>
  );
}
