/**
 * LoadingOverlay — Mantine `LoadingOverlay` on Effect UI.
 *
 * Upstream: `@mantine/core/components/LoadingOverlay`. Same DOM
 * (`root > loader overlay(light) overlay(dark)`), classes and CSS variables.
 * Renders nothing unless `visible`. Returns the root builder (or `null` when
 * hidden).
 *
 *   h.div.style({ position: "relative" }).children(LoadingOverlay(h, { visible: model.saving }), form)
 *
 * Declared divergences: Mantine fades the overlay in and out with
 * `Transition` (duration 0 by default); the port renders the static end
 * state: present when `visible`, absent otherwise. `transitionProps` isn't
 * taken.
 */
import type { Html } from "@effect/ui/html"
import { LoadingOverlayClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { Loader, type LoaderOptions } from "./Loader.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Overlay, type OverlayOptions } from "./Overlay.ts"

export type LoadingOverlaySelector = "root" | "loader" | "overlay"

export interface LoadingOverlayOptions extends BoxProps, StylesApiProps<LoadingOverlaySelector>, ThemeProps {
  readonly visible?: boolean | undefined
  /** Defaults to 400 (Mantine's `getDefaultZIndex("overlay")`). */
  readonly zIndex?: number | string | undefined
  readonly loaderProps?: LoaderOptions | undefined
  /** Defaults to `{ backgroundOpacity: 0.75 }`, white in light mode and `dark.5` in dark mode. */
  readonly overlayProps?: OverlayOptions | undefined
}

export const LoadingOverlay = <Msg>(h: Html.H<Msg>, options: LoadingOverlayOptions = {}) => {
  const props = useProps("LoadingOverlay", { zIndex: getDefaultZIndex("overlay") }, options)
  const { theme, unstyled } = props
  if (!props.visible) return null
  const getStyles = createStyles<LoadingOverlaySelector, typeof props>({
    name: "LoadingOverlay",
    classes: LoadingOverlayClasses,
    props,
    varsResolver: (_, { zIndex }) => ({ root: { "--lo-z-index": zIndex?.toString() } })
  })
  const loader = getStyles("loader")
  const overlay = getStyles("overlay")
  const overlayProps: OverlayOptions = { backgroundOpacity: 0.75, ...props.overlayProps }
  const overlayFor = (scheme: "light" | "dark") =>
    Overlay(h, {
      theme,
      ...overlayProps,
      className: overlay.className,
      style: overlay.style,
      attributes: { root: overlay.attributes },
      darkHidden: scheme === "light",
      lightHidden: scheme === "dark",
      unstyled,
      color: props.overlayProps?.color || (scheme === "light" ? theme.white : theme.colors.dark![5]!)
    })
  return applyBox(h.div, getStyles("root"), { mod: props.mod, box: props, theme }).children(
    Loader(h, {
      theme,
      className: loader.className,
      style: loader.style,
      attributes: { root: loader.attributes },
      unstyled,
      ...props.loaderProps
    }),
    overlayFor("light"),
    overlayFor("dark")
  )
}
