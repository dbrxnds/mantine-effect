/**
 * Skeleton — Mantine `Skeleton` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Skeleton`. Same DOM (one `<div>`),
 * classes, data attributes and CSS variables. Returns the root builder:
 * `.children(...)` is the content the skeleton covers while `visible`.
 *
 *   Skeleton(h, { height: 8, radius: "xl" })
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { SkeletonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"

export type SkeletonSelector = "root"

export interface SkeletonOptions extends BoxProps, StylesApiProps<SkeletonSelector>, ThemeProps {
  /** Shows the skeleton over the children. Defaults to `true`. */
  readonly visible?: boolean | undefined
  /** Height in px or any CSS length. */
  readonly height?: number | string | undefined
  /** Width in px or any CSS length. */
  readonly width?: number | string | undefined
  /** A circle of `height` diameter. */
  readonly circle?: boolean | undefined
  readonly radius?: MantineRadius | undefined
  /** Defaults to `true`. */
  readonly animate?: boolean | undefined
}

const defaultProps: Partial<SkeletonOptions> = { visible: true, animate: true }

export const Skeleton = <Msg>(h: Html.H<Msg>, options: SkeletonOptions = {}) => {
  const props = useProps("Skeleton", defaultProps, options)
  const getStyles = createStyles<SkeletonSelector, typeof props>({
    name: "Skeleton",
    classes: SkeletonClasses,
    props,
    varsResolver: (_, { width, height, radius, circle }) => ({
      root: {
        "--skeleton-height": rem(height),
        "--skeleton-width": circle ? rem(height) : rem(width),
        "--skeleton-radius": circle ? "1000px" : radius === undefined ? undefined : getRadius(radius)
      }
    })
  })
  return applyBox(h.div, getStyles("root"), {
    mod: [{ visible: props.visible, animate: props.animate }, props.mod],
    box: props,
    theme: props.theme
  })
}
