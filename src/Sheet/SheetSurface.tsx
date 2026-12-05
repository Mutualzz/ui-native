import {
    dynamicElevation,
    isGradientTheme,
    resolveOpaqueSurfaceBase,
} from "@mutualzz/ui-core";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Paper } from "../Paper/Paper";
import { useTheme } from "../useTheme";

export const SHEET_ELEVATION = 2;

export function useSheetSurface() {
    const { theme } = useTheme();
    const gradient = isGradientTheme(theme);
    const color = useMemo(() => {
        const elevatedSurface = dynamicElevation(
            theme.colors.surface,
            SHEET_ELEVATION,
        );
        return String(
            gradient
                ? resolveOpaqueSurfaceBase(theme, elevatedSurface)
                : elevatedSurface,
        );
    }, [gradient, theme]);

    return { color, gradient };
}

export function SheetSurfaceFill({ withBase = true }: { withBase?: boolean }) {
    const { color, gradient } = useSheetSurface();

    return (
        <View
            pointerEvents="none"
            style={[
                StyleSheet.absoluteFill,
                withBase ? { backgroundColor: color } : null,
            ]}
        >
            {gradient ? (
                <Paper
                    variant="elevation"
                    elevation={SHEET_ELEVATION}
                    surfaceRole="modal"
                    pointerEvents="none"
                    style={StyleSheet.absoluteFill}
                />
            ) : null}
        </View>
    );
}
