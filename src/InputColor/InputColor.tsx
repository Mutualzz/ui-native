import {
    colorLikeToHex,
    handleColor,
    isValidColorInput,
    isValidGradient,
    randomColor,
    useColorInput,
    type ColorLike,
} from "@mutualzz/ui-core";
import {
    cloneElement,
    forwardRef,
    isValidElement,
    useEffect,
    useMemo,
    useState,
} from "react";
import type { ReactNode } from "react";
import { useUiLabels } from "../UiLabels/UiLabels";
import { DiceFiveIcon } from "phosphor-react-native";
import { Pressable, type TextInput, View } from "react-native";
import { ColorPicker } from "../ColorPicker/ColorPicker";
import { IconButton } from "../IconButton/IconButton";
import { useInputRef } from "../Input/useInputRef";
import { InputBase } from "../InputBase/InputBase";
import { resolveInputBaseSize } from "../InputBase/InputBase.helpers";
import { InputDecoratorWrapper } from "../InputDecoratorWrapper/InputDecoratorWrapper";
import { InputRoot } from "../InputRoot/InputRoot";
import { Paper } from "../Paper/Paper";
import { resolveTypographyStyles } from "../Typography/Typography.helpers";
import { useTheme } from "../useTheme";
import {
    resolveColorPickerButtonSize,
    resolveColorPickerButtonStyles,
    toFieldText,
} from "./InputColor.helpers";
import type { InputColorProps } from "./InputColor.types";

interface DecoratableProps {
    color?: string;
    size?: number;
}

const cloneDecorator = (node: ReactNode, color: string, size: number) => {
    if (!isValidElement<DecoratableProps>(node)) return node;

    return cloneElement(node, {
        color,
        size: node.props.size ?? size,
    });
};

const InputColor = forwardRef<TextInput, InputColorProps>(
    (
        {
            variant = "outlined",
            size = "md",
            color = "neutral",
            textColor = "primary",
            startDecorator,
            endDecorator,
            fullWidth = false,
            disabled = false,
            showColorPicker = true,
            defaultPickerOpen = false,
            onOpenPicker,
            showRandom = false,
            allowGradient = false,
            value: colorProp,
            defaultValue,
            onChange,
            onChangeResult,
            style,
            ...inputProps
        },
        ref,
    ) => {
        const labels = useUiLabels();
        const { inputRef, focusInput } = useInputRef(ref);
        const { theme } = useTheme();

        const decoratorColor = resolveTypographyStyles(theme, color, textColor)[
            "none"
        ].color as string;
        const mutedDecoratorColor = resolveTypographyStyles(
            theme,
            color,
            "muted",
        )["none"].color as string;
        const { fontSize = 16 } = resolveInputBaseSize(theme, size);

        const [pickerOpen, setPickerOpen] = useState(defaultPickerOpen);
        const isControlled = colorProp != null;
        const [internalValue, setInternalValue] = useState<ColorLike>(
            defaultValue ?? randomColor("hex"),
        );
        const currentValue = isControlled ? colorProp : internalValue;

        const {
            inputValue,
            color: validatedColor,
            handleChange,
            setColorDirectly,
        } = useColorInput(toFieldText(currentValue), 100, "hex", allowGradient);

        useEffect(() => {
            if (!isControlled) return;
            const fieldText = toFieldText(colorProp);
            if (colorLikeToHex(inputValue) === colorLikeToHex(fieldText))
                return;
            setColorDirectly(fieldText);
        }, [colorProp, isControlled]);

        const commitValue = (next: ColorLike) => {
            if (!isControlled) setInternalValue(next);
            if (!isValidGradient(next)) onChangeResult?.(handleColor(next));
            onChange?.(next);
        };

        const handlePickerChange = (next: ColorLike) => {
            setColorDirectly(toFieldText(next));
            commitValue(next);
        };

        const handleTextChange = (text: string) => {
            handleChange(text as ColorLike);
            const trimmed = text.trim() as ColorLike;
            if (allowGradient && isValidGradient(trimmed)) {
                commitValue(trimmed);
                return;
            }
            const hex = colorLikeToHex(trimmed);
            if (hex && isValidColorInput(trimmed)) commitValue(hex);
        };

        const handleRandomColor = () => {
            const next =
                allowGradient && isValidGradient(currentValue)
                    ? randomColor("linear-gradient")
                    : randomColor("hex");
            setColorDirectly(toFieldText(next));
            commitValue(next);
        };

        const swatchStyles = useMemo(
            () => resolveColorPickerButtonStyles(theme, validatedColor).solid,
            [theme, validatedColor],
        );
        const swatchSize = useMemo(
            () => resolveColorPickerButtonSize(theme, size),
            [theme, size],
        );

        const pickerPanel = (
            <Paper elevation={4} p={3} mt={2}>
                <ColorPicker
                    value={currentValue}
                    allowGradient={allowGradient}
                    onChange={handlePickerChange}
                />
            </Paper>
        );

        return (
            <>
                <InputRoot
                    color={color}
                    textColor={textColor}
                    variant={variant}
                    size={size}
                    fullWidth={fullWidth}
                    disabled={disabled}
                    style={style}
                    onPress={() => {
                        if (!disabled) focusInput();
                    }}
                >
                    {startDecorator ? (
                        <InputDecoratorWrapper position="start">
                            {cloneDecorator(
                                startDecorator,
                                decoratorColor,
                                fontSize,
                            )}
                        </InputDecoratorWrapper>
                    ) : null}

                    <InputDecoratorWrapper position="start">
                        {showColorPicker ? (
                            <Pressable
                                disabled={disabled}
                                onPress={() => {
                                    if (onOpenPicker) onOpenPicker();
                                    else setPickerOpen((open) => !open);
                                }}
                                style={[swatchSize, swatchStyles]}
                                accessibilityLabel={labels.openColorPicker}
                                accessibilityState={
                                    onOpenPicker
                                        ? undefined
                                        : { expanded: pickerOpen }
                                }
                            />
                        ) : (
                            <View style={[swatchSize, swatchStyles]} />
                        )}
                    </InputDecoratorWrapper>

                    <InputBase
                        ref={inputRef}
                        value={inputValue}
                        onChangeText={handleTextChange}
                        autoCapitalize="none"
                        autoCorrect={false}
                        size={size}
                        fullWidth={fullWidth}
                        disabled={disabled}
                        editable={!disabled}
                        {...inputProps}
                    />

                    <InputDecoratorWrapper position="end">
                        {showRandom ? (
                            <IconButton
                                variant="plain"
                                color="neutral"
                                size="sm"
                                padding={2}
                                disabled={disabled}
                                onPress={handleRandomColor}
                                accessibilityLabel={labels.randomColor}
                                accessibilityHint={labels.randomColorHint}
                            >
                                <DiceFiveIcon
                                    size={Math.min(14, fontSize)}
                                    color={mutedDecoratorColor}
                                />
                            </IconButton>
                        ) : null}
                        {cloneDecorator(endDecorator, decoratorColor, fontSize)}
                    </InputDecoratorWrapper>
                </InputRoot>

                {pickerOpen && showColorPicker && !disabled && !onOpenPicker
                    ? pickerPanel
                    : null}
            </>
        );
    },
);

InputColor.displayName = "InputColor";

export { InputColor };
