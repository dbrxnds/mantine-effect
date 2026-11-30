/**
 * ColorSwatch — Mantine `ColorSwatch` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ColorSwatch`. Same DOM
 * (`root > alphaOverlay [shadowOverlay] colorOverlay childrenOverlay`),
 * classes, data attributes and CSS variables. Returns the children overlay:
 * `.children(...)` lands where Mantine puts `children`. Polymorphic:
 * `component` takes a tag name or a builder, `renderRoot` maps the styled
 * root. With `onPress` and no `component`, the root is a
 * `<button type="button">` (Mantine's `component="button" type="button"`).
 *
 *   ColorSwatch(h, { color: "#ff6b6b", size: 24 })
 *
 * Declared divergences: none.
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
import { type AnyElement, type PolymorphicProps, polymorphicRoot, renderRootWith } from "./UnstyledButton.ts"

export type ColorSwatchSelector = "root" | "alphaOverlay" | "shadowOverlay" | "colorOverlay" | "childrenOverlay"

export interface ColorSwatchOptions<Msg>
  extends BoxProps, StylesApiProps<ColorSwatchSelector>, ThemeProps, PolymorphicProps<Msg>
{
  /** Any CSS color. */
  readonly color: string
  /** Width and height in px or any CSS length. */
  readonly size?: number | string | undefined
  readonly radius?: MantineRadius | undefined
  /** Inner shadow. Defaults to `true`. */
  readonly withShadow?: boolean | undefined
  readonly variant?: string | undefined
  /** The message a press sends; without `component`, the root is a `<button type="button">`. */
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
    const button = props.onPress !== undefined && props.component === undefined
    const root = applyBox(
      button ? h.button.attr("type", "button") : polymorphicRoot(h, props.component, "div"),
      getStyles("root", { focusable: true }),
      boxOptions
    ).children(...content)
    const pressable: AnyElement<Msg> = props.onPress !== undefined ? root.on("click", props.onPress) : root
    return renderRootWith(pressable, props.renderRoot)
  })
}
