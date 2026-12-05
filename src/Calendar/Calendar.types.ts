import type { Color, ColorLike } from "@mutualzz/ui-core";
import type { ViewProps } from "react-native";

export type HourCycle = "h12" | "h23";

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CalendarProps extends ViewProps {
    value?: Date | null;
    onChange?: (date: Date) => void;
    defaultMonth?: Date;
    min?: Date | null;
    max?: Date | null;
    locale?: string;
    weekStartsOn?: WeekdayIndex;
    color?: Color | ColorLike;
}
