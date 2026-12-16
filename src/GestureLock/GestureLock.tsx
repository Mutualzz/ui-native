import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

export type GestureLockSetter = (locked: boolean) => void;

const GestureLockContext = createContext<GestureLockSetter | null>(null);

export const useGestureLock = () => useContext(GestureLockContext);

export const useGestureLockState = () => {
    const parentLock = useContext(GestureLockContext);
    const parentRef = useRef(parentLock);
    parentRef.current = parentLock;
    const [locked, setLocked] = useState(false);

    const setLock = useCallback<GestureLockSetter>((next) => {
        setLocked(next);
        parentRef.current?.(next);
    }, []);

    return useMemo(() => ({ locked, setLock }), [locked, setLock]);
};

export const GestureLockProvider = ({
    setLock,
    children,
}: {
    setLock: GestureLockSetter;
    children?: ReactNode;
}) => (
    <GestureLockContext.Provider value={setLock}>
        {children}
    </GestureLockContext.Provider>
);
