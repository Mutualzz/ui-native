import type { Theme } from "@emotion/react";
import {
    createColor,
    formatColor,
    resolveColor,
    type Color,
    type ColorLike,
} from "@mutualzz/ui-core";
import type { HourCycle, WeekdayIndex } from "./Calendar.types";

const daysPerWeek = 7;
const weeksInGrid = 6;
const referenceSundayYear = 2023;

export const resolveLocale = (locale?: string) => {
    if (!locale) return undefined;
    try {
        return Intl.getCanonicalLocales(locale)[0];
    } catch {
        return undefined;
    }
};

export const createDateFormatter = (
    locale: string | undefined,
    options: Intl.DateTimeFormatOptions,
) => {
    try {
        return new Intl.DateTimeFormat(resolveLocale(locale), options);
    } catch {
        return new Intl.DateTimeFormat(undefined, options);
    }
};

interface LocaleWeekInfo {
    firstDay: number;
}

type LocaleWithWeekInfo = Intl.Locale & {
    getWeekInfo?: () => LocaleWeekInfo;
    weekInfo?: LocaleWeekInfo;
};

export const getLocaleWeekStart = (locale?: string): WeekdayIndex => {
    try {
        const resolvedLocale =
            resolveLocale(locale) ??
            new Intl.DateTimeFormat().resolvedOptions().locale;
        const intlLocale = new Intl.Locale(
            resolvedLocale,
        ) as LocaleWithWeekInfo;
        const weekInfo = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
        if (!weekInfo) return 0;
        return (weekInfo.firstDay % daysPerWeek) as WeekdayIndex;
    } catch {
        return 0;
    }
};

export const getLocaleHourCycle = (locale?: string): HourCycle => {
    try {
        const formatter = createDateFormatter(locale, { hour: "numeric" });
        const { hourCycle, hour12 } = formatter.resolvedOptions();
        if (hourCycle) {
            return hourCycle === "h11" || hourCycle === "h12" ? "h12" : "h23";
        }
        if (typeof hour12 === "boolean") return hour12 ? "h12" : "h23";
        return formatter.format(new Date(2026, 0, 1, 13)).includes("13")
            ? "h23"
            : "h12";
    } catch {
        return "h23";
    }
};

export const getWeekdayLabels = (
    locale: string | undefined,
    weekStartsOn: WeekdayIndex,
) => {
    const shortFormatter = createDateFormatter(locale, { weekday: "narrow" });
    const longFormatter = createDateFormatter(locale, { weekday: "long" });

    return Array.from({ length: daysPerWeek }, (_value, index) => {
        const weekday = (weekStartsOn + index) % daysPerWeek;
        const referenceDate = new Date(referenceSundayYear, 0, 1 + weekday);
        return {
            short: shortFormatter.format(referenceDate),
            long: longFormatter.format(referenceDate),
        };
    });
};

export const formatMonthYear = (date: Date, locale?: string) =>
    createDateFormatter(locale, { month: "long", year: "numeric" }).format(
        date,
    );

export const createFullDateFormatter = (locale?: string) =>
    createDateFormatter(locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });

export const getDaysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();

export const startOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1);

export const endOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0);

export const getMonthGrid = (
    year: number,
    month: number,
    weekStartsOn: WeekdayIndex,
) => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const leadingDays =
        (firstWeekday - weekStartsOn + daysPerWeek) % daysPerWeek;

    return Array.from({ length: weeksInGrid }, (_week, weekIndex) =>
        Array.from(
            { length: daysPerWeek },
            (_day, dayIndex) =>
                new Date(
                    year,
                    month,
                    1 - leadingDays + weekIndex * daysPerWeek + dayIndex,
                ),
        ),
    );
};

export const addMonths = (date: Date, amount: number) => {
    const target = new Date(
        date.getFullYear(),
        date.getMonth() + amount,
        1,
        date.getHours(),
        date.getMinutes(),
    );
    const lastDay = getDaysInMonth(target.getFullYear(), target.getMonth());
    target.setDate(Math.min(date.getDate(), lastDay));
    return target;
};

const toDayKey = (date: Date) =>
    date.getFullYear() * 10000 + date.getMonth() * 100 + date.getDate();

export const isSameDay = (first: Date, second: Date) =>
    toDayKey(first) === toDayKey(second);

export const isSameMonth = (first: Date, second: Date) =>
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth();

export const isDayDisabled = (
    day: Date,
    min?: Date | null,
    max?: Date | null,
) =>
    (min != null && toDayKey(day) < toDayKey(min)) ||
    (max != null && toDayKey(day) > toDayKey(max));

const ceilToMinute = (date: Date) => {
    const rounded = new Date(date);
    if (rounded.getSeconds() === 0 && rounded.getMilliseconds() === 0)
        return rounded;
    rounded.setSeconds(0, 0);
    rounded.setMinutes(rounded.getMinutes() + 1);
    return rounded;
};

export const clampDate = (date: Date, min?: Date | null, max?: Date | null) => {
    if (min && date < min) return ceilToMinute(min);
    if (max && date > max) return new Date(max);
    return date;
};

export const toDayString = (date: Date) =>
    `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export const resolvePickerColors = (theme: Theme, color: Color | ColorLike) => {
    const resolvedColor = resolveColor(color, theme);

    return {
        accent: formatColor(resolvedColor),
        accentContrast: formatColor(theme.typography.colors.primary, {
            negate: createColor(resolvedColor).isLight(),
        }),
        accentPressed: formatColor(resolvedColor, {
            alpha: 14,
            format: "hexa",
        }),
        surface: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa",
        }),
    };
};
