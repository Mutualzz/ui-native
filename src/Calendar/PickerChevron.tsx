import Svg, { Polyline } from "react-native-svg";

export type PickerChevronDirection = "left" | "right" | "up" | "down";

interface PickerChevronProps {
    direction: PickerChevronDirection;
    color?: string;
    size?: number;
}

const chevronPoints: Record<PickerChevronDirection, string> = {
    left: "15 18 9 12 15 6",
    right: "9 6 15 12 9 18",
    up: "18 15 12 9 6 15",
    down: "6 9 12 15 18 9",
};

export const PickerChevron = ({
    direction,
    color = "currentColor",
    size = 16,
}: PickerChevronProps) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
        <Polyline
            points={chevronPoints[direction]}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);
