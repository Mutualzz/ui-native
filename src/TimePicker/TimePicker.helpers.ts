import { createDateFormatter } from "../Calendar/Calendar.helpers";

export const withTime = (date: Date, hours: number, minutes: number) =>
    new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        hours,
        minutes,
    );

export const isTimeRangeDisabled = (
    start: Date,
    end: Date,
    min?: Date | null,
    max?: Date | null,
) => (min != null && end < min) || (max != null && start > max);

export const getDayPeriodLabels = (locale?: string) => {
    const fallbackLabels = { am: "AM", pm: "PM" };
    try {
        const formatter = createDateFormatter(locale, {
            hour: "numeric",
            hourCycle: "h12",
        });
        const findDayPeriod = (hours: number, fallback: string) =>
            formatter
                .formatToParts(new Date(2026, 0, 1, hours))
                .find((part) => part.type === "dayPeriod")?.value ?? fallback;

        return {
            am: findDayPeriod(3, fallbackLabels.am),
            pm: findDayPeriod(15, fallbackLabels.pm),
        };
    } catch {
        return fallbackLabels;
    }
};

export const padTimeNumber = (value: number) => String(value).padStart(2, "0");

export const findHourStep = (
    baseDate: Date,
    direction: 1 | -1,
    min?: Date | null,
    max?: Date | null,
) => {
    const currentHours = baseDate.getHours();
    for (let offset = 1; offset < 24; offset++) {
        const candidateHours = (currentHours + direction * offset + 24) % 24;
        const isDisabled = isTimeRangeDisabled(
            withTime(baseDate, candidateHours, 0),
            withTime(baseDate, candidateHours, 59),
            min,
            max,
        );
        if (!isDisabled) return candidateHours;
    }
    return null;
};

export const findMinuteStep = (
    baseDate: Date,
    direction: 1 | -1,
    min?: Date | null,
    max?: Date | null,
) => {
    const currentHours = baseDate.getHours();
    const currentMinutes = baseDate.getMinutes();
    for (let offset = 1; offset < 60; offset++) {
        const candidateMinutes =
            (currentMinutes + direction * offset + 60) % 60;
        const candidate = withTime(baseDate, currentHours, candidateMinutes);
        if (!isTimeRangeDisabled(candidate, candidate, min, max))
            return candidateMinutes;
    }
    return null;
};
