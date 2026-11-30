/**
 * Overlay — Mantine `Overlay` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Overlay`. Same DOM (one `<div>`),
 * classes, data attributes and CSS variables. Returns the root builder:
 * `.children(...)` lands in it (centered with `center`).
 *
 *   Overlay(h, { color: "#000", backgroundOpacity: 0.85, blur: 2 })
 *
 * Declared divergences: `component` (polymorphism) isn't supported.
 */
import { getDefaultZIndex } from "../core/zIndex.ts"
import type { Html } from "@effect/ui/html"
import { rgba } from "../core/color.ts"
import { OverlayClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"

export type OverlaySelector = "root"

export interface OverlayOptions extends BoxProps, StylesApiProps<OverlaySelector>, ThemeProps {
  /** Any CSS color. Defaults to `#000` when `backgroundOpacity` is set. */
  readonly color?: string | undefined
  /** Defaults to 0.6 when `color` is set. */
  readonly backgroundOpacity?: number | undefined
  /** A CSS gradient; replaces `color`. */
  readonly gradient?: string | undefined
  /** Backdrop blur, in px or any CSS length. */
  readonly blur?: number | string | undefined
  readonly radius?: MantineRadius | undefined
  /** Defaults to 200 (Mantine's `getDefaultZIndex("modal")`). */
  readonly zIndex?: number | string | undefined
  /** `position: fixed` instead of `absolute`. */
  readonly fixed?: boolean | undefined
  /** Centers the children. */
  readonly center?: boolean | undefined
}


export const overlayVars = (_: unknown, props: OverlayOptions) => {
  const { gradient, color, backgroundOpacity, blur, radius, zIndex } = props
  return {
    root: {
      "--overlay-bg": gradient ||
        ((color !== undefined || backgroundOpacity !== undefined) && rgba(color || "#000", backgroundOpacity ?? 0.6)) ||
        undefined,
      "--overlay-filter": blur ? `blur(${rem(blur)})` : undefined,
      "--overlay-radius": radius === undefined ? undefined : getRadius(radius),
      "--overlay-z-index": zIndex?.toString()
    }
  }
}

export const Overlay = <Msg>(h: Html.H<Msg>, options: OverlayOptions = {}) => {
  const props = useProps("Overlay", { zIndex: getDefaultZIndex("modal") }, options)
  const getStyles = createStyles<OverlaySelector, typeof props>({
    name: "Overlay",
    classes: OverlayClasses,
    props,
    varsResolver: overlayVars
  })
  return applyBox(h.div, getStyles("root"), {
    mod: [{ center: props.center, fixed: props.fixed }, props.mod],
    box: props,
    theme: props.theme
  })
}
