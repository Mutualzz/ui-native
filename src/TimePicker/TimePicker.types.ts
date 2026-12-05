import type { Color, ColorLike } from "@mutualzz/ui-core";
import type { ViewProps } from "react-native";
import type { HourCycle } from "../Calendar/Calendar.types";

export interface TimePickerProps extends ViewProps {
    value?: Date | null;
    onChange?: (date: Date) => void;
    min?: Date | null;
    max?: Date | null;
    locale?: string;
    hourCycle?: HourCycle;
    color?: Color | ColorLike;
}
