/**
 * LoadingOverlay — Mantine `LoadingOverlay` on Effect UI.
 *
 * Upstream: `@mantine/core/components/LoadingOverlay`. Same DOM
 * (`root > loader overlay(light) overlay(dark)`), classes and CSS variables.
 * The root enters and leaves through the headless `Transition` with
 * Mantine's `transitionProps` (`fade`, duration 0 by default), so it renders
 * nothing while hidden and settled; `onEnter`/`onEntered`/`onExit`/`onExited`
 * are messages sent on the Transition's events. It's a child component:
 * two LoadingOverlays under one parent need distinct `key`s.
 *
 *   h.div.style({ position: "relative" }).children(LoadingOverlay(h, { visible: model.saving }), form)
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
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
import type { MantineTransitionStyles } from "../core/transitionStyles.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Loader, type LoaderOptions } from "./Loader.ts"
import { Overlay, type OverlayOptions } from "./Overlay.ts"
import { Transition } from "./Transition.ts"

export type LoadingOverlaySelector = "root" | "loader" | "overlay"

/** Mantine's `TransitionOverride`. */
export interface LoadingOverlayTransitionProps {
  readonly transition?: string | MantineTransitionStyles | undefined
  readonly duration?: number | undefined
  readonly exitDuration?: number | undefined
  readonly timingFunction?: string | undefined
  readonly enterDelay?: number | undefined
  readonly exitDelay?: number | undefined
  readonly keepMounted?: boolean | undefined
}

export interface LoadingOverlayOptions<Msg = never> extends BoxProps, StylesApiProps<LoadingOverlaySelector>, ThemeProps {
  readonly visible?: boolean | undefined
  /** Defaults to 400 (Mantine's `getDefaultZIndex("overlay")`). */
  readonly zIndex?: number | string | undefined
  /** Defaults to `{ transition: "fade", duration: 0 }`. */
  readonly transitionProps?: LoadingOverlayTransitionProps | undefined
  readonly loaderProps?: LoaderOptions | undefined
  /** Defaults to `{ backgroundOpacity: 0.75 }`, white in light mode and `dark.5` in dark mode. */
  readonly overlayProps?: OverlayOptions | undefined
  /** Sent when the enter transition starts. */
  readonly onEnter?: NoInfer<Msg> | undefined
  /** Sent when the enter transition ends. */
  readonly onEntered?: NoInfer<Msg> | undefined
  /** Sent when the exit transition starts. */
  readonly onExit?: NoInfer<Msg> | undefined
  /** Sent when the exit transition ends. */
  readonly onExited?: NoInfer<Msg> | undefined
  /** Names the Transition child among its parent's children. */
  readonly key?: string | undefined
}

const defaultProps: Partial<LoadingOverlayOptions> = {
  transitionProps: { transition: "fade", duration: 0 },
  overlayProps: { backgroundOpacity: 0.75 },
  zIndex: getDefaultZIndex("overlay")
}

export const LoadingOverlay = <Msg>(h: Html.H<Msg>, options: LoadingOverlayOptions<Msg> = {}) => {
  const props = useProps("LoadingOverlay", defaultProps as Partial<LoadingOverlayOptions<Msg>>, options)
  const { theme } = props
  const getStyles = createStyles<LoadingOverlaySelector, typeof props>({
    name: "LoadingOverlay",
    classes: LoadingOverlayClasses,
    props,
    varsResolver: (_, { zIndex }) => ({ root: { "--lo-z-index": zIndex?.toString() } })
  })
  const overlayProps: OverlayOptions = { ...defaultProps.overlayProps, ...props.overlayProps }
  const loader = getStyles("loader", { className: props.loaderProps?.className, style: props.loaderProps?.style })
  const overlay = getStyles("overlay", { className: overlayProps.className, style: overlayProps.style })
  const overlayFor = (scheme: "light" | "dark") =>
    Overlay(h, {
      theme,
      // Mantine's children of an unstyled LoadingOverlay drop their own classes too.
      unstyled: props.unstyled,
      ...overlayProps,
      className: overlay.className,
      style: overlay.style,
      attributes: { root: overlay.attributes },
      darkHidden: scheme === "light",
      lightHidden: scheme === "dark",
      color: props.overlayProps?.color || (scheme === "light" ? theme.white : theme.colors.dark![5]!)
    })
  const transitionProps = props.transitionProps ?? {}
  const root = (style: Html.Style) =>
    applyBox(h.div, getStyles("root", { style }), { mod: props.mod, box: props, theme }).children(
      Loader(h, {
        theme,
        unstyled: props.unstyled,
        ...props.loaderProps,
        className: loader.className,
        style: loader.style,
        attributes: { root: loader.attributes }
      }),
      overlayFor("light"),
      overlayFor("dark")
    )
  return Transition(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      transition: "fade",
      ...transitionProps,
      mounted: props.visible === true
    },
    onEmit: {
      StartedEnter: () => props.onEnter,
      Entered: () => props.onEntered,
      StartedExit: () => props.onExit,
      Exited: () => props.onExited
    },
    view: (transition) => transition.shouldRender ? root(transition.styles) : h.text("")
  }) as unknown as View.Child<Msg, never>
}
