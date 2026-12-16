import type { ColorLike, ColorResult } from "@mutualzz/ui-core";
import type { InputRootProps } from "../InputRoot/InputRoot.types";

export interface InputColorProps extends Omit<
    InputRootProps,
    "onChange" | "type" | "value" | "defaultValue"
> {
    type?: "color";
    showColorPicker?: boolean;
    defaultPickerOpen?: boolean;
    onOpenPicker?: () => void;
    showRandom?: boolean;
    allowGradient?: boolean;
    value?: ColorLike;
    defaultValue?: ColorLike;
    onChangeResult?: (color: ColorResult) => void;
    onChange?: (color: ColorLike) => void;
}
