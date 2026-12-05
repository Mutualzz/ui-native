import styled from "@emotion/native";
import { forwardRef } from "react";
import { Text, useWindowDimensions } from "react-native";

import {
    MAX_FONT_SCALE_MULTIPLIER,
    resolveTruncateLines,
} from "../utils/accessibility";
import { useNativeFontStyle } from "../NativeFont";
import { useTheme } from "../useTheme";
import { normalizeTypography } from "../utils/normalize";
import { resolveTypographyStyles } from "./Typography.helpers";
import type { TypographyProps } from "./Typography.types";

const TypographyBase = styled(Text)<TypographyProps>(
    ({
        theme,
        level = "body-md",
        color = "primary",
        textColor = "primary",
        variant = "none",
        weight,
    }) => ({
        ...normalizeTypography(theme.typography.levels[level]),
        ...resolveTypographyStyles(theme, color, textColor)[variant],
        ...(weight != null ? { fontWeight: weight } : {}),
    }),
);

const Typography = forwardRef<Text, TypographyProps>(
    (
        {
            truncate,
            numberOfLines,
            maxFontSizeMultiplier,
            allowFontScaling = true,
            style,
            ...props
        },
        ref,
    ) => {
        const { fontScale } = useWindowDimensions();
        const { theme } = useTheme();
        const levelWeight = normalizeTypography(
            theme.typography.levels[props.level ?? "body-md"],
        ).fontWeight;
        const fontStyle = useNativeFontStyle(
            style,
            props.weight ?? levelWeight,
        );

        return (
            <TypographyBase
                ref={ref}
                allowFontScaling={allowFontScaling}
                maxFontSizeMultiplier={
                    maxFontSizeMultiplier ?? MAX_FONT_SCALE_MULTIPLIER
                }
                numberOfLines={resolveTruncateLines(
                    truncate,
                    numberOfLines,
                    fontScale,
                )}
                {...props}
                style={fontStyle ? [style, fontStyle] : style}
            />
        );
    },
);

Typography.displayName = "Typography";

export { Typography };
