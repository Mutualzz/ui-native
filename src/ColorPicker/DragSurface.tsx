import { useMemo, useRef } from "react";
import { Platform, View, type ViewProps } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { useDragResponder } from "./useDragResponder";

export type DragPointHandler = (pointX: number, pointY: number) => void;

interface DragSurfaceProps extends ViewProps {
    onDragStart?: DragPointHandler;
    onDragMove: DragPointHandler;
    onDragEnd: () => void;
}

const NativeDragSurface = ({
    onDragStart,
    onDragMove,
    onDragEnd,
    ...viewProps
}: DragSurfaceProps) => {
    const onDragEndRef = useRef(onDragEnd);
    onDragEndRef.current = onDragEnd;

    const gesture = useMemo(() => {
        const finish = () => onDragEndRef.current();
        return Gesture.Pan()
            .minDistance(0)
            .shouldCancelWhenOutside(false)
            .onBegin((event) => {
                "worklet";
                onDragStart?.(event.x, event.y);
                onDragMove(event.x, event.y);
            })
            .onUpdate((event) => {
                "worklet";
                onDragMove(event.x, event.y);
            })
            .onFinalize(() => {
                "worklet";
                runOnJS(finish)();
            });
    }, [onDragStart, onDragMove]);

    return (
        <GestureDetector gesture={gesture}>
            <View {...viewProps} />
        </GestureDetector>
    );
};

const ResponderDragSurface = ({
    onDragStart,
    onDragMove,
    onDragEnd,
    ...viewProps
}: DragSurfaceProps) => {
    const responder = useDragResponder({
        onStart: onDragStart,
        onMove: onDragMove,
        onEnd: onDragEnd,
    });

    return <View {...responder.panHandlers} {...viewProps} />;
};

export const DragSurface =
    Platform.OS === "ios" ? NativeDragSurface : ResponderDragSurface;
