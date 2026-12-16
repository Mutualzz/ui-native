import {
    addRecentColors,
    colorLikeToHex,
    createGradientStops,
    getThemeSwatches,
    gradientStopsToCss,
    hsvaToHex,
    insertGradientStop,
    isValidGradient,
    MAX_GRADIENT_STOPS,
    clampStopPosition,
    parseHexField,
    removeGradientStop,
    sortGradientStops,
    useRecentColors,
    type ColorLike,
    type ColorValueFormat,
    type Hex,
    type HsvaColor,
    type PickerGradientStop,
} from "@mutualzz/ui-core";
import { PlusIcon, XIcon } from "phosphor-react-native";
import {
    forwardRef,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import type { View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Button } from "../Button/Button";
import { IconButton } from "../IconButton/IconButton";
import { Slider } from "../Slider/Slider";
import { Stack } from "../Stack/Stack";
import { useUiLabels } from "../UiLabels/UiLabels";
import { useTheme } from "../useTheme";
import { ColorPickerFields, NumberField } from "./ColorPickerFields";
import type { ColorPickerProps } from "./ColorPicker.types";
import { ColorSwatchRow } from "./ColorSwatchRow";
import { GradientStopBar } from "./GradientStopBar";
import { HueBar } from "./HueBar";
import { SaturationSquare } from "./SaturationSquare";

type PickerMode = "solid" | "gradient";

interface PickerState {
    mode: PickerMode;
    stops: PickerGradientStop[];
    angle: number;
    selectedId: string;
}

const isGradientValue = (value?: ColorLike) =>
    typeof value === "string" && isValidGradient(value);

const stateFromValue = (
    value: ColorLike | undefined,
    allowGradient: boolean,
    existingIds: string[] = [],
    previousSelectedId?: string,
): PickerState => {
    const parsed = createGradientStops(value, existingIds);
    const gradient =
        allowGradient && isGradientValue(value) && parsed.stops.length > 1;
    const stops = gradient ? parsed.stops : parsed.stops.slice(0, 1);
    const selectedId =
        previousSelectedId &&
        stops.some((stop) => stop.id === previousSelectedId)
            ? previousSelectedId
            : (stops[0]?.id ?? "");

    return {
        mode: gradient ? "gradient" : "solid",
        stops,
        angle: parsed.angle,
        selectedId,
    };
};

const buildValue = (state: PickerState): ColorLike =>
    state.mode === "gradient" && state.stops.length > 1
        ? gradientStopsToCss(state.angle, state.stops)
        : hsvaToHex(state.stops[0]);

export const ColorPicker = forwardRef<View, ColorPickerProps>(
    ({ value, onChange, allowGradient = false }, ref) => {
        const labels = useUiLabels();
        const { theme } = useTheme();
        const recentColors = useRecentColors();

        const [state, setState] = useState<PickerState>(() =>
            stateFromValue(value, allowGradient),
        );
        const [format, setFormat] = useState<ColorValueFormat>("hex");
        const [draftAngle, setDraftAngle] = useState<number | null>(null);

        const stateRef = useRef(state);
        stateRef.current = state;
        const onChangeRef = useRef(onChange);
        onChangeRef.current = onChange;
        const lastEmittedRef = useRef<ColorLike | undefined>(value);
        const changedRef = useRef(false);
        const savedGradientRef = useRef<PickerGradientStop[] | null>(null);

        const selected =
            state.stops.find((stop) => stop.id === state.selectedId) ??
            state.stops[0];

        const hue = useSharedValue(selected?.h ?? 0);
        const saturation = useSharedValue(selected?.s ?? 0);
        const brightness = useSharedValue(selected?.v ?? 0);

        useEffect(() => {
            if (!selected) return;
            hue.value = selected.h;
            saturation.value = selected.s;
            brightness.value = selected.v;
        }, [selected?.id, selected?.h, selected?.s, selected?.v]);

        const commit = useCallback((next: PickerState) => {
            stateRef.current = next;
            setState(next);
            const nextValue = buildValue(next);
            if (nextValue === lastEmittedRef.current) return;
            lastEmittedRef.current = nextValue;
            changedRef.current = true;
            onChangeRef.current?.(nextValue);
        }, []);

        const setSelectedColor = useCallback(
            (hsva: HsvaColor) => {
                const current = stateRef.current;
                const targetId =
                    current.stops.find((stop) => stop.id === current.selectedId)
                        ?.id ?? current.stops[0]?.id;
                commit({
                    ...current,
                    stops: current.stops.map((stop) =>
                        stop.id === targetId
                            ? {
                                  ...stop,
                                  h: hsva.h,
                                  s: hsva.s,
                                  v: hsva.v,
                                  alpha: 1,
                              }
                            : stop,
                    ),
                });
            },
            [commit],
        );

        const commitFromGesture = useCallback(() => {
            setSelectedColor({
                h: hue.value,
                s: saturation.value,
                v: brightness.value,
                alpha: 1,
            });
        }, [brightness, hue, saturation, setSelectedColor]);

        useEffect(() => {
            return () => {
                if (!changedRef.current) return;
                const current = stateRef.current;
                addRecentColors(
                    current.mode === "gradient"
                        ? current.stops
                        : current.stops.slice(0, 1),
                );
            };
        }, []);

        useEffect(() => {
            if (value === lastEmittedRef.current) return;
            lastEmittedRef.current = value;
            if (value == null) return;

            const current = stateRef.current;
            if (
                !(allowGradient && isGradientValue(value)) &&
                current.mode === "solid" &&
                colorLikeToHex(value) === hsvaToHex(current.stops[0])
            )
                return;

            const next = stateFromValue(
                value,
                allowGradient,
                current.stops.map((stop) => stop.id),
                current.selectedId,
            );
            stateRef.current = next;
            setState(next);
        }, [value, allowGradient]);

        const selectStop = useCallback((id: string) => {
            const current = stateRef.current;
            if (current.selectedId === id) return;
            const next = { ...current, selectedId: id };
            stateRef.current = next;
            setState(next);
        }, []);

        const finishStopMove = useCallback(
            (id: string, position: number) => {
                const current = stateRef.current;
                const nextPosition = clampStopPosition(
                    current.stops,
                    id,
                    position,
                );
                commit({
                    ...current,
                    stops: sortGradientStops(
                        current.stops.map((stop) =>
                            stop.id === id
                                ? { ...stop, position: nextPosition }
                                : stop,
                        ),
                    ),
                });
            },
            [commit],
        );

        const switchMode = (mode: PickerMode) => {
            const current = stateRef.current;
            if (mode === current.mode || !selected) return;

            if (mode === "solid") {
                savedGradientRef.current = current.stops;
                commit({
                    ...current,
                    mode: "solid",
                    stops: [{ ...selected, position: 0 }],
                    selectedId: selected.id,
                });
                return;
            }

            const solid = current.stops[0];
            const saved = savedGradientRef.current;
            if (saved && saved.length > 1) {
                commit({
                    ...current,
                    mode: "gradient",
                    stops: saved.map((stop) =>
                        stop.id === solid.id
                            ? { ...solid, position: stop.position }
                            : stop,
                    ),
                    selectedId: solid.id,
                });
                return;
            }

            const inserted = insertGradientStop(
                [{ ...solid, position: 0 }],
                solid.id,
            );
            if (!inserted) return;
            commit({
                ...current,
                mode: "gradient",
                stops: inserted.stops,
                selectedId: inserted.addedId,
            });
        };

        const addStop = () => {
            const current = stateRef.current;
            const inserted = insertGradientStop(
                current.stops,
                current.selectedId,
            );
            if (!inserted) return;
            commit({
                ...current,
                stops: inserted.stops,
                selectedId: inserted.addedId,
            });
        };

        const removeStop = () => {
            const current = stateRef.current;
            const removed = removeGradientStop(
                current.stops,
                current.selectedId,
            );
            if (!removed) return;
            if (removed.stops.length === 1) {
                savedGradientRef.current = null;
                commit({
                    ...current,
                    mode: "solid",
                    stops: [{ ...removed.stops[0], position: 0 }],
                    selectedId: removed.selectedId,
                });
                return;
            }
            commit({
                ...current,
                stops: removed.stops,
                selectedId: removed.selectedId,
            });
        };

        const pickHex = useCallback(
            (hex: Hex) => {
                const parsed = parseHexField(hex);
                if (parsed) setSelectedColor(parsed);
            },
            [setSelectedColor],
        );

        const themeSwatches = useMemo(
            () =>
                getThemeSwatches(theme).map((swatch) => ({
                    key: swatch.key,
                    hex: swatch.hex,
                })),
            [theme],
        );
        const recentSwatches = useMemo(
            () => recentColors.map((hex) => ({ key: hex, hex })),
            [recentColors],
        );

        if (!selected) return null;

        const selectedHex = hsvaToHex(selected);
        const isGradient = state.mode === "gradient" && state.stops.length > 1;
        const angle = draftAngle ?? state.angle;

        return (
            <Stack ref={ref} direction="column" spacing={3}>
                {allowGradient ? (
                    <Stack direction="row" spacing={1.5}>
                        {(["solid", "gradient"] as const).map((option) => (
                            <Button
                                key={option}
                                size="sm"
                                variant={
                                    state.mode === option ? "solid" : "soft"
                                }
                                color={
                                    state.mode === option
                                        ? "primary"
                                        : "neutral"
                                }
                                accessibilityState={{
                                    selected: state.mode === option,
                                }}
                                onPress={() => switchMode(option)}
                                expand
                            >
                                {option === "solid"
                                    ? labels.colorSolid
                                    : labels.colorGradient}
                            </Button>
                        ))}
                    </Stack>
                ) : null}

                {isGradient ? (
                    <Stack direction="row" spacing={2} alignItems="center">
                        <GradientStopBar
                            stops={state.stops}
                            selectedId={selected.id}
                            stopLabel={labels.colorStop}
                            onSelect={selectStop}
                            onMoveEnd={finishStopMove}
                        />
                        <IconButton
                            size="sm"
                            variant="soft"
                            color="primary"
                            accessibilityLabel={labels.addColorStop}
                            disabled={state.stops.length >= MAX_GRADIENT_STOPS}
                            onPress={addStop}
                        >
                            <PlusIcon size={16} weight="bold" />
                        </IconButton>
                        <IconButton
                            size="sm"
                            variant="soft"
                            color="danger"
                            accessibilityLabel={labels.removeColorStop}
                            onPress={removeStop}
                        >
                            <XIcon size={16} weight="bold" />
                        </IconButton>
                    </Stack>
                ) : null}

                <SaturationSquare
                    hue={hue}
                    saturation={saturation}
                    brightness={brightness}
                    accessibilityLabel={labels.saturation}
                    onCommit={commitFromGesture}
                />

                <HueBar
                    hue={hue}
                    accessibilityLabel={labels.hue}
                    onCommit={commitFromGesture}
                />

                <ColorPickerFields
                    hsva={selected}
                    format={format}
                    formatLabel={labels.changeColorFormat}
                    onFormatChange={setFormat}
                    onChange={setSelectedColor}
                />

                {isGradient ? (
                    <Stack direction="column" spacing={2}>
                        <Stack direction="row" spacing={2}>
                            <NumberField
                                value={selected.position}
                                max={100}
                                label={labels.stopPosition}
                                accessibilityLabel={labels.stopPosition}
                                onCommit={(next) =>
                                    finishStopMove(selected.id, next)
                                }
                            />
                            <NumberField
                                value={angle}
                                max={360}
                                label={labels.gradientAngle}
                                accessibilityLabel={labels.gradientAngle}
                                onCommit={(next) =>
                                    commit({
                                        ...stateRef.current,
                                        angle: next % 360,
                                    })
                                }
                            />
                        </Stack>
                        <Slider
                            min={0}
                            max={360}
                            step={1}
                            value={angle}
                            accessibilityLabel={labels.gradientAngle}
                            onChange={(next) =>
                                setDraftAngle(
                                    Array.isArray(next) ? next[0] : next,
                                )
                            }
                            onChangeCommitted={(next) => {
                                setDraftAngle(null);
                                commit({
                                    ...stateRef.current,
                                    angle: Array.isArray(next) ? next[0] : next,
                                });
                            }}
                        />
                    </Stack>
                ) : null}

                <ColorSwatchRow
                    label={labels.themeColors}
                    colors={themeSwatches}
                    selectedHex={selectedHex}
                    onPick={pickHex}
                />

                <ColorSwatchRow
                    label={labels.recentColors}
                    colors={recentSwatches}
                    selectedHex={selectedHex}
                    onPick={pickHex}
                />
            </Stack>
        );
    },
);

ColorPicker.displayName = "ColorPicker";
