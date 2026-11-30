/**
 * Drawer — Mantine `Drawer` and its compound parts (`DrawerRoot`,
 * `DrawerOverlay`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`,
 * `DrawerCloseButton`, `DrawerBody`) on Effect UI, built on the
 * `@effect/ui-kit` headless `Dialog` through `ModalBase`, as Mantine builds
 * it on `ModalBase`.
 *
 * Upstream: `@mantine/core/components/Drawer`. Same DOM
 * (`root > overlay + inner > content > header(title, close) + body`),
 * classes, data attributes and CSS variables (`--drawer-size`,
 * `--drawer-flex`, `--drawer-height`, `--drawer-align`, `--drawer-justify`,
 * `--drawer-offset`, `--mb-*`), so Mantine's CSS places it on its side.
 *
 *   Drawer(h, { opened: model.nav, onClose: Msg.RequestedCloseNav(), position: "right", title: "Menu", children: links })
 *
 * The compound form is `DrawerRoot(h, { opened, onClose, children: (drawer) => [...] })`
 * with `DrawerOverlay(drawer)`, `DrawerContent(drawer).children(…)`, and so on.
 *
 * The content slides in from `position` (Mantine's `slide-right`,
 * `slide-left`, `slide-down`, `slide-up`) unless `transitionProps` names
 * another transition. `DrawerStack(h, { children: [...] })` is Mantine's
 * `Drawer.Stack`. The kit's own `Drawer` (swipe to dismiss, snap points)
 * isn't used: Mantine's drawer has no gestures, and `Dialog` gives the
 * same focus/dismissal behaviour with Mantine's layout.
 *
 * Declared divergences: see `ModalBase.ts` (composition of the parts and
 * stacks, top layer instead of a portal, `<div role="dialog">` content, kit
 * ARIA/ids). RTL flipping of `position` follows Mantine's left-to-right
 * table (the port has no direction context).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { DrawerClasses } from "../core/classes.ts"
import {
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import type { CloseButtonOptions } from "./CloseButton.ts"
import type { TransitionOverride } from "./Popover.ts"
import {
  DrawerStack,
  isPresent,
  modalBase,
  modalBaseBody,
  modalBaseCloseButton,
  modalBaseContent,
  type ModalBaseContext,
  modalBaseHeader,
  type ModalBaseOptions,
  modalBaseOverlay,
  type ModalBaseSelector,
  modalBaseTitle,
  type ModalOverlayOptions,
  type ModalPartOptions,
  modalScrollArea
} from "./ModalBase.ts"

export type DrawerSelector = ModalBaseSelector
export type DrawerPosition = "top" | "bottom" | "left" | "right"
export { DrawerStack }

const drawerTransitions = { top: "slide-down", bottom: "slide-up", left: "slide-right", right: "slide-left" } as const

/** The context `DrawerRoot` hands its `children` function, for the compound parts. */
export type DrawerContext<Msg> = ModalBaseContext<Msg>

export interface DrawerRootOptions<Msg> extends ModalBaseOptions<Msg>, StylesApiProps<DrawerSelector> {
  /** `left` by default. */
  readonly position?: DrawerPosition | undefined
  /** `md` by default: `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Distance from the viewport edges. */
  readonly offset?: string | number | undefined
  /** The content's radius, `0` by default. */
  readonly radius?: MantineRadius | undefined
  readonly children?: ((drawer: DrawerContext<Msg>) => View.Input<Msg>) | undefined
}

export interface DrawerOptions<Msg> extends Omit<DrawerRootOptions<Msg>, "children"> {
  readonly title?: View.Input<Msg> | undefined
  /** `true` by default. */
  readonly withOverlay?: boolean | undefined
  readonly overlayProps?: (ModalPartOptions & ModalOverlayOptions & { readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined }) | undefined
  /** `true` by default. */
  readonly withCloseButton?: boolean | undefined
  readonly closeButtonProps?: Omit<CloseButtonOptions<Msg>, "onPress"> | undefined
  /** The body's content. */
  readonly children?: View.Input<Msg> | undefined
}

const defaultProps: Partial<DrawerRootOptions<unknown>> = {
  closeOnClickOutside: true,
  lockScroll: true,
  trapFocus: true,
  returnFocus: true,
  closeOnEscape: true,
  keepMounted: false,
  zIndex: 200,
  position: "left"
}

const drawerAlign = (position: DrawerPosition | undefined) =>
  position === "top" ? "flex-start" : position === "bottom" ? "flex-end" : undefined

const drawerFlex = (position: DrawerPosition | undefined) =>
  position === "top" || position === "bottom" ? "0 0 calc(100% - var(--drawer-offset, 0rem) * 2)" : undefined

export const drawerVars = (_: MantineTheme, { position, size, offset }: DrawerRootOptions<unknown>) => ({
  root: {
    "--drawer-size": getSize(size, "drawer-size"),
    "--drawer-flex": drawerFlex(position),
    "--drawer-height": position === "left" || position === "right" ? undefined : "var(--drawer-size)",
    "--drawer-align": drawerAlign(position),
    "--drawer-justify": position === "right" ? "flex-end" : undefined,
    "--drawer-offset": rem(offset)
  }
})

/** Mantine's `DrawerRoot`: the dialog, its root element and the context for the parts. */
export const DrawerRoot = <Msg>(h: Html.H<Msg>, options: DrawerRootOptions<Msg>) => {
  const resolvedProps = useProps("DrawerRoot", defaultProps as Partial<DrawerRootOptions<Msg>>, options)
  const props = {
    ...resolvedProps,
    transitionProps: { transition: drawerTransitions[resolvedProps.position ?? "left"], ...resolvedProps.transitionProps }
  }
  const getStyles = createStyles<DrawerSelector, typeof props & ThemeProps & BoxProps>({
    name: "Drawer",
    classes: DrawerClasses,
    props,
    varsResolver: drawerVars as any
  })
  return modalBase(h, {
    name: "Drawer",
    props,
    root: getStyles("root"),
    rootMod: {},
    size: props.size,
    contentMod: {},
    contentRadius: props.radius || 0,
    scrollStyle: { height: "calc(100vh - var(--drawer-offset) * 2)" },
    transition: "pop",
    getStyles: (selector, opts = {}) =>
      selector === "root" ? getStyles(selector) : getStyles(selector, { className: opts.className, style: opts.style }),
    children: (ctx) => props.children?.(ctx) ?? null
  })
}

/** Mantine's `DrawerOverlay`. */
export const DrawerOverlay = <Msg>(drawer: DrawerContext<Msg>, options: ModalPartOptions & ModalOverlayOptions = {}) =>
  modalBaseOverlay(drawer, options)

/** Mantine's `DrawerContent`: the inner wrapper and the dialog. `.children(...)` lands in the content. */
export const DrawerContent = <Msg>(
  drawer: DrawerContext<Msg>,
  options: ModalPartOptions & { readonly radius?: MantineRadius | undefined } = {}
) => modalBaseContent(drawer, { ...options, innerProps: { className: options.className, style: options.style } })

/** Mantine's `DrawerHeader`. */
export const DrawerHeader = <Msg>(drawer: DrawerContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseHeader(drawer, options)

/** Mantine's `DrawerTitle`: labels the dialog. */
export const DrawerTitle = <Msg>(drawer: DrawerContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseTitle(drawer, options)

/** Mantine's `DrawerCloseButton`: a press asks to close (`onClose`). */
export const DrawerCloseButton = <Msg>(
  drawer: DrawerContext<Msg>,
  options: Omit<CloseButtonOptions<Msg>, "onPress"> = {}
) => modalBaseCloseButton(drawer, options)

/** Mantine's `DrawerBody`: describes the dialog. */
export const DrawerBody = <Msg>(drawer: DrawerContext<Msg>, options: ModalPartOptions = {}) =>
  modalBaseBody(drawer, options)

/**
 * Mantine's `Drawer`: `DrawerRoot` with an overlay, a header (title and
 * close button) and a body holding `children`.
 */
export const Drawer = <Msg>(h: Html.H<Msg>, options: DrawerOptions<Msg>) => {
  const withOverlay = options.withOverlay !== false
  const withCloseButton = options.withCloseButton !== false
  const hasHeader = isPresent(options.title) || withCloseButton
  const { title, overlayProps, closeButtonProps, children, ...rootOptions } = options
  const { transitionProps: overlayTransitionProps, ...overlayOptions } = overlayProps ?? {}
  return DrawerRoot(h, {
    ...rootOptions,
    ...(overlayTransitionProps === undefined ? {} : { overlayTransitionProps }),
    ...(withOverlay ? {} : { overlayVisible: false }),
    children: (drawer) => [
      withOverlay && DrawerOverlay(drawer, overlayOptions),
      DrawerContent(drawer).children(
        modalScrollArea(drawer, [
          hasHeader &&
          DrawerHeader(drawer).children(
            isPresent(title) && DrawerTitle(drawer).children(title),
            withCloseButton && DrawerCloseButton(drawer, closeButtonProps)
          ),
          DrawerBody(drawer).children(children)
        ])
      )
    ]
  })
}
