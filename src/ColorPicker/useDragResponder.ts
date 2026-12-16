import { useMemo, useRef } from "react";
import { PanResponder, type GestureResponderEvent } from "react-native";
import { useGestureLock } from "../GestureLock/GestureLock";

interface DragHandlers {
    onStart?: (pointX: number, pointY: number) => void;
    onMove: (pointX: number, pointY: number, moved: boolean) => void;
    onEnd: () => void;
}

export const useDragResponder = (handlers: DragHandlers) => {
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;
    const startRef = useRef({ pointX: 0, pointY: 0 });
    const gestureLock = useGestureLock();
    const gestureLockRef = useRef(gestureLock);
    gestureLockRef.current = gestureLock;

    return useMemo(() => {
        const finish = () => {
            gestureLockRef.current?.(false);
            handlersRef.current.onEnd();
        };

        return PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onPanResponderTerminationRequest: () => false,
            onShouldBlockNativeResponder: () => true,
            onPanResponderGrant: (event: GestureResponderEvent) => {
                gestureLockRef.current?.(true);
                const { locationX, locationY } = event.nativeEvent;
                startRef.current = { pointX: locationX, pointY: locationY };
                handlersRef.current.onStart?.(locationX, locationY);
                handlersRef.current.onMove(locationX, locationY, false);
            },
            onPanResponderMove: (_event, gestureState) => {
                handlersRef.current.onMove(
                    startRef.current.pointX + gestureState.dx,
                    startRef.current.pointY + gestureState.dy,
                    true,
                );
            },
            onPanResponderRelease: finish,
            onPanResponderTerminate: finish,
        });
    }, []);
};
