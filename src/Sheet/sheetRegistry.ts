import { createContext, type ReactNode, useSyncExternalStore } from "react";

let openSheetIds: number[] = [];
let presentedSheetIds: number[] = [];
let nextSheetId = 1;
const listeners = new Set<() => void>();

const notifyListeners = () => {
    for (const listener of listeners) listener();
};

const subscribeOpenSheets = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

export function createSheetId() {
    const sheetId = nextSheetId;
    nextSheetId += 1;
    return sheetId;
}

export function registerOpenSheet(sheetId: number) {
    openSheetIds = [...openSheetIds, sheetId];
    notifyListeners();
    return () => {
        openSheetIds = openSheetIds.filter((openId) => openId !== sheetId);
        notifyListeners();
    };
}

export function markSheetPresented(sheetId: number) {
    if (presentedSheetIds.includes(sheetId)) return;
    presentedSheetIds = [...presentedSheetIds, sheetId];
    notifyListeners();
}

export function markSheetExited(sheetId: number) {
    if (!presentedSheetIds.includes(sheetId)) return;
    presentedSheetIds = presentedSheetIds.filter(
        (presentedId) => presentedId !== sheetId,
    );
    notifyListeners();
}

export function hasPresentedSheets() {
    return presentedSheetIds.length > 0;
}

export function useHasPresentedSheets() {
    return useSyncExternalStore(subscribeOpenSheets, hasPresentedSheets);
}

export function hasOpenSheets() {
    return openSheetIds.length > 0;
}

export function useHasOpenSheets() {
    return useSyncExternalStore(subscribeOpenSheets, hasOpenSheets);
}

export function useIsTopSheet(sheetId: number) {
    return useSyncExternalStore(
        subscribeOpenSheets,
        () => openSheetIds[openSheetIds.length - 1] === sheetId,
    );
}

export const SheetOverlayContext = createContext<ReactNode>(null);
