import { memo, useCallback, useId } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { clampWorklet, hsvToRgbString } from "./colorWorklets";
import { DragSurface } from "./DragSurface";

const THUMB_SIZE = 24;

interface SaturationSquareProps {
    hue: SharedValue<number>;
    saturation: SharedValue<number>;
    brightness: SharedValue<number>;
    accessibilityLabel: string;
    onCommit: () => void;
}

const SquareOverlay = memo(() => {
    const gradientId = useId().replace(/:/g, "");

    return (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
                <LinearGradient
                    id={`${gradientId}-white`}
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                >
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </LinearGradient>
                <LinearGradient
                    id={`${gradientId}-black`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                >
                    <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                    <Stop offset="1" stopColor="#000000" stopOpacity="1" />
                </LinearGradient>
            </Defs>
            <Rect
                width="100%"
                height="100%"
                fill={`url(#${gradientId}-white)`}
            />
            <Rect
                width="100%"
                height="100%"
                fill={`url(#${gradientId}-black)`}
            />
        </Svg>
    );
});

SquareOverlay.displayName = "SquareOverlay";

export const SaturationSquare = memo(
    ({
        hue,
        saturation,
        brightness,
        accessibilityLabel,
        onCommit,
    }: SaturationSquareProps) => {
        const width = useSharedValue(0);
        const height = useSharedValue(0);

        const moveThumb = useCallback(
            (pointX: number, pointY: number) => {
                "worklet";
                if (width.value <= 0 || height.value <= 0) return;
                saturation.value = clampWorklet(
                    (pointX / width.value) * 100,
                    0,
                    100,
                );
                brightness.value = clampWorklet(
                    100 - (pointY / height.value) * 100,
                    0,
                    100,
                );
            },
            [brightness, height, saturation, width],
        );

        const backgroundStyle = useAnimatedStyle(() => {
            "worklet";
            return {
                backgroundColor: hsvToRgbString(hue.value, 100, 100),
            };
        });

        const thumbStyle = useAnimatedStyle(() => {
            "worklet";
            return {
                backgroundColor: hsvToRgbString(
                    hue.value,
                    saturation.value,
                    brightness.value,
                ),
                transform: [
                    {
                        translateX:
                            (saturation.value / 100) * width.value -
                            THUMB_SIZE / 2,
                    },
                    {
                        translateY:
                            (1 - brightness.value / 100) * height.value -
                            THUMB_SIZE / 2,
                    },
                ],
            };
        });

        const onLayout = (event: LayoutChangeEvent) => {
            width.value = event.nativeEvent.layout.width;
            height.value = event.nativeEvent.layout.height;
        };

        return (
            <DragSurface
                onDragMove={moveThumb}
                onDragEnd={onCommit}
                onLayout={onLayout}
                accessible
                accessibilityLabel={accessibilityLabel}
                style={styles.square}
            >
                <View style={styles.surface}>
                    <Animated.View
                        style={[StyleSheet.absoluteFill, backgroundStyle]}
                    />
                    <SquareOverlay />
                </View>
                <Animated.View
                    pointerEvents="none"
                    style={[styles.thumb, thumbStyle]}
                />
            </DragSurface>
        );
    },
);

SaturationSquare.displayName = "SaturationSquare";

const styles = StyleSheet.create({
    square: {
        width: "100%",
        aspectRatio: 4 / 3,
    },
    surface: {
        ...StyleSheet.absoluteFill,
        borderRadius: 10,
        overflow: "hidden",
    },
    thumb: {
        position: "absolute",
        left: 0,
        top: 0,
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        borderRadius: THUMB_SIZE / 2,
        borderWidth: 2,
        borderColor: "#ffffff",
        shadowColor: "#000000",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
});
