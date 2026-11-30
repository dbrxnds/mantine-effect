/**
 * Indicator — Mantine `Indicator` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Indicator`. Same DOM
 * (`root > [indicator] children`), classes, data attributes and CSS
 * variables. Returns the root builder: `.children(...)` lands after the
 * indicator, as Mantine's `children`.
 *
 *   Indicator(h, { label: "3", size: 16, color: "red" }).children(Avatar(h, { name: "Jane Doe" }))
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import { IndicatorClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"

export type IndicatorPosition =
  | "bottom-end"
  | "bottom-start"
  | "top-end"
  | "top-start"
  | "bottom-center"
  | "top-center"
  | "middle-center"
  | "middle-end"
  | "middle-start"

export type IndicatorSelector = "root" | "indicator"

export interface IndicatorOptions<Msg> extends BoxProps, StylesApiProps<IndicatorSelector>, ThemeProps {
  /** Defaults to `"top-end"`. */
  readonly position?: IndicatorPosition | undefined
  /** Distance from the edge, in px or any CSS length. Defaults to 0. */
  readonly offset?: number | string | undefined
  /** `display: inline-block` root. */
  readonly inline?: boolean | undefined
  /** Indicator size in px or any CSS length. */
  readonly size?: number | string | undefined
  /** Content of the indicator. A number above `maxValue` shows as `${maxValue}+`. */
  readonly label?: View.Input<Msg> | number | undefined
  /** Largest number `label` shows as is. */
  readonly maxValue?: number | undefined
  /** Shows the indicator when `label` is `0` or `"0"`. Defaults to `true`. */
  readonly showZero?: boolean | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly withBorder?: boolean | undefined
  /** Hides the indicator. */
  readonly disabled?: boolean | undefined
  /** A pulsing animation. */
  readonly processing?: boolean | undefined
  readonly zIndex?: number | string | undefined
  readonly autoContrast?: boolean | undefined
}

const defaultProps: Partial<IndicatorOptions<unknown>> = { position: "top-end", offset: 0, showZero: true }

/** Mantine's `getPositionVariables`. */
export const getPositionVariables = (_position: IndicatorPosition = "top-end", offset: number | string = 0) => {
  const variables: Record<`--${string}`, string | undefined> = {
    "--indicator-top": undefined,
    "--indicator-bottom": undefined,
    "--indicator-left": undefined,
    "--indicator-right": undefined,
    "--indicator-translate-x": undefined,
    "--indicator-translate-y": undefined
  }
  const _offset = rem(offset)
  const [position, placement] = _position.split("-")
  if (position === "top") {
    variables["--indicator-top"] = _offset
    variables["--indicator-translate-y"] = "-50%"
  }
  if (position === "middle") {
    variables["--indicator-top"] = "50%"
    variables["--indicator-translate-y"] = "-50%"
  }
  if (position === "bottom") {
    variables["--indicator-bottom"] = _offset
    variables["--indicator-translate-y"] = "50%"
  }
  if (placement === "start") {
    variables["--indicator-left"] = _offset
    variables["--indicator-translate-x"] = "-50%"
  }
  if (placement === "center") {
    variables["--indicator-left"] = "50%"
    variables["--indicator-translate-x"] = "-50%"
  }
  if (placement === "end") {
    variables["--indicator-right"] = _offset
    variables["--indicator-translate-x"] = "50%"
  }
  return variables
}

export const indicatorVars = (theme: MantineTheme, props: IndicatorOptions<any>) => {
  const { color, position, offset, size, radius, zIndex, autoContrast } = props
  return {
    root: {
      "--indicator-color": color ? getThemeColor(color, theme) : undefined,
      "--indicator-text-color": getAutoContrastValue(autoContrast, theme)
        ? getContrastColor({ color, theme, autoContrast })
        : undefined,
      "--indicator-size": rem(size),
      "--indicator-radius": radius === undefined ? undefined : getRadius(radius),
      "--indicator-z-index": zIndex?.toString(),
      ...getPositionVariables(position, offset)
    }
  }
}

export const Indicator = <Msg>(h: Html.H<Msg>, options: IndicatorOptions<Msg> = {}) => {
  const props = useProps("Indicator", defaultProps as Partial<IndicatorOptions<Msg>>, options)
  const getStyles = createStyles<IndicatorSelector, typeof props>({
    name: "Indicator",
    classes: IndicatorClasses,
    props,
    varsResolver: indicatorVars
  })
  const label = props.label
  const shouldHideZero = !props.showZero && (label === 0 || label === "0")
  const formattedLabel = props.maxValue !== undefined && typeof label === "number" && label > props.maxValue
    ? `${props.maxValue}+`
    : typeof label === "number"
    ? String(label)
    : label
  return applyBox(h.div, getStyles("root"), {
    size: props.size,
    mod: [{ inline: props.inline }, props.mod],
    box: props,
    theme: props.theme
  }).children(
    !props.disabled && !shouldHideZero &&
      styled(h.div, getStyles, "indicator", {
        mod: { "with-label": !!label, "with-border": props.withBorder, processing: props.processing }
      }).children(formattedLabel)
  )
}
