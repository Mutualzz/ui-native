import { forwardRef, useEffect, useMemo, useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { IconButton } from "../IconButton/IconButton";
import { Typography } from "../Typography/Typography";
import { useUiLabels, useUiLocale } from "../UiLabels/UiLabels";
import { useTheme } from "../useTheme";
import { scaledLayoutSize } from "../utils/accessibility";
import {
    addMonths,
    clampDate,
    createFullDateFormatter,
    endOfMonth,
    formatMonthYear,
    getLocaleWeekStart,
    getMonthGrid,
    getWeekdayLabels,
    isDayDisabled,
    isSameDay,
    isSameMonth,
    resolvePickerColors,
    startOfMonth,
    toDayString,
} from "./Calendar.helpers";
import type { CalendarProps } from "./Calendar.types";
import { PickerChevron } from "./PickerChevron";

const baseCellHeight = 40;

const Calendar = forwardRef<View, CalendarProps>(
    (
        {
            value,
            onChange,
            defaultMonth,
            min,
            max,
            locale: localeProp,
            weekStartsOn,
            color = "primary",
            style,
            ...props
        },
        ref,
    ) => {
        const { theme } = useTheme();
        const { fontScale } = useWindowDimensions();
        const labels = useUiLabels();
        const uiLocale = useUiLocale();
        const locale = localeProp ?? uiLocale;

        const [visibleMonth, setVisibleMonth] = useState(() =>
            startOfMonth(value ?? defaultMonth ?? new Date()),
        );

        const valueMonthKey = value
            ? value.getFullYear() * 12 + value.getMonth()
            : null;

        useEffect(() => {
            if (!value) return;
            setVisibleMonth(startOfMonth(value));
        }, [valueMonthKey]);

        const resolvedWeekStart = useMemo(
            () => weekStartsOn ?? getLocaleWeekStart(locale),
            [weekStartsOn, locale],
        );

        const weekdayLabels = useMemo(
            () => getWeekdayLabels(locale, resolvedWeekStart),
            [locale, resolvedWeekStart],
        );

        const fullDateFormatter = useMemo(
            () => createFullDateFormatter(locale),
            [locale],
        );

        const weeks = useMemo(
            () =>
                getMonthGrid(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth(),
                    resolvedWeekStart,
                ),
            [visibleMonth, resolvedWeekStart],
        );

        const pickerColors = useMemo(
            () => resolvePickerColors(theme, color),
            [theme, color],
        );

        const cellHeight = scaledLayoutSize(baseCellHeight, fontScale, 1.5);
        const today = new Date();
        const monthTitle = formatMonthYear(visibleMonth, locale);

        const previousMonth = addMonths(visibleMonth, -1);
        const nextMonth = addMonths(visibleMonth, 1);
        const canGoPrevious = !isDayDisabled(
            endOfMonth(previousMonth),
            min,
            null,
        );
        const canGoNext = !isDayDisabled(startOfMonth(nextMonth), null, max);

        const selectDay = (day: Date) => {
            if (isDayDisabled(day, min, max)) return;
            const selectedDate = new Date(
                day.getFullYear(),
                day.getMonth(),
                day.getDate(),
                value?.getHours() ?? 0,
                value?.getMinutes() ?? 0,
            );
            onChange?.(clampDate(selectedDate, min, max));
        };

        return (
            <View ref={ref} style={[{ gap: 8 }, style]} {...props}>
                <View
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                    }}
                >
                    <IconButton
                        size="sm"
                        variant="plain"
                        color={theme.typography.colors.primary}
                        accessibilityLabel={labels.previousMonth}
                        disabled={!canGoPrevious}
                        onPress={() => setVisibleMonth(previousMonth)}
                    >
                        <PickerChevron direction="left" />
                    </IconButton>
                    <Typography
                        level="body-md"
                        weight={600}
                        accessibilityRole="header"
                        accessibilityLiveRegion="polite"
                        style={{ flex: 1, textAlign: "center" }}
                    >
                        {monthTitle}
                    </Typography>
                    <IconButton
                        size="sm"
                        variant="plain"
                        color={theme.typography.colors.primary}
                        accessibilityLabel={labels.nextMonth}
                        disabled={!canGoNext}
                        onPress={() => setVisibleMonth(nextMonth)}
                    >
                        <PickerChevron direction="right" />
                    </IconButton>
                </View>

                <View
                    style={{ flexDirection: "row" }}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                >
                    {weekdayLabels.map((weekdayLabel) => (
                        <Typography
                            key={weekdayLabel.long}
                            level="body-xs"
                            weight={600}
                            textColor="muted"
                            style={{ flex: 1, textAlign: "center" }}
                        >
                            {weekdayLabel.short}
                        </Typography>
                    ))}
                </View>

                <View style={{ gap: 2 }}>
                    {weeks.map((week) => (
                        <View
                            key={toDayString(week[0])}
                            style={{ flexDirection: "row", gap: 2 }}
                        >
                            {week.map((day) => {
                                const isSelected = value
                                    ? isSameDay(day, value)
                                    : false;
                                const isDisabled = isDayDisabled(day, min, max);
                                const isToday = isSameDay(day, today);
                                const isOutside = !isSameMonth(
                                    day,
                                    visibleMonth,
                                );

                                return (
                                    <Pressable
                                        key={toDayString(day)}
                                        accessibilityRole="button"
                                        accessibilityLabel={fullDateFormatter.format(
                                            day,
                                        )}
                                        accessibilityState={{
                                            selected: isSelected,
                                            disabled: isDisabled,
                                        }}
                                        disabled={isDisabled}
                                        onPress={() => selectDay(day)}
                                        style={({ pressed }) => ({
                                            flex: 1,
                                            height: cellHeight,
                                            alignItems: "center",
                                            justifyContent: "center",
                                            borderRadius: 8,
                                            borderWidth: isToday ? 1 : 0,
                                            borderColor: pickerColors.accent,
                                            backgroundColor: isSelected
                                                ? pickerColors.accent
                                                : pressed
                                                  ? pickerColors.accentPressed
                                                  : "transparent",
                                            opacity: isDisabled ? 0.35 : 1,
                                        })}
                                    >
                                        <Typography
                                            level="body-sm"
                                            weight={
                                                isSelected ? 600 : undefined
                                            }
                                            textColor={
                                                isSelected
                                                    ? pickerColors.accentContrast
                                                    : isOutside
                                                      ? "muted"
                                                      : "primary"
                                            }
                                        >
                                            {day.getDate()}
                                        </Typography>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}
                </View>
            </View>
        );
    },
);

Calendar.displayName = "Calendar";

export { Calendar };
