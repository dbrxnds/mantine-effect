/**
 * BackgroundImage — Mantine `BackgroundImage` on Effect UI: a box with a
 * cover background image.
 *
 * Upstream: `@mantine/core/components/BackgroundImage`. Same DOM, classes
 * and CSS variables, with `background-image: url(src)` inline. `component`
 * picks the element (defaults to `div`). The returned builder is the root:
 * `.children(...)` lands in it.
 *
 *   BackgroundImage(h, { src: url, radius: "sm", p: "md" }).children(caption)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { BackgroundImageClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type BackgroundImageSelector = "root"

export interface BackgroundImageOptions<T extends Html.ContainerTag = "div">
  extends BoxProps, StylesApiProps<BackgroundImageSelector>, ThemeProps
{
  readonly component?: T | undefined
  /** The image URL. */
  readonly src: string
  readonly radius?: MantineRadius | undefined
  readonly variant?: string | undefined
}

export const backgroundImageVars = (_theme: unknown, { radius }: { readonly radius?: MantineRadius | undefined }) => ({
  root: { "--bi-radius": radius === undefined ? undefined : getRadius(radius) }
})

export const BackgroundImage = <Msg, T extends Html.ContainerTag = "div">(
  h: Html.H<Msg>,
  options: BackgroundImageOptions<T>
): BoxElement<Msg, T> => {
  const props = useProps("BackgroundImage", null, options)
  const getStyles = createStyles<BackgroundImageSelector, typeof props>({
    name: "BackgroundImage",
    classes: BackgroundImageClasses,
    props,
    varsResolver: backgroundImageVars
  })
  return applyBox(
    boxElement(h, props.component ?? ("div" as T)),
    getStyles("root", { style: { backgroundImage: `url(${props.src})` } }),
    { variant: props.variant, mod: props.mod, box: props, theme: props.theme }
  )
}
