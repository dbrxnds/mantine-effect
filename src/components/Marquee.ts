/**
 * Marquee — Mantine `Marquee` on Effect UI: content that scrolls in a loop.
 *
 * Upstream: `@mantine/core/components/Marquee`. Same DOM
 * (`root > content > group × repeat`), classes, data attributes and CSS
 * variables. The animation, `pauseOnHover` and the faded edges are Mantine's
 * CSS, driven by the root's `data-*` attributes and `--marquee-*` variables,
 * so the port holds no state.
 *
 * The returned builder is the group: `.children(...)` lands where Mantine
 * puts `children`, and the group is repeated `repeat` times when built.
 *
 *   Marquee(h, { pauseOnHover: true, gap: "lg", duration: 20000 }).children(logoA, logoB, logoC)
 *
 * Children are repeated as data, so place markup (not child components,
 * which would mount once per copy at one path) in a Marquee.
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { MarqueeClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"

export type MarqueeSelector = "root" | "content" | "group"

export interface MarqueeOptions extends BoxProps, StylesApiProps<MarqueeSelector>, ThemeProps {
  /** Scrolls the other way. */
  readonly reverse?: boolean | undefined
  /** Pauses the animation while the pointer is over the root. */
  readonly pauseOnHover?: boolean | undefined
  /** `horizontal` (the default) or `vertical`. */
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** How many times the content is repeated. Defaults to `4`. */
  readonly repeat?: number | undefined
  /** One loop, in ms. Defaults to `100000`. */
  readonly duration?: number | undefined
  /** Gap between the repeated groups: a theme key, a number of px or any CSS length. */
  readonly gap?: MantineSpacing | undefined
  /** Fades the content out at the edges. Defaults to `true`. */
  readonly fadeEdges?: boolean | undefined
  /** The color the edges fade to. */
  readonly fadeEdgeColor?: string | undefined
  /** The width (or height) of the faded edges. */
  readonly fadeEdgeSize?: string | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<MarqueeOptions> = {
  repeat: 4,
  duration: 1e5,
  orientation: "horizontal",
  fadeEdges: true
}

export const marqueeVars = (
  _theme: unknown,
  { duration, gap, repeat, fadeEdgeColor, fadeEdgeSize }: MarqueeOptions
) => ({
  root: {
    "--marquee-duration": `${duration}ms`,
    "--marquee-gap": getSpacing(gap),
    "--marquee-repeat": (repeat ?? 4).toString(),
    "--marquee-fade-color": fadeEdgeColor,
    "--marquee-fade-size": fadeEdgeSize
  }
})

export const Marquee = <Msg>(h: Html.H<Msg>, options: MarqueeOptions = {}) => {
  const props = useProps("Marquee", defaultProps, options)
  const getStyles = createStyles<MarqueeSelector, typeof props>({
    name: "Marquee",
    classes: MarqueeClasses,
    props,
    varsResolver: marqueeVars
  })
  return styled(h.div, getStyles, "group").forward((group) =>
    applyBox(h.div, getStyles("root"), {
      variant: props.variant,
      mod: [{
        orientation: props.orientation,
        reverse: props.reverse,
        pauseOnHover: props.pauseOnHover,
        "fade-edges": props.fadeEdges
      }, props.mod],
      box: props,
      theme: props.theme
    }).children(
      styled(h.div, getStyles, "content").children(Array.from({ length: props.repeat ?? 4 }, () => group))
    )
  )
}
