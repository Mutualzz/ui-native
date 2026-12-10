import type { ThemeType } from "@mutualzz/ui-core";
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

export interface SheetProps {
    open: boolean;
    children?: ReactNode;
    layout?: "center" | "fullscreen";
    height?: number;
    snapPoints?: (string | number)[];
    enableDynamicSizing?: boolean;
    disableBackdropClick?: boolean;
    showHandle?: boolean;
    colorScheme?: ThemeType;
    scrimColor?: string;
    extendUnderHomeIndicator?: boolean;
    transparent?: boolean;
    onClose?: () => void;
    onExited?: () => void;
    style?: StyleProp<ViewStyle>;
}
