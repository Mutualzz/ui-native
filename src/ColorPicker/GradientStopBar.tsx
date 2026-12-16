import {
    createColor,
    hsvaToHex,
    sortGradientStops,
    type PickerGradientStop,
} from "@mutualzz/ui-core";
import { memo, useCallback, useEffect, useId, useMemo, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "../useTheme";
import { clampWorklet } from "./colorWorklets";
import { DragSurface } from "./DragSurface";

const STOP_SIZE = 26;
const BAR_HEIGHT = 32;
const DRAG_THRESHOLD_PX = 4;
const MIN_STOP_GAP_PERCENT = 1;

interface StopPoint {
    id: string;
    position: number;
}

interface GradientStopBarProps {
    stops: PickerGradientStop[];
    selectedId: string;
    stopLabel: string;
    onSelect: (id: string) => void;
    onMoveEnd: (id: string, position: number) => void;
}

interface StopKnobProps {
    stop: PickerGradientStop;
    index: number;
    selected: boolean;
    outline: string;
    stopLabel: string;
    trackWidth: SharedValue<number>;
    activeId: SharedValue<string>;
    activePosition: SharedValue<number>;
}

const StopKnob = memo(
    ({
        stop,
        index,
        selected,
        outline,
        stopLabel,
        trackWidth,
        activeId,
        activePosition,
    }: StopKnobProps) => {
        const stopId = stop.id;
        const stopPosition = stop.position;
        const hex = hsvaToHex(stop);

        const knobStyle = useAnimatedStyle(() => {
            "worklet";
            const position =
                activeId.value === stopId ? activePosition.value : stopPosition;
            return {
                transform: [
                    { translateX: (position / 100) * trackWidth.value },
                    { scale: selected ? 1.12 : 1 },
                ],
            };
        });

        return (
            <Animated.View
                pointerEvents="none"
                accessible
                accessibilityLabel={`${stopLabel} ${index + 1}, ${Math.round(stopPosition)}%`}
                accessibilityState={{ selected }}
                style={[
                    styles.stop,
                    {
                        backgroundColor: hex,
                        borderColor: selected
                            ? outline
                            : "rgba(255, 255, 255, 0.7)",
                        zIndex: selected ? 2 : 1,
                    },
                    knobStyle,
                ]}
            />
        );
    },
);

StopKnob.displayName = "StopKnob";

export const GradientStopBar = memo(
    ({
        stops,
        selectedId,
        stopLabel,
        onSelect,
        onMoveEnd,
    }: GradientStopBarProps) => {
        const { theme } = useTheme();
        const gradientId = useId().replace(/:/g, "");
        const [dragging, setDragging] = useState<StopPoint | null>(null);

        const trackWidth = useSharedValue(0);
        const stopPoints = useSharedValue<StopPoint[]>([]);
        const activeId = useSharedValue("");
        const activePosition = useSharedValue(0);
        const dragStartX = useSharedValue(0);
        const dragMoved = useSharedValue(false);

        useEffect(() => {
            stopPoints.value = sortGradientStops(stops).map((stop) => ({
                id: stop.id,
                position: stop.position,
            }));
            activeId.value = "";
        }, [stops, stopPoints, activeId]);

        const shownStops = useMemo(
            () =>
                dragging
                    ? stops.map((stop) =>
                          stop.id === dragging.id
                              ? { ...stop, position: dragging.position }
                              : stop,
                      )
                    : stops,
            [dragging, stops],
        );

        const showDrag = useCallback(
            (id: string, position: number) => setDragging({ id, position }),
            [],
        );

        const startDrag = useCallback(
            (pointX: number) => {
                "worklet";
                activeId.value = "";
                dragMoved.value = false;
                const width = trackWidth.value;
                const points = stopPoints.value;
                if (width <= 0 || points.length === 0) return;
                const trackX = pointX - STOP_SIZE / 2;
                let nearest = points[0];
                let nearestDistance = Number.POSITIVE_INFINITY;
                for (const point of points) {
                    const distance = Math.abs(
                        (point.position / 100) * width - trackX,
                    );
                    if (distance < nearestDistance) {
                        nearest = point;
                        nearestDistance = distance;
                    }
                }
                dragStartX.value = pointX;
                activePosition.value = nearest.position;
                activeId.value = nearest.id;
                runOnJS(onSelect)(nearest.id);
            },
            [
                activeId,
                activePosition,
                dragMoved,
                dragStartX,
                onSelect,
                stopPoints,
                trackWidth,
            ],
        );

        const moveDrag = useCallback(
            (pointX: number) => {
                "worklet";
                const width = trackWidth.value;
                const id = activeId.value;
                if (!id || width <= 0) return;
                if (
                    !dragMoved.value &&
                    Math.abs(pointX - dragStartX.value) < DRAG_THRESHOLD_PX
                )
                    return;
                dragMoved.value = true;
                const points = stopPoints.value;
                const index = points.findIndex((point) => point.id === id);
                const left = index > 0 ? points[index - 1] : null;
                const right =
                    index >= 0 && index < points.length - 1
                        ? points[index + 1]
                        : null;
                const min = left ? left.position + MIN_STOP_GAP_PERCENT : 0;
                const max = right ? right.position - MIN_STOP_GAP_PERCENT : 100;
                const desired = ((pointX - STOP_SIZE / 2) / width) * 100;
                const position = clampWorklet(
                    clampWorklet(desired, min, max),
                    0,
                    100,
                );
                activePosition.value = position;
                runOnJS(showDrag)(id, position);
            },
            [
                activeId,
                activePosition,
                dragMoved,
                dragStartX,
                showDrag,
                stopPoints,
                trackWidth,
            ],
        );

        const endDrag = useCallback(() => {
            const id = activeId.value;
            const moved = dragMoved.value;
            const position = activePosition.value;
            setDragging(null);
            if (id && moved) {
                onMoveEnd(id, position);
                return;
            }
            activeId.value = "";
        }, [activeId, activePosition, dragMoved, onMoveEnd]);

        const onLayout = (event: LayoutChangeEvent) => {
            trackWidth.value = event.nativeEvent.layout.width - STOP_SIZE;
        };

        return (
            <DragSurface
                onDragStart={startDrag}
                onDragMove={moveDrag}
                onDragEnd={endDrag}
                onLayout={onLayout}
                style={styles.bar}
            >
                <View style={styles.gradient}>
                    <Svg width="100%" height="100%">
                        <Defs>
                            <LinearGradient
                                id={gradientId}
                                x1="0"
                                y1="0"
                                x2="1"
                                y2="0"
                            >
                                {sortGradientStops(shownStops).map((stop) => (
                                    <Stop
                                        key={stop.id}
                                        offset={stop.position / 100}
                                        stopColor={hsvaToHex(stop)}
                                    />
                                ))}
                            </LinearGradient>
                        </Defs>
                        <Rect
                            width="100%"
                            height="100%"
                            fill={`url(#${gradientId})`}
                        />
                    </Svg>
                </View>

                {stops.map((stop, index) => {
                    const outline = createColor(hsvaToHex(stop)).isLight()
                        ? theme.colors.common.black
                        : theme.colors.common.white;

                    return (
                        <StopKnob
                            key={stop.id}
                            stop={stop}
                            index={index}
                            selected={stop.id === selectedId}
                            outline={String(outline)}
                            stopLabel={stopLabel}
                            trackWidth={trackWidth}
                            activeId={activeId}
                            activePosition={activePosition}
                        />
                    );
                })}
            </DragSurface>
        );
    },
);

GradientStopBar.displayName = "GradientStopBar";

const styles = StyleSheet.create({
    bar: {
        flex: 1,
        height: BAR_HEIGHT,
        justifyContent: "center",
    },
    gradient: {
        ...StyleSheet.absoluteFill,
        borderRadius: 8,
        overflow: "hidden",
    },
    stop: {
        position: "absolute",
        left: 0,
        top: (BAR_HEIGHT - STOP_SIZE) / 2,
        width: STOP_SIZE,
        height: STOP_SIZE,
        borderRadius: 7,
        borderWidth: 2,
        shadowColor: "#000000",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
});
