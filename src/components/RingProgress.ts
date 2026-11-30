/**
 * RingProgress — Mantine `RingProgress` on Effect UI.
 *
 * Upstream: `@mantine/core/components/RingProgress`. Same DOM
 * (`root > svg > circle.curve… [label]`), classes, SVG attributes and CSS
 * variables, with the curves in Mantine's paint order (root curve first,
 * then the first and last sections, then the rest). Returns the root builder.
 *
 *   RingProgress(h, { label: "40%", sections: [{ value: 40, color: "cyan" }, { value: 15, color: "orange" }] })
 *
 * Declared divergences: a section's `tooltip` (Mantine's `Tooltip.Floating`
 * on hover) isn't supported; extra section props aren't spread onto the
 * `<circle>`, but `attrs` is.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { RingProgressClasses } from "../core/classes.ts"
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
import { rem } from "../core/units.ts"

export type RingProgressSelector = "root" | "svg" | "label" | "curve"

export interface RingProgressSection {
  /** Percentage of the ring, 0–100. */
  readonly value: number
  /** Theme color key or any CSS color. */
  readonly color: string
  /** Extra attributes on the section's `<circle>`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

export interface RingProgressOptions<Msg> extends BoxProps, StylesApiProps<RingProgressSelector>, ThemeProps {
  readonly sections: ReadonlyArray<RingProgressSection>
  /** Content in the ring's center. */
  readonly label?: View.Input<Msg> | undefined
  /** Width and height in px. Defaults to 120. */
  readonly size?: number | undefined
  /** Ring thickness in px. Defaults to 12, at most `size / 4`. */
  readonly thickness?: number | undefined
  readonly roundCaps?: boolean | undefined
  /** Color of the unfilled part. */
  readonly rootColor?: string | undefined
  /** Transition duration of the sections, in ms. */
  readonly transitionDuration?: number | undefined
}

const defaultProps = { size: 120, thickness: 12 }

const getClampedThickness = (thickness: number | undefined, size: number | undefined) =>
  Math.min(thickness || 12, (size || 120) / 4)

interface Curve {
  readonly sum: number
  readonly offset: number
  readonly data: { readonly value?: number | undefined; readonly color?: string | undefined; readonly attrs?: Readonly<Record<string, string | undefined>> | undefined }
  readonly root: boolean
  readonly lineRoundCaps?: boolean | undefined
}

/** Mantine's `getCurves`: the curves in paint order. */
const getCurves = (
  { size, thickness, sections, renderRoundedLineCaps, rootColor }: {
    readonly size: number
    readonly thickness: number
    readonly sections: ReadonlyArray<RingProgressSection>
    readonly renderRoundedLineCaps: boolean | undefined
    readonly rootColor: string | undefined
  }
): ReadonlyArray<Curve> => {
  const sum = sections.reduce((acc, current) => acc + current.value, 0)
  const accumulated = Math.PI * ((size * 0.9 - thickness * 2) / 2) * 2
  let offset = accumulated
  const curves: Array<Curve> = []
  const inOrder: Array<Curve> = []
  for (let i = 0; i < sections.length; i += 1) {
    curves.push({ sum, offset, data: sections[i]!, root: false })
    offset -= (sections[i]!.value / 100) * accumulated
  }
  curves.push({ sum, offset, data: { color: rootColor }, root: true })
  inOrder.push({ ...curves[curves.length - 1]!, lineRoundCaps: false })
  if (curves.length > 2) {
    inOrder.push({ ...curves[0]!, lineRoundCaps: renderRoundedLineCaps })
    inOrder.push({ ...curves[curves.length - 2]!, lineRoundCaps: renderRoundedLineCaps })
    for (let i = 1; i <= curves.length - 3; i += 1) inOrder.push({ ...curves[i]!, lineRoundCaps: false })
  } else {
    inOrder.push({ ...curves[0]!, lineRoundCaps: renderRoundedLineCaps })
  }
  return inOrder
}

/** Mantine's `getCurveProps`, as SVG attributes. */
const getCurveAttrs = ({ size, thickness, sum, value, root, offset }: {
  readonly size: number
  readonly thickness: number
  readonly sum: number
  readonly value: number | undefined
  readonly root: boolean
  readonly offset: number
}): Record<string, string | undefined> => {
  const radius = (size * 0.9 - thickness * 2) / 2
  const deg = (Math.PI * radius * 2) / 100
  const strokeDasharray = root || value === undefined
    ? `${(100 - sum) * deg}, ${sum * deg}`
    : `${value * deg}, ${(100 - value) * deg}`
  return {
    "stroke-width": String(Number.isNaN(thickness) ? 12 : thickness),
    cx: String(size / 2 || 0),
    cy: String(size / 2 || 0),
    r: String(radius || 0),
    transform: root ? `scale(1, -1) translate(0, -${size})` : undefined,
    "stroke-dasharray": strokeDasharray,
    "stroke-dashoffset": String(root ? 0 : offset || 0)
  }
}

export const RingProgress = <Msg>(h: Html.H<Msg>, options: RingProgressOptions<Msg>) => {
  const props = useProps("RingProgress", defaultProps as Partial<RingProgressOptions<Msg>>, options)
  const { theme } = props
  const size = props.size ?? 120
  const getStyles = createStyles<RingProgressSelector, typeof props>({
    name: "RingProgress",
    classes: RingProgressClasses,
    props,
    varsResolver: (_: MantineTheme, { size, thickness, transitionDuration }) => ({
      root: {
        "--rp-size": rem(size),
        "--rp-label-offset": rem((thickness ?? 12) * 2),
        "--rp-transition-duration": transitionDuration ? `${transitionDuration}ms` : undefined
      }
    })
  })
  const thickness = getClampedThickness(props.thickness, size)
  const curves = getCurves({
    size,
    thickness,
    sections: props.sections,
    renderRoundedLineCaps: props.roundCaps,
    rootColor: props.rootColor
  }).map(({ data, sum, root, lineRoundCaps, offset }) =>
    styled(h.circle, getStyles, "curve", {
      style: { "--curve-color": data.color ? getThemeColor(data.color, theme) : undefined },
      attrs: {
        ...data.attrs,
        fill: "none",
        "stroke-linecap": lineRoundCaps ? "round" : "butt",
        ...getCurveAttrs({ sum, size, thickness, value: data.value, offset, root })
      }
    })
  )
  const label = props.label
  return applyBox(h.div, getStyles("root"), { size, mod: props.mod, box: props, theme }).children(
    styled(h.svg, getStyles, "svg").children(...curves),
    label !== undefined && label !== null && label !== false && label !== "" &&
      styled(h.div, getStyles, "label").children(label)
  )
}
