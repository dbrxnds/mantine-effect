/**
 * SemiCircleProgress — Mantine `SemiCircleProgress` on Effect UI.
 *
 * Upstream: `@mantine/core/components/SemiCircleProgress`. Same DOM
 * (`root > [div.label] svg > (circle.emptySegment, circle.filledSegment)`),
 * classes, SVG attributes and CSS variables. Returns the root builder.
 *
 *   SemiCircleProgress(h, { value: 40, label: "40%", filledSegmentColor: "teal" })
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { SemiCircleProgressClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"

export type SemiCircleProgressSelector = "root" | "svg" | "emptySegment" | "filledSegment" | "label"

export interface SemiCircleProgressOptions<Msg>
  extends BoxProps, StylesApiProps<SemiCircleProgressSelector>, ThemeProps
{
  /** Percentage, 0–100. */
  readonly value: number
  /** Width in px; the height is half. Defaults to 200. */
  readonly size?: number | undefined
  /** Stroke width in px. Defaults to 12. */
  readonly thickness?: number | undefined
  /** Defaults to `"up"`. */
  readonly orientation?: "up" | "down" | undefined
  /** Defaults to `"left-to-right"`. */
  readonly fillDirection?: "left-to-right" | "right-to-left" | undefined
  readonly filledSegmentColor?: string | undefined
  readonly emptySegmentColor?: string | undefined
  /** Transition duration of the filled segment, in ms. */
  readonly transitionDuration?: number | undefined
  readonly label?: View.Input<Msg> | undefined
  /** Defaults to `"bottom"`. */
  readonly labelPosition?: "center" | "bottom" | undefined
}

const defaultProps = {
  size: 200,
  thickness: 12,
  orientation: "up",
  fillDirection: "left-to-right",
  labelPosition: "bottom"
} as const

const getRotation = ({ orientation, fillDirection }: {
  readonly orientation?: string | undefined
  readonly fillDirection?: string | undefined
}) => {
  if (orientation === "down") {
    return fillDirection === "right-to-left" ? "rotate(180deg) rotateY(180deg)" : "rotate(180deg)"
  }
  return fillDirection === "left-to-right" ? "rotateY(180deg)" : undefined
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const SemiCircleProgress = <Msg>(h: Html.H<Msg>, options: SemiCircleProgressOptions<Msg>) => {
  const props = useProps("SemiCircleProgress", defaultProps as Partial<SemiCircleProgressOptions<Msg>>, options)
  const getStyles = createStyles<SemiCircleProgressSelector, typeof props>({
    name: "SemiCircleProgress",
    classes: SemiCircleProgressClasses,
    props,
    varsResolver: (theme, p) => ({
      root: {
        "--scp-filled-segment-color": p.filledSegmentColor ? getThemeColor(p.filledSegmentColor, theme) : undefined,
        "--scp-empty-segment-color": p.emptySegmentColor ? getThemeColor(p.emptySegmentColor, theme) : undefined,
        "--scp-rotation": getRotation(p),
        "--scp-transition-duration": p.transitionDuration ? `${p.transitionDuration}ms` : undefined,
        "--scp-thickness": rem(p.thickness)
      }
    })
  })
  const size = props.size ?? 200
  const thickness = props.thickness ?? 12
  const center = String(size / 2)
  const radius = (size - 2 * thickness) / 2
  const circumference = Math.PI * radius
  const filled = clamp(props.value, 0, 100) * (circumference / 100)
  const circle = (selector: "emptySegment" | "filledSegment", stroke: string, offset: number) =>
    styled(h.circle, getStyles, selector, {
      style: { strokeDashoffset: String(offset), strokeOpacity: selector === "filledSegment" && offset === 0 ? "0" : undefined },
      attrs: {
        cx: center,
        cy: center,
        r: String(radius),
        fill: "none",
        stroke,
        "stroke-width": String(thickness),
        "stroke-dasharray": String(circumference)
      }
    })
  const label = props.label
  return applyBox(h.div, getStyles("root"), { size, mod: props.mod, box: props, theme: props.theme }).children(
    label !== undefined && label !== null && label !== false && label !== "" &&
      styled(h.div, getStyles, "label", {
        attrs: { "data-position": props.labelPosition, "data-orientation": props.orientation }
      }).children(label),
    styled(h.svg, getStyles, "svg", { attrs: { width: String(size), height: String(size / 2), viewBox: `0 0 ${size} ${size / 2}` } }).children(
      circle("emptySegment", "var(--scp-empty-segment-color)", circumference),
      circle("filledSegment", "var(--scp-filled-segment-color)", filled)
    )
  )
}
