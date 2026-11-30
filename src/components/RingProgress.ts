/**
 * RingProgress — Mantine `RingProgress` on Effect UI.
 *
 * Upstream: `@mantine/core/components/RingProgress` (+ `Tooltip.Floating`
 * for section tooltips). Same DOM (`root > svg > circle.curve… [label]`),
 * classes, SVG attributes and CSS variables, with the curves in Mantine's
 * paint order (root curve first, then the first and last sections, then the
 * rest). Returns the root builder.
 *
 *   RingProgress(h, { label: "40%", sections: [{ value: 40, color: "cyan", tooltip: "Documents" }, { value: 15, color: "orange" }] })
 *
 * A section's `tooltip` is Mantine's `Tooltip.Floating`: it shows while the
 * pointer is over the curve and follows it, `offset` 10px to its right,
 * centered on it and shifted to stay 5px inside the document. Which curve
 * is hovered and where the pointer is is interaction state, so a RingProgress
 * with tooltips mounts `RingProgressTooltip` (a headless component holding
 * it, and the tooltip's measured size); one without stays a plain view.
 * RingProgress is rarely repeated and the child exists only when sections
 * have tooltips, so it mounts without a `key` (rule 5); two RingProgresses
 * with tooltips under one parent need distinct `key`s.
 *
 * Declared divergences:
 * - No portals (rule 3): the section tooltip is in the top layer (a `popover="manual"` element
 *   inside the root, `position: fixed` at the pointer, with the popover's
 *   inset, margin, border and overflow reset inline) instead of a portal
 *   with Floating UI's absolute `top`/`left`: popups use the top layer. It's
 *   rendered while it shows, where Mantine's portal keeps a `display: none`
 *   copy per curve.
 */
import { Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import { getThemeColor } from "../core/color.ts"
import { RingProgressClasses, TooltipClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { rem } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"

export type RingProgressSelector = "root" | "svg" | "label" | "curve"

export interface RingProgressSection<Msg = never> {
  /** Percentage of the ring, 0–100. */
  readonly value: number
  /** Theme color key or any CSS color. */
  readonly color: string
  /** Shown next to the pointer while it's over the section (Mantine's `Tooltip.Floating`). */
  readonly tooltip?: View.Input<Msg> | undefined
  /** Extra attributes on the section's `<circle>`, as Mantine spreads the section's other props. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

export interface RingProgressOptions<Msg> extends BoxProps, StylesApiProps<RingProgressSelector>, ThemeProps {
  readonly sections: ReadonlyArray<RingProgressSection<Msg>>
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
  /** Gap between sections, in degrees. Defaults to 0. */
  readonly sectionGap?: number | undefined
  /** Where the first section starts, in degrees. Defaults to 270 (the top). */
  readonly startAngle?: number | undefined
  /** Names the tooltip child among its parent's RingProgresses (only with section tooltips). */
  readonly key?: string | undefined
}

const defaultProps = { size: 120, thickness: 12, startAngle: 270 }

const getClampedThickness = (thickness: number | undefined, size: number | undefined) =>
  Math.min(thickness || 12, (size || 120) / 4)

interface Curve<Msg> {
  readonly sum: number
  readonly offset: number
  readonly data: { readonly [K in keyof RingProgressSection<Msg>]?: RingProgressSection<Msg>[K] | undefined }
  readonly root: boolean
  /** The section's index in `sections`, for a section curve. */
  readonly index?: number | undefined
  readonly lineRoundCaps?: boolean | undefined
}

/** Mantine's `getCurves`: the curves in paint order. */
export const getCurves = <Msg>(
  { size, thickness, sections, renderRoundedLineCaps, rootColor, sectionGap = 0 }: {
    readonly size: number
    readonly thickness: number
    readonly sections: ReadonlyArray<RingProgressSection<Msg>>
    readonly renderRoundedLineCaps: boolean | undefined
    readonly rootColor: string | undefined
    readonly sectionGap?: number | undefined
  }
): ReadonlyArray<Curve<Msg>> => {
  const sum = sections.reduce((acc, current) => acc + current.value, 0)
  const accumulated = Math.PI * ((size * 0.9 - thickness * 2) / 2) * 2
  let offset = accumulated
  const curves: Array<Curve<Msg>> = []
  const inOrder: Array<Curve<Msg>> = []
  const gapPercentage = (sectionGap / 360) * 100
  for (let i = 0; i < sections.length; i += 1) {
    const adjustedValue = Math.max(0, sections[i]!.value - gapPercentage)
    curves.push({ sum, offset, data: { ...sections[i]!, value: adjustedValue }, root: false, index: i })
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
export const getCurveAttrs = ({ size, thickness, sum, value, root, offset }: {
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

export const ringProgressVars = (
  _: MantineTheme,
  { size, thickness, transitionDuration, startAngle }: RingProgressOptions<unknown>
) => ({
  root: {
    "--rp-size": rem(size),
    "--rp-label-offset": rem((thickness ?? 12) * 2),
    "--rp-transition-duration": transitionDuration ? `${transitionDuration}ms` : undefined
  },
  svg: { "--rp-start-angle": `${startAngle ?? 270}deg` }
})

// ---------------------------------------------------------------------------
// Section tooltips: Mantine's Tooltip.Floating
// ---------------------------------------------------------------------------

/** Mantine's Tooltip.Floating defaults that RingProgress uses. */
const TOOLTIP_OFFSET = 10
const SHIFT_PADDING = 5

/** The tooltip's size and the document's, for Floating UI's centering and `shift`. */
export const TooltipMeasure = Schema.Struct({
  width: Schema.Number,
  height: Schema.Number,
  scrollX: Schema.Number,
  scrollY: Schema.Number,
  documentWidth: Schema.Number,
  documentHeight: Schema.Number
})
export type TooltipMeasure = typeof TooltipMeasure.Type

/** Measures the shown tooltip and the document, again for each section it shows for. */
export const MeasureRingProgressTooltip = Mount.makeStream(
  "MeasureRingProgressTooltip",
  { args: { section: Schema.Number } },
  (node: HTMLElement, _args, changes) =>
    Stream.mapEffect(changes, () =>
      Effect.sync((): TooltipMeasure => {
        const rect = node.getBoundingClientRect()
        const root = node.ownerDocument.documentElement
        const body = node.ownerDocument.body
        return {
          width: rect.width,
          height: rect.height,
          scrollX: root.scrollLeft || body.scrollLeft,
          scrollY: root.scrollTop || body.scrollTop,
          documentWidth: Math.max(root.scrollWidth, root.clientWidth, body.scrollWidth, body.clientWidth),
          documentHeight: Math.max(root.scrollHeight, root.clientHeight, body.scrollHeight, body.clientHeight)
        }
      }))
)

export const RingProgressTooltipProps = Schema.Struct({
  /** Indexes of the sections that have a tooltip. */
  sections: Schema.Array(Schema.Number)
})
export type RingProgressTooltipProps = typeof RingProgressTooltipProps.Type

export const RingProgressTooltipModel = Schema.Struct({
  /** The hovered section with a tooltip, or `null`. */
  section: Schema.NullOr(Schema.Number),
  /** The pointer, in viewport coordinates. */
  x: Schema.Number,
  y: Schema.Number,
  measure: Schema.NullOr(TooltipMeasure)
})
export type RingProgressTooltipModel = typeof RingProgressTooltipModel.Type

export const RingProgressTooltipMessage = UiSchema.TaggedEnum({
  EnteredCurve: { section: Schema.Number, x: Schema.Number, y: Schema.Number },
  MovedPointerOverCurve: { section: Schema.Number, x: Schema.Number, y: Schema.Number },
  LeftCurve: { section: Schema.Number },
  CompletedMeasureRingProgressTooltip: { measure: TooltipMeasure }
})
export type RingProgressTooltipMessage = typeof RingProgressTooltipMessage.Type

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/**
 * Where Floating UI puts Mantine's floating tooltip, in viewport
 * coordinates: placement `right` of a zero-size reference at the pointer
 * moved `offset` to the right, then `shift({ crossAxis: true, padding: 5,
 * rootBoundary: "document" })`.
 */
export const floatingTooltipPosition = (
  pointer: { readonly x: number; readonly y: number },
  measure: TooltipMeasure | null
): { readonly top: number; readonly left: number } => {
  const left = pointer.x + TOOLTIP_OFFSET
  if (measure === null) return { top: Math.round(pointer.y), left: Math.round(left) }
  const top = pointer.y - measure.height / 2
  // The document's rect, in viewport coordinates.
  const minLeft = -measure.scrollX + SHIFT_PADDING
  const maxLeft = -measure.scrollX + measure.documentWidth - measure.width - SHIFT_PADDING
  const minTop = -measure.scrollY + SHIFT_PADDING
  const maxTop = -measure.scrollY + measure.documentHeight - measure.height - SHIFT_PADDING
  return { top: Math.round(clamp(top, minTop, maxTop)), left: Math.round(clamp(left, minLeft, maxLeft)) }
}

/**
 * The interaction state of RingProgress's section tooltips: which curve the
 * pointer is over and where. Headless: `RingProgress` draws it.
 */
export const RingProgressTooltip = Html.component({
  name: "RingProgressTooltip",
  props: RingProgressTooltipProps,
  model: RingProgressTooltipModel,
  message: RingProgressTooltipMessage,
  restore: false
}).make({
  init: () => ({ section: null, x: 0, y: 0, measure: null }),
  update: ($, message) =>
    RingProgressTooltipMessage.match(message, {
      EnteredCurve: ({ section, x, y }) => $.evolve({ section, x, y }),
      MovedPointerOverCurve: ({ section, x, y }) =>
        $.model.section === section ? $.evolve({ x, y }) : $.model,
      LeftCurve: ({ section }) => $.model.section === section ? $.evolve({ section: null, measure: null }) : $.model,
      CompletedMeasureRingProgressTooltip: ({ measure }) =>
        $.model.section === null ? $.model : $.evolve({ measure })
    }),
  parts: (p, model) => {
    const hasTooltip = (section: number) => p.props.sections.includes(section)
    return {
      /** The hovered section with a tooltip, or `null`. */
      section: model.section !== null && hasTooltip(model.section) ? model.section : null,
      position: floatingTooltipPosition(model, model.measure),
      curve: p.part("circle", (b, section: number) =>
        hasTooltip(section)
          ? b.on("pointerenter", ({ x, y }) => RingProgressTooltipMessage.EnteredCurve({ section, x, y }))
            .on("pointermove", ({ x, y }) => RingProgressTooltipMessage.MovedPointerOverCurve({ section, x, y }))
            .on("pointerleave", () => RingProgressTooltipMessage.LeftCurve({ section }))
          : b),
      tooltip: p.part("div", (b, section: number) =>
        b.popover("manual", true).onMount(
          MeasureRingProgressTooltip({ section }).pipe(
            Mount.map((measure) => RingProgressTooltipMessage.CompletedMeasureRingProgressTooltip({ measure }))
          )
        ))
    }
  }
})

const tooltipStyles = (theme: MantineTheme) =>
  createStyles<"tooltip", ThemeProps>({
    name: "TooltipFloating",
    classes: TooltipClasses,
    props: { theme },
    rootSelector: "tooltip"
  })

// ---------------------------------------------------------------------------
// RingProgress
// ---------------------------------------------------------------------------

type CurveDecorator<Msg> = (circle: Html.SvgElement<Msg, never, any, "circle">, section: number) => View.Input<Msg>

const draw = <Msg>(
  h: Html.H<Msg>,
  props: RingProgressOptions<Msg> & { readonly theme: MantineTheme },
  getStyles: GetStyles<RingProgressSelector>,
  decorate: CurveDecorator<Msg> | undefined,
  tooltip: View.Input<Msg>
): Html.Element<Msg, never, Html.Events, HTMLDivElement, "div"> => {
  const { theme } = props
  const size = props.size ?? 120
  const thickness = getClampedThickness(props.thickness, size)
  const curves = getCurves({
    size,
    thickness,
    sections: props.sections,
    renderRoundedLineCaps: props.roundCaps,
    rootColor: props.rootColor,
    sectionGap: props.sectionGap
  }).map(({ data, sum, root, lineRoundCaps, offset, index }) => {
    const circle = styled(h.circle, getStyles, "curve", {
      style: { "--curve-color": data.color ? getThemeColor(data.color, theme) : undefined },
      attrs: {
        ...data.attrs,
        fill: "none",
        "stroke-linecap": lineRoundCaps ? "round" : "butt",
        ...getCurveAttrs({ sum, size, thickness, value: data.value, offset, root })
      }
    })
    return decorate !== undefined && index !== undefined ? decorate(circle, index) : circle
  })
  const label = props.label
  return applyBox(h.div, getStyles("root"), { size, mod: props.mod, box: props, theme }).children(
    styled(h.svg, getStyles, "svg", { attrs: { viewBox: `0 0 ${size} ${size}` } }).children(...curves),
    label !== undefined && label !== null && label !== false && label !== "" &&
      styled(h.div, getStyles, "label").children(label),
    tooltip
  )
}

const hasInput = (input: unknown) => input !== undefined && input !== null && input !== false && input !== ""

export const RingProgress = <Msg>(h: Html.H<Msg>, options: RingProgressOptions<Msg>) => {
  const props = useProps("RingProgress", defaultProps as Partial<RingProgressOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<RingProgressSelector, typeof props>({
    name: "RingProgress",
    classes: RingProgressClasses,
    props,
    varsResolver: ringProgressVars
  })
  const withTooltip = props.sections.flatMap((section, index) => hasInput(section.tooltip) ? [index] : [])
  if (withTooltip.length === 0) return draw(h, props, getStyles, undefined, undefined)
  const styles = tooltipStyles(theme)("tooltip")
  return RingProgressTooltip(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { sections: withTooltip },
    view: (ringProgressTooltip) => {
      const section = ringProgressTooltip.section
      const { top, left } = ringProgressTooltip.position
      return draw(
        h,
        props,
        getStyles,
        (circle, index) => ringProgressTooltip.curve(circle, index),
        section !== null &&
          ringProgressTooltip.tooltip(
            applyBox(h.div, {
              ...styles,
              style: {
                ...styles.style,
                zIndex: String(getDefaultZIndex("popover")),
                display: "block",
                position: "fixed",
                inset: "auto",
                margin: "0",
                border: "0",
                overflow: "visible",
                top: `${top}px`,
                left: `${left}px`
              }
            }, { theme }),
            section
          ).children(props.sections[section]!.tooltip)
      )
    }
  }) as unknown as View.Child<Msg, never>
}
