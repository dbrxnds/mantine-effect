/**
 * ColorSwatch — Mantine `ColorSwatch` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ColorSwatch`. Same DOM
 * (`root > alphaOverlay [shadowOverlay] colorOverlay childrenOverlay`),
 * classes, data attributes and CSS variables. Returns the children overlay:
 * `.children(...)` lands where Mantine puts `children`. With `onPress` the
 * root is a `<button type="button">` (Mantine's `component="button"`).
 *
 *   ColorSwatch(h, { color: "#ff6b6b", size: 24 })
 *
 * Declared divergences: `component` (polymorphism) other than a button
 * through `onPress` isn't supported.
 */
import type { Html } from "@effect/ui/html"
import { ColorSwatchClasses } from "../core/classes.ts"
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

export type ColorSwatchSelector = "root" | "alphaOverlay" | "shadowOverlay" | "colorOverlay" | "childrenOverlay"

export interface ColorSwatchOptions<Msg> extends BoxProps, StylesApiProps<ColorSwatchSelector>, ThemeProps {
  /** Any CSS color. */
  readonly color: string
  /** Width and height in px or any CSS length. */
  readonly size?: number | string | undefined
  readonly radius?: MantineRadius | undefined
  /** Inner shadow. Defaults to `true`. */
  readonly withShadow?: boolean | undefined
  readonly variant?: string | undefined
  /** Renders a `<button type="button">` that sends this message. */
  readonly onPress?: NoInfer<Msg> | undefined
  readonly "aria-label"?: string | undefined
}

export const ColorSwatch = <Msg>(h: Html.H<Msg>, options: ColorSwatchOptions<Msg>) => {
  const props = useProps("ColorSwatch", { withShadow: true } as Partial<ColorSwatchOptions<Msg>>, options)
  const getStyles = createStyles<ColorSwatchSelector, typeof props>({
    name: "ColorSwatch",
    classes: ColorSwatchClasses,
    props,
    varsResolver: (_, { radius, size }) => ({
      root: {
        "--cs-radius": radius === undefined ? undefined : getRadius(radius),
        "--cs-size": rem(size)
      }
    })
  })
  const childrenOverlay = styled(h.span, getStyles, "childrenOverlay")
  return childrenOverlay.forward((overlay) => {
    const content = [
      styled(h.span, getStyles, "alphaOverlay"),
      props.withShadow === true && styled(h.span, getStyles, "shadowOverlay"),
      styled(h.span, getStyles, "colorOverlay", { style: { backgroundColor: props.color } }),
      overlay
    ]
    const boxOptions = {
      variant: props.variant,
      size: props.size,
      mod: props.mod,
      box: props,
      theme: props.theme,
      attrs: { "aria-label": props["aria-label"] }
    }
    if (props.onPress !== undefined) {
      return applyBox(h.button, getStyles("root", { focusable: true }), boxOptions)
        .attr("type", "button")
        .on("click", props.onPress)
        .children(...content)
    }
    return applyBox(h.div, getStyles("root", { focusable: true }), boxOptions).children(...content)
  })
}
