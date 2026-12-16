import {
    BottomSheetModal,
    BottomSheetView,
    type BottomSheetModal as BottomSheetModalRef,
} from "@expo/ui/community/bottom-sheet";
import {
    GestureLockProvider,
    useGestureLockState,
} from "../GestureLock/GestureLock";
import { useTheme } from "../useTheme";
import {
    forwardRef,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { Platform, StyleSheet, type View as RNView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SheetProps } from "./Sheet.types";
import { SheetSurfaceFill, useSheetSurface } from "./SheetSurface";
import {
    createSheetId,
    markSheetExited,
    markSheetPresented,
    registerOpenSheet,
    SheetOverlayContext,
    useIsTopSheet,
} from "./sheetRegistry";

const PROGRAMMATIC_EXIT_MS = 50;
const DEFAULT_SCRIM_COLOR = "rgba(0,0,0,0.5)";

const SheetInner = forwardRef<RNView, SheetProps>(function SheetInner(
    {
        children,
        open,
        layout = "center",
        height,
        snapPoints: snapPointsProp,
        enableDynamicSizing: enableDynamicSizingProp,
        disableBackdropClick = false,
        showHandle = true,
        colorScheme,
        scrimColor = DEFAULT_SCRIM_COLOR,
        extendUnderHomeIndicator = false,
        transparent = false,
        onClose,
        onExited,
        style,
    },
    _ref,
) {
    const { theme } = useTheme();
    const sheetRef = useRef<BottomSheetModalRef>(null);
    const openRef = useRef(open);
    openRef.current = open;
    const onCloseRef = useRef(onClose);
    const onExitedRef = useRef(onExited);
    onCloseRef.current = onClose;
    onExitedRef.current = onExited;
    const presentedRef = useRef(false);
    const exitedRef = useRef(false);
    const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const presentPendingRef = useRef(false);
    const nativeActiveRef = useRef(false);
    const dismissedWhilePendingRef = useRef(false);
    const unmountedRef = useRef(false);
    const canClose = Boolean(onClose);
    const [sheetId] = useState(createSheetId);
    const isTopSheet = useIsTopSheet(sheetId);
    const sheetOverlay = useContext(SheetOverlayContext);
    const gestureLock = useGestureLockState();

    const fillSheet =
        snapPointsProp != null ||
        layout === "fullscreen" ||
        height != null ||
        enableDynamicSizingProp === false;

    const enableDynamicSizing = enableDynamicSizingProp ?? !fillSheet;
    const insets = useSafeAreaInsets();
    const homeIndicatorOverlap =
        extendUnderHomeIndicator && Platform.OS === "ios" && !fillSheet
            ? insets.bottom
            : 0;

    const { color: surfaceColor, gradient: gradientTheme } = useSheetSurface();
    const sheetColor = transparent ? "transparent" : surfaceColor;

    const snapPoints = useMemo(() => {
        if (snapPointsProp != null) return snapPointsProp;
        if (height != null) return [height];
        if (layout === "fullscreen") return ["92%"];
        return undefined;
    }, [height, layout, snapPointsProp]);

    useEffect(() => {
        if (!open) return;
        return registerOpenSheet(sheetId);
    }, [open, sheetId]);

    useEffect(() => {
        unmountedRef.current = false;
        return () => {
            unmountedRef.current = true;
            markSheetExited(sheetId);
            if (exitTimerRef.current) {
                clearTimeout(exitTimerRef.current);
                exitTimerRef.current = null;
            }
        };
    }, [sheetId]);

    const handleDismiss = useCallback(() => {
        if (unmountedRef.current) return;
        if (presentPendingRef.current) {
            dismissedWhilePendingRef.current = true;
            return;
        }
        if (exitedRef.current) return;
        exitedRef.current = true;
        presentedRef.current = false;
        nativeActiveRef.current = false;
        const stillWantOpen = openRef.current;

        if (stillWantOpen) {
            queueMicrotask(() => {
                onCloseRef.current?.();
            });
        }

        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(
            () => {
                exitTimerRef.current = null;
                markSheetExited(sheetId);
                onExitedRef.current?.();
            },
            stillWantOpen ? 0 : PROGRAMMATIC_EXIT_MS,
        );
    }, [sheetId]);

    useEffect(() => {
        if (open) {
            if (exitTimerRef.current) {
                clearTimeout(exitTimerRef.current);
                exitTimerRef.current = null;
            }
            exitedRef.current = false;
            presentedRef.current = true;
            presentPendingRef.current = true;
            dismissedWhilePendingRef.current = false;
            let markTimer: ReturnType<typeof setTimeout> | null = null;
            const frame = requestAnimationFrame(() => {
                presentPendingRef.current = false;
                dismissedWhilePendingRef.current = false;
                nativeActiveRef.current = true;
                sheetRef.current?.present();
                markTimer = setTimeout(() => {
                    markTimer = null;
                    if (unmountedRef.current || exitedRef.current) return;
                    markSheetPresented(sheetId);
                }, 0);
            });
            return () => {
                presentPendingRef.current = false;
                cancelAnimationFrame(frame);
                if (markTimer) clearTimeout(markTimer);
            };
        }

        if (dismissedWhilePendingRef.current) {
            dismissedWhilePendingRef.current = false;
            handleDismiss();
            return;
        }

        if (!presentedRef.current) return;

        if (!nativeActiveRef.current) {
            handleDismiss();
            return;
        }

        sheetRef.current?.dismiss();
    }, [open, handleDismiss, sheetId]);

    return (
        <BottomSheetModal
            ref={sheetRef}
            snapPoints={snapPoints}
            enableDynamicSizing={enableDynamicSizing}
            enablePanDownToClose={
                canClose && !disableBackdropClick && !gestureLock.locked
            }
            onDismiss={handleDismiss}
            handleComponent={showHandle ? undefined : null}
            backgroundStyle={{ backgroundColor: sheetColor }}
            colorScheme={colorScheme ?? theme.type}
            scrimColor={scrimColor}
        >
            <BottomSheetView
                style={[
                    styles.content,
                    fillSheet
                        ? { flex: 1, backgroundColor: sheetColor }
                        : { backgroundColor: sheetColor },
                    homeIndicatorOverlap > 0
                        ? { marginBottom: -homeIndicatorOverlap }
                        : null,
                    style,
                ]}
            >
                {gradientTheme && !transparent ? (
                    <SheetSurfaceFill withBase={false} />
                ) : null}
                <GestureLockProvider setLock={gestureLock.setLock}>
                    {children}
                </GestureLockProvider>
                {open && isTopSheet ? sheetOverlay : null}
            </BottomSheetView>
        </BottomSheetModal>
    );
});

export const Sheet = SheetInner;

const styles = StyleSheet.create({
    content: {
        width: "100%",
        overflow: "hidden",
    },
});
