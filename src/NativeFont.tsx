import { createContext, forwardRef, useContext } from "react";
import {
    StyleSheet,
    Text,
    type StyleProp,
    type TextProps,
    type TextStyle,
} from "react-native";

export type NativeFontResolver = (
    fontWeight: TextStyle["fontWeight"],
) => TextStyle | null;

export const NativeFontContext = createContext<NativeFontResolver | null>(null);

export const NativeFontProvider = NativeFontContext.Provider;

export const useNativeFontResolver = () => useContext(NativeFontContext);

export const resolveNativeFontStyle = (
    resolver: NativeFontResolver | null,
    style: StyleProp<TextStyle>,
    fallbackWeight?: TextStyle["fontWeight"],
): TextStyle | null => {
    if (!resolver) return null;
    const flattened = StyleSheet.flatten(style) ?? {};
    if (flattened.fontFamily) return null;
    return resolver(flattened.fontWeight ?? fallbackWeight);
};

export const useNativeFontStyle = (
    style: StyleProp<TextStyle>,
    fallbackWeight?: TextStyle["fontWeight"],
) => resolveNativeFontStyle(useNativeFontResolver(), style, fallbackWeight);

export const FontText = forwardRef<Text, TextProps>(
    ({ style, ...props }, ref) => {
        const fontStyle = useNativeFontStyle(style);
        return (
            <Text
                ref={ref}
                {...props}
                style={fontStyle ? [style, fontStyle] : style}
            />
        );
    },
);

FontText.displayName = "FontText";
