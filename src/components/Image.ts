/**
 * Image — Mantine `Image` on Effect UI: an `<img>` with radius, object-fit and
 * a fallback source.
 *
 * Upstream: `@mantine/core/components/Image`. Same DOM, classes, data
 * attributes and CSS variables. Image takes no children; the returned builder
 * is the `<img>`.
 *
 *   Image(h, { src: url, alt: "Norway", radius: "md", h: 200, fallbackSrc: placeholder })
 *
 * Declared divergences: Mantine keeps an internal error state and swaps in
 * `fallbackSrc` (with `data-fallback`) when the image fails to load. A view
 * function holds no state, so the port renders the fallback only when `src` is
 * missing; for load errors, `onError` sends a message and the caller can pass
 * `src: undefined` (or the fallback) on the next render.
 */
import type { Html } from "@effect/ui/html"
import { ImageClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"

export type ImageSelector = "root"

export interface ImageOptions<Msg> extends BoxProps, StylesApiProps<ImageSelector>, ThemeProps {
  readonly src?: string | undefined
  readonly alt?: string | undefined
  /** Shown when `src` is missing. */
  readonly fallbackSrc?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** `object-fit`. Mantine's CSS defaults to `cover`. */
  readonly fit?: "contain" | "cover" | "fill" | "none" | "scale-down" | (string & {}) | undefined
  /** The message sent when the image fails to load. */
  readonly onError?: NoInfer<Msg> | undefined
  readonly variant?: string | undefined
}

export const imageVars = (_theme: unknown, { radius, fit }: ImageOptions<unknown>) => ({
  root: {
    "--image-radius": radius === undefined ? undefined : getRadius(radius),
    "--image-object-fit": fit
  }
})

export const Image = <Msg>(h: Html.H<Msg>, options: ImageOptions<Msg> = {}) => {
  const props = useProps("Image", null, options)
  const getStyles = createStyles<ImageSelector, typeof props>({
    name: "Image",
    classes: ImageClasses,
    props,
    varsResolver: imageVars
  })
  const fallback = !props.src && props.fallbackSrc !== undefined && props.fallbackSrc !== ""
  const root = applyBox(h.img, getStyles("root"), {
    variant: props.variant,
    mod: fallback ? ["fallback", props.mod] : props.mod,
    box: props,
    theme: props.theme,
    attrs: { src: fallback ? props.fallbackSrc : props.src, alt: props.alt }
  })
  return props.onError === undefined ? root : root.on("error", props.onError)
}
