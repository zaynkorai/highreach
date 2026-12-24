import type { IvrActionType, IvrMenuOption, RingGroupMember, RingStrategy } from "../../types/telephony.ts";
import { getLocalMinutesInTimezone } from "./tcpa.ts";

export interface IvrSchedule {
    timezone?: string;
    days?: number[]; // 0 = Sun ... 6 = Sat
    start?: string;  // "09:00"
    end?: string;    // "17:00"
}

export interface IvrRouteConfig {
    id?: string;
    name: string;
    greetingText: string;
    greetingAudioUrl?: string | null;
    timeoutSeconds: number;
    menuOptions: IvrMenuOption[];
    ringGroupMembers: RingGroupMember[];
    ringStrategy: RingStrategy;
    fallbackAction: Exclude<IvrActionType, "ring_group">;
    fallbackTarget?: string | null;
    businessHoursOnly: boolean;
    businessHours: IvrSchedule;
    afterHoursAction: Exclude<IvrActionType, "ring_group">;
    afterHoursTarget?: string | null;
    isActive: boolean;
}

export interface IvrResolution {
    action: IvrActionType | "gather";
    target?: string;
    ringTargets?: RingGroupMember[];
    ringStrategy?: RingStrategy;
    reason: string;
}

function parseMinutes(hhmm: string | undefined, fallback: number): number {
    if (!hhmm) return fallback;
    const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
    if (!match) return fallback;
    return Number(match[1]) * 60 + Number(match[2]);
}

export function isWithinIvrSchedule(schedule: IvrSchedule | null | undefined, now: Date = new Date()): boolean {
    if (!schedule) return true;
    const tz = schedule.timezone || "America/New_York";
    const { minutes, dayOfWeek } = getLocalMinutesInTimezone(now, tz);

    if (Array.isArray(schedule.days) && schedule.days.length > 0 && !schedule.days.includes(dayOfWeek)) {
        return false;
    }

    const start = parseMinutes(schedule.start, 9 * 60);
    const end = parseMinutes(schedule.end, 17 * 60);
    if (start === end) return true;
    if (start < end) {
        return minutes >= start && minutes < end;
    }
    return minutes >= start || minutes < end;
}

export function orderRingGroupTargets(
    members: RingGroupMember[],
    strategy: RingStrategy,
    seedIndex: number = 0
): RingGroupMember[] {
    if (members.length <= 1) return [...members];
    if (strategy === "simultaneous" || strategy === "sequential") {
        return [...members];
    }
    const start = Math.abs(seedIndex) % members.length;
    return [...members.slice(start), ...members.slice(0, start)];
}

export function resolveIvrEntry(route: IvrRouteConfig, now: Date = new Date()): IvrResolution {
    if (route.businessHoursOnly && !isWithinIvrSchedule(route.businessHours, now)) {
        return {
            action: route.afterHoursAction,
            target: route.afterHoursTarget || undefined,
            reason: "outside_business_hours",
        };
    }

    if (route.menuOptions && route.menuOptions.length > 0) {
        return {
            action: "gather",
            reason: "ivr_menu_active",
        };
    }

    if (route.ringGroupMembers && route.ringGroupMembers.length > 0) {
        return {
            action: "ring_group",
            ringTargets: orderRingGroupTargets(route.ringGroupMembers, route.ringStrategy),
            ringStrategy: route.ringStrategy,
            reason: "direct_ring_group",
        };
    }

    return {
        action: route.fallbackAction,
        target: route.fallbackTarget || undefined,
        reason: "fallback",
    };
}

export function resolveDtmfOption(
    route: IvrRouteConfig,
    digit: string,
    seedIndex: number = 0
): IvrResolution {
    const clean = digit.trim();
    const matched = route.menuOptions.find((opt) => opt.digit === clean);

    if (!matched) {
        return {
            action: route.fallbackAction,
            target: route.fallbackTarget || undefined,
            reason: `unmatched_digit_${clean || "empty"}`,
        };
    }

    if (matched.action === "ring_group") {
        const targets = orderRingGroupTargets(route.ringGroupMembers || [], route.ringStrategy, seedIndex);
        if (targets.length === 0) {
            return {
                action: route.fallbackAction,
                target: route.fallbackTarget || undefined,
                reason: "empty_ring_group",
            };
        }
        return {
            action: "ring_group",
            ringTargets: targets,
            ringStrategy: route.ringStrategy,
            reason: `dtmf_${clean}_ring_group`,
        };
    }

    return {
        action: matched.action,
        target: matched.target || route.fallbackTarget || undefined,
        reason: `dtmf_${clean}_${matched.action}`,
    };
}
