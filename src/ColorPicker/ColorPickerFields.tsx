import {
    channelsToHsva,
    colorChannelMax,
    COLOR_VALUE_FORMATS,
    hsvaToFieldValues,
    parseHexField,
    type ColorValueFormat,
    type HsvaColor,
} from "@mutualzz/ui-core";
import { memo, useEffect, useState, type ReactNode } from "react";
import { Button } from "../Button/Button";
import { InputDefault } from "../InputDefault/InputDefault";
import { Stack } from "../Stack/Stack";
import { Typography } from "../Typography/Typography";

const FORMAT_BUTTON_WIDTH = 56;

const CHANNEL_LABELS: Record<
    Exclude<ColorValueFormat, "hex">,
    [string, string, string]
> = {
    rgb: ["R", "G", "B"],
    hsl: ["H", "S", "L"],
};

interface CommitFieldProps {
    value: string;
    label: ReactNode;
    accessibilityLabel: string;
    numeric?: boolean;
    maxLength?: number;
    parse: (text: string) => void;
}

const CommitField = ({
    value,
    label,
    accessibilityLabel,
    numeric = false,
    maxLength,
    parse,
}: CommitFieldProps) => {
    const [text, setText] = useState(value);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        if (!focused) setText(value);
    }, [value, focused]);

    return (
        <InputDefault
            size="sm"
            fullWidth
            value={text}
            maxLength={maxLength}
            keyboardType={numeric ? "number-pad" : "default"}
            autoCapitalize={numeric ? "none" : "characters"}
            autoCorrect={false}
            accessibilityLabel={accessibilityLabel}
            startDecorator={
                <Typography level="body-xs" textColor="muted">
                    {label}
                </Typography>
            }
            onFocus={() => setFocused(true)}
            onBlur={() => {
                setFocused(false);
                setText(value);
            }}
            onChangeText={(next: string) => {
                setText(next);
                parse(next);
            }}
            style={{ flex: 1, minWidth: 0 }}
        />
    );
};

interface NumberFieldProps {
    value: number;
    max: number;
    label: ReactNode;
    accessibilityLabel: string;
    onCommit: (value: number) => void;
}

export const NumberField = ({
    value,
    max,
    label,
    accessibilityLabel,
    onCommit,
}: NumberFieldProps) => (
    <CommitField
        value={String(Math.round(value))}
        label={label}
        accessibilityLabel={accessibilityLabel}
        numeric
        maxLength={String(max).length}
        parse={(text) => {
            if (!/^\d+$/.test(text)) return;
            onCommit(Math.min(max, Number(text)));
        }}
    />
);

interface ColorPickerFieldsProps {
    hsva: HsvaColor;
    format: ColorValueFormat;
    formatLabel: string;
    onFormatChange: (format: ColorValueFormat) => void;
    onChange: (hsva: HsvaColor) => void;
}

export const ColorPickerFields = memo(
    ({
        hsva,
        format,
        formatLabel,
        onFormatChange,
        onChange,
    }: ColorPickerFieldsProps) => {
        const values = hsvaToFieldValues(hsva);

        return (
            <Stack direction="row" spacing={2} alignItems="center">
                <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    accessibilityLabel={`${formatLabel}: ${format.toUpperCase()}`}
                    onPress={() =>
                        onFormatChange(
                            COLOR_VALUE_FORMATS[
                                (COLOR_VALUE_FORMATS.indexOf(format) + 1) %
                                    COLOR_VALUE_FORMATS.length
                            ],
                        )
                    }
                    style={{ minWidth: FORMAT_BUTTON_WIDTH, flexShrink: 0 }}
                >
                    {format.toUpperCase()}
                </Button>

                {format === "hex" ? (
                    <CommitField
                        value={values.hex}
                        label="#"
                        accessibilityLabel="Hex"
                        maxLength={7}
                        parse={(text) => {
                            const parsed = parseHexField(text);
                            if (!parsed) return;
                            onChange({
                                ...parsed,
                                h: parsed.s === 0 ? hsva.h : parsed.h,
                            });
                        }}
                    />
                ) : (
                    <Stack
                        direction="row"
                        spacing={1.5}
                        style={{ flex: 1, minWidth: 0 }}
                    >
                        {CHANNEL_LABELS[format].map((label, index) => {
                            const channel = index as 0 | 1 | 2;
                            return (
                                <NumberField
                                    key={`${format}-${label}`}
                                    value={values[format][channel]}
                                    max={colorChannelMax(format, channel)}
                                    label={label}
                                    accessibilityLabel={label}
                                    onCommit={(next) => {
                                        const channels = [
                                            ...values[format],
                                        ] as [number, number, number];
                                        channels[channel] = next;
                                        onChange(
                                            channelsToHsva(
                                                format,
                                                channels,
                                                hsva.h,
                                            ),
                                        );
                                    }}
                                />
                            );
                        })}
                    </Stack>
                )}
            </Stack>
        );
    },
);

ColorPickerFields.displayName = "ColorPickerFields";
