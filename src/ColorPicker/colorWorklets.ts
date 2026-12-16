export const hsvToRgbString = (
    hue: number,
    saturation: number,
    brightness: number,
) => {
    "worklet";
    const saturationRatio = saturation / 100;
    const brightnessRatio = brightness / 100;
    const channel = (offset: number) => {
        const sector = (offset + hue / 60) % 6;
        return (
            brightnessRatio -
            brightnessRatio *
                saturationRatio *
                Math.max(0, Math.min(sector, 4 - sector, 1))
        );
    };
    return `rgb(${Math.round(channel(5) * 255)}, ${Math.round(channel(3) * 255)}, ${Math.round(channel(1) * 255)})`;
};

export const clampWorklet = (value: number, min: number, max: number) => {
    "worklet";
    return Math.min(max, Math.max(min, value));
};
