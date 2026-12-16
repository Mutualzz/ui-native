import { createContext, type ReactNode, useContext, useMemo } from "react";

export interface UiLabels {
    increment: string;
    decrement: string;
    showPassword: string;
    openColorPicker: string;
    randomColor: string;
    randomColorHint: string;
    removeColorStop: string;
    previousMonth: string;
    nextMonth: string;
    hours: string;
    minutes: string;
    dayPeriod: string;
    colorSolid: string;
    colorGradient: string;
    colorStop: string;
    addColorStop: string;
    stopPosition: string;
    gradientAngle: string;
    themeColors: string;
    recentColors: string;
    hue: string;
    saturation: string;
    changeColorFormat: string;
}

export const defaultUiLabels: UiLabels = {
    increment: "Increment",
    decrement: "Decrement",
    showPassword: "Show password",
    openColorPicker: "Open color picker",
    randomColor: "Random color",
    randomColorHint: "Picks a random color",
    removeColorStop: "Remove Color",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    hours: "Hours",
    minutes: "Minutes",
    dayPeriod: "AM/PM",
    colorSolid: "Solid",
    colorGradient: "Gradient",
    colorStop: "Color Stop",
    addColorStop: "Add Color",
    stopPosition: "Position",
    gradientAngle: "Angle",
    themeColors: "Theme",
    recentColors: "Recent",
    hue: "Hue",
    saturation: "Saturation and Brightness",
    changeColorFormat: "Change Format",
};

const UiLabelsContext = createContext<UiLabels>(defaultUiLabels);
const UiLocaleContext = createContext<string | undefined>(undefined);

export const UiLabelsProvider = ({
    labels,
    locale,
    children,
}: {
    labels: Partial<UiLabels>;
    locale?: string;
    children: ReactNode;
}) => {
    const mergedLabels = useMemo(
        () => ({ ...defaultUiLabels, ...labels }),
        [labels],
    );

    return (
        <UiLabelsContext.Provider value={mergedLabels}>
            <UiLocaleContext.Provider value={locale}>
                {children}
            </UiLocaleContext.Provider>
        </UiLabelsContext.Provider>
    );
};

export const useUiLabels = () => useContext(UiLabelsContext);

export const useUiLocale = () => useContext(UiLocaleContext);
