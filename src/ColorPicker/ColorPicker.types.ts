import type { ColorLike } from "@mutualzz/ui-core";

export interface ColorPickerProps {
    value?: ColorLike;
    onChange?: (value: ColorLike) => void;
    allowGradient?: boolean;
}
