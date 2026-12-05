import { forwardRef, useCallback, useEffect, useMemo, useRef } from "react";
import {
    View,
    useWindowDimensions,
    type AccessibilityActionEvent,
} from "react-native";
import { Button } from "../Button/Button";
import {
    clampDate,
    getLocaleHourCycle,
    resolvePickerColors,
} from "../Calendar/Calendar.helpers";
import { PickerChevron } from "../Calendar/PickerChevron";
import { IconButton } from "../IconButton/IconButton";
import { Typography } from "../Typography/Typography";
import { useUiLabels, useUiLocale } from "../UiLabels/UiLabels";
import { useTheme } from "../useTheme";
import { scaledLayoutSize } from "../utils/accessibility";
import {
    findHourStep,
    findMinuteStep,
    getDayPeriodLabels,
    isTimeRangeDisabled,
    padTimeNumber,
    withTime,
} from "./TimePicker.helpers";
import type { TimePickerProps } from "./TimePicker.types";

const repeatDelayMs = 350;
const repeatIntervalMs = 110;
const fastRepeatIntervalMs = 45;
const fastRepeatAfterSteps = 8;
const baseValueWidth = 64;

interface StepButtonProps {
    direction: "up" | "down";
    accessibilityLabel: string;
    accessibilityHint: string;
    disabled: boolean;
    onStep: () => void;
}

const StepButton = ({
    direction,
    accessibilityLabel,
    accessibilityHint,
    disabled,
    onStep,
}: StepButtonProps) => {
    const { theme } = useTheme();
    const onStepRef = useRef(onStep);
    onStepRef.current = onStep;
    const repeatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const stopRepeat = useCallback(() => {
        if (repeatTimerRef.current) clearTimeout(repeatTimerRef.current);
        repeatTimerRef.current = null;
    }, []);

    useEffect(() => stopRepeat, [stopRepeat]);

    useEffect(() => {
        if (disabled) stopRepeat();
    }, [disabled, stopRepeat]);

    const startRepeat = () => {
        stopRepeat();
        let stepCount = 0;
        const repeatStep = () => {
            onStepRef.current();
            stepCount += 1;
            repeatTimerRef.current = setTimeout(
                repeatStep,
                stepCount > fastRepeatAfterSteps
                    ? fastRepeatIntervalMs
                    : repeatIntervalMs,
            );
        };
        repeatStep();
    };

    return (
        <IconButton
            variant="plain"
            color={theme.typography.colors.primary}
            disabled={disabled}
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            onPress={onStep}
            onLongPress={startRepeat}
            delayLongPress={repeatDelayMs}
            onPressOut={stopRepeat}
        >
            <PickerChevron direction={direction} />
        </IconButton>
    );
};

interface StepperColumnProps {
    label: string;
    valueText: string;
    canIncrement: boolean;
    canDecrement: boolean;
    onIncrement: () => void;
    onDecrement: () => void;
    valueWidth: number;
    surfaceColor: string;
}

const StepperColumn = ({
    label,
    valueText,
    canIncrement,
    canDecrement,
    onIncrement,
    onDecrement,
    valueWidth,
    surfaceColor,
}: StepperColumnProps) => {
    const labels = useUiLabels();

    const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
        if (event.nativeEvent.actionName === "increment" && canIncrement)
            onIncrement();
        if (event.nativeEvent.actionName === "decrement" && canDecrement)
            onDecrement();
    };

    return (
        <View style={{ alignItems: "center", gap: 4 }}>
            <StepButton
                direction="up"
                accessibilityLabel={labels.increment}
                accessibilityHint={label}
                disabled={!canIncrement}
                onStep={onIncrement}
            />
            <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={label}
                accessibilityValue={{ text: valueText }}
                accessibilityActions={[
                    { name: "increment" },
                    { name: "decrement" },
                ]}
                onAccessibilityAction={handleAccessibilityAction}
                style={{
                    minWidth: valueWidth,
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    borderRadius: 8,
                    alignItems: "center",
                    backgroundColor: surfaceColor,
                }}
            >
                <Typography
                    level="h4"
                    weight={600}
                    style={{ fontVariant: ["tabular-nums"] }}
                >
                    {valueText}
                </Typography>
            </View>
            <StepButton
                direction="down"
                accessibilityLabel={labels.decrement}
                accessibilityHint={label}
                disabled={!canDecrement}
                onStep={onDecrement}
            />
        </View>
    );
};

const TimePicker = forwardRef<View, TimePickerProps>(
    (
        {
            value,
            onChange,
            min,
            max,
            locale: localeProp,
            hourCycle,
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

        const resolvedHourCycle = useMemo(
            () => hourCycle ?? getLocaleHourCycle(locale),
            [hourCycle, locale],
        );
        const dayPeriodLabels = useMemo(
            () => getDayPeriodLabels(locale),
            [locale],
        );
        const pickerColors = useMemo(
            () => resolvePickerColors(theme, color),
            [theme, color],
        );

        const isTwelveHour = resolvedHourCycle === "h12";
        const baseDate = value ?? new Date();
        const selectedHours = baseDate.getHours();
        const selectedMinutes = baseDate.getMinutes();
        const isPm = selectedHours >= 12;
        const displayedHours = isTwelveHour
            ? selectedHours % 12 === 0
                ? 12
                : selectedHours % 12
            : selectedHours;
        const valueWidth = scaledLayoutSize(baseValueWidth, fontScale, 1.5);

        const nextHours = findHourStep(baseDate, 1, min, max);
        const previousHours = findHourStep(baseDate, -1, min, max);
        const nextMinutes = findMinuteStep(baseDate, 1, min, max);
        const previousMinutes = findMinuteStep(baseDate, -1, min, max);

        const selectHours = (hours: number | null) => {
            if (hours === null) return;
            onChange?.(
                clampDate(withTime(baseDate, hours, selectedMinutes), min, max),
            );
        };

        const selectMinutes = (minutes: number | null) => {
            if (minutes === null) return;
            onChange?.(withTime(baseDate, selectedHours, minutes));
        };

        const selectDayPeriod = (wantsPm: boolean) => {
            if (wantsPm === isPm) return;
            const hours = (selectedHours % 12) + (wantsPm ? 12 : 0);
            onChange?.(
                clampDate(withTime(baseDate, hours, selectedMinutes), min, max),
            );
        };

        const isDayPeriodDisabled = (wantsPm: boolean) => {
            const startHours = wantsPm ? 12 : 0;
            return isTimeRangeDisabled(
                withTime(baseDate, startHours, 0),
                withTime(baseDate, startHours + 11, 59),
                min,
                max,
            );
        };

        const renderDayPeriodButton = (wantsPm: boolean) => {
            const isSelected = wantsPm === isPm;
            return (
                <Button
                    size="sm"
                    variant={isSelected ? "solid" : "soft"}
                    color={isSelected ? color : "neutral"}
                    selected={isSelected}
                    fullWidth
                    disabled={!isSelected && isDayPeriodDisabled(wantsPm)}
                    onPress={() => selectDayPeriod(wantsPm)}
                >
                    {wantsPm ? dayPeriodLabels.pm : dayPeriodLabels.am}
                </Button>
            );
        };

        return (
            <View
                ref={ref}
                style={[
                    {
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                    },
                    style,
                ]}
                {...props}
            >
                <StepperColumn
                    label={labels.hours}
                    valueText={padTimeNumber(displayedHours)}
                    canIncrement={nextHours !== null}
                    canDecrement={previousHours !== null}
                    onIncrement={() => selectHours(nextHours)}
                    onDecrement={() => selectHours(previousHours)}
                    valueWidth={valueWidth}
                    surfaceColor={pickerColors.surface}
                />
                <Typography
                    level="h4"
                    weight={600}
                    importantForAccessibility="no"
                    accessibilityElementsHidden
                >
                    :
                </Typography>
                <StepperColumn
                    label={labels.minutes}
                    valueText={padTimeNumber(selectedMinutes)}
                    canIncrement={nextMinutes !== null}
                    canDecrement={previousMinutes !== null}
                    onIncrement={() => selectMinutes(nextMinutes)}
                    onDecrement={() => selectMinutes(previousMinutes)}
                    valueWidth={valueWidth}
                    surfaceColor={pickerColors.surface}
                />
                {isTwelveHour && (
                    <View style={{ gap: 6, marginLeft: 8 }}>
                        {renderDayPeriodButton(false)}
                        {renderDayPeriodButton(true)}
                    </View>
                )}
            </View>
        );
    },
);

TimePicker.displayName = "TimePicker";

export { TimePicker };
