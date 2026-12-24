export interface QuietHoursConfig {
    tcpaQuietHoursEnabled: boolean;
    quietHoursStart: string; // "21:00"
    quietHoursEnd: string;   // "08:00"
    defaultTimezone: string; // IANA timezone e.g. "America/New_York"
    enforceOnSms: boolean;
    enforceOnCalls: boolean;
}

export const DEFAULT_QUIET_HOURS: QuietHoursConfig = {
    tcpaQuietHoursEnabled: true,
    quietHoursStart: "21:00",
    quietHoursEnd: "08:00",
    defaultTimezone: "America/New_York",
    enforceOnSms: true,
    enforceOnCalls: true,
};

function parseHhMmToMinutes(value: string): number {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!match) return 0;
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return h * 60 + m;
}

export function getLocalMinutesInTimezone(date: Date, timezone: string): {
    minutes: number;
    dayOfWeek: number;
    formattedTime: string;
} {
    let tz = timezone || "America/New_York";
    try {
        // Validate IANA timezone
        new Intl.DateTimeFormat("en-US", { timeZone: tz });
    } catch {
        tz = "UTC";
    }

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        weekday: "short",
    }).formatToParts(date);

    const hourStr = parts.find((p) => p.type === "hour")?.value ?? "00";
    const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "00";
    const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
    const hour = Number(hourStr) === 24 ? 0 : Number(hourStr);
    const minute = Number(minuteStr);

    const dayMap: Record<string, number> = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
    };

    return {
        minutes: hour * 60 + minute,
        dayOfWeek: dayMap[weekdayStr] ?? date.getUTCDay(),
        formattedTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    };
}

/**
 * Checks whether a timestamp falls within configured TCPA quiet hours.
 * Supports overnight windows (e.g. 21:00 -> 08:00) and same-day windows (e.g. 12:00 -> 14:00).
 */
export function isWithinQuietHours(
    config: QuietHoursConfig,
    now: Date = new Date(),
    timezoneOverride?: string | null
): boolean {
    if (!config.tcpaQuietHoursEnabled) return false;

    const tz = timezoneOverride || config.defaultTimezone || "America/New_York";
    const { minutes } = getLocalMinutesInTimezone(now, tz);
    const start = parseHhMmToMinutes(config.quietHoursStart);
    const end = parseHhMmToMinutes(config.quietHoursEnd);

    if (start === end) return false;
    if (start > end) {
        // Overnight wrap-around (e.g. 21:00 - 08:00)
        return minutes >= start || minutes < end;
    }
    return minutes >= start && minutes < end;
}

export interface OutboundComplianceCheck {
    allowed: boolean;
    reason?: string;
    localTime: string;
    timezone: string;
    inQuietHours: boolean;
}

export function evaluateOutboundCompliance(params: {
    channel: "sms" | "call";
    config: QuietHoursConfig;
    now?: Date;
    timezoneOverride?: string | null;
    overrideQuietHours?: boolean;
}): OutboundComplianceCheck {
    const now = params.now ?? new Date();
    const timezone = params.timezoneOverride || params.config.defaultTimezone || "America/New_York";
    const { formattedTime } = getLocalMinutesInTimezone(now, timezone);

    const channelEnforced =
        params.channel === "sms" ? params.config.enforceOnSms : params.config.enforceOnCalls;
    const inQuietHours = isWithinQuietHours(params.config, now, timezone);

    if (!params.overrideQuietHours && channelEnforced && inQuietHours) {
        return {
            allowed: false,
            reason: `TCPA quiet hours active (${params.config.quietHoursStart}–${params.config.quietHoursEnd} ${timezone}; currently ${formattedTime})`,
            localTime: formattedTime,
            timezone,
            inQuietHours: true,
        };
    }

    return {
        allowed: true,
        localTime: formattedTime,
        timezone,
        inQuietHours,
    };
}
