import { createColor, type Hex } from "@mutualzz/ui-core";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Stack } from "../Stack/Stack";
import { Typography } from "../Typography/Typography";
import { useTheme } from "../useTheme";

const SWATCH_SIZE = 28;
const LABEL_WIDTH = 56;

interface ColorSwatchRowProps {
    label: string;
    colors: { key: string; hex: Hex }[];
    selectedHex: Hex;
    onPick: (hex: Hex) => void;
}

export const ColorSwatchRow = memo(
    ({ label, colors, selectedHex, onPick }: ColorSwatchRowProps) => {
        const { theme } = useTheme();
        if (colors.length === 0) return null;

        const borderColor = createColor(theme.colors.neutral)
            .alpha(0.35)
            .string();

        return (
            <Stack direction="row" spacing={2} alignItems="flex-start">
                <View style={styles.label}>
                    <Typography level="label-sm" textColor="muted">
                        {label}
                    </Typography>
                </View>
                <Stack
                    direction="row"
                    spacing={2}
                    style={{ flex: 1, flexWrap: "wrap" }}
                >
                    {colors.map((color) => {
                        const selected =
                            color.hex.toLowerCase() ===
                            selectedHex.toLowerCase();
                        return (
                            <Pressable
                                key={color.key}
                                accessibilityRole="button"
                                accessibilityLabel={color.hex}
                                accessibilityState={{ selected }}
                                onPress={() => onPick(color.hex)}
                                hitSlop={4}
                                style={({ pressed }) => [
                                    styles.swatch,
                                    {
                                        backgroundColor: color.hex,
                                        borderColor: selected
                                            ? String(theme.colors.primary)
                                            : borderColor,
                                        borderWidth: selected ? 2 : 1,
                                        transform: [
                                            { scale: pressed ? 0.9 : 1 },
                                        ],
                                    },
                                ]}
                            />
                        );
                    })}
                </Stack>
            </Stack>
        );
    },
);

ColorSwatchRow.displayName = "ColorSwatchRow";

const styles = StyleSheet.create({
    label: {
        width: LABEL_WIDTH,
        height: SWATCH_SIZE,
        justifyContent: "center",
    },
    swatch: {
        width: SWATCH_SIZE,
        height: SWATCH_SIZE,
        borderRadius: SWATCH_SIZE / 2,
    },
});
