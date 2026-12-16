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

const BAR_HEIGHT = 16;
const THUMB_SIZE = 26;
const HUE_STOPS = [
    "#ff0000",
    "#ffff00",
    "#00ff00",
    "#00ffff",
    "#0000ff",
    "#ff00ff",
    "#ff0000",
];

interface HueBarProps {
    hue: SharedValue<number>;
    accessibilityLabel: string;
    onCommit: () => void;
}

const HueTrack = memo(() => {
    const gradientId = useId().replace(/:/g, "");

    return (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                    {HUE_STOPS.map((color, index) => (
                        <Stop
                            key={`${color}-${index}`}
                            offset={index / (HUE_STOPS.length - 1)}
                            stopColor={color}
                        />
                    ))}
                </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
    );
});

HueTrack.displayName = "HueTrack";

export const HueBar = memo(
    ({ hue, accessibilityLabel, onCommit }: HueBarProps) => {
        const width = useSharedValue(0);

        const moveThumb = useCallback(
            (pointX: number) => {
                "worklet";
                if (width.value <= 0) return;
                hue.value = clampWorklet(
                    (pointX / width.value) * 360,
                    0,
                    359.9,
                );
            },
            [hue, width],
        );

        const thumbStyle = useAnimatedStyle(() => {
            "worklet";
            return {
                backgroundColor: hsvToRgbString(hue.value, 100, 100),
                transform: [
                    {
                        translateX:
                            (hue.value / 360) * width.value - THUMB_SIZE / 2,
                    },
                ],
            };
        });

        const onLayout = (event: LayoutChangeEvent) => {
            width.value = event.nativeEvent.layout.width;
        };

        return (
            <DragSurface
                onDragMove={moveThumb}
                onDragEnd={onCommit}
                onLayout={onLayout}
                accessible
                accessibilityLabel={accessibilityLabel}
                style={styles.container}
            >
                <View style={styles.track}>
                    <HueTrack />
                </View>
                <Animated.View
                    pointerEvents="none"
                    style={[styles.thumb, thumbStyle]}
                />
            </DragSurface>
        );
    },
);

HueBar.displayName = "HueBar";

const styles = StyleSheet.create({
    container: {
        flex: 1,
        height: THUMB_SIZE,
        justifyContent: "center",
    },
    track: {
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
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
