/**
 * ModalBase — the shared base of Mantine's `Modal` and `Drawer` on Effect UI,
 * built on the `@effect/ui-kit` headless `Dialog`.
 *
 * Upstream: `@mantine/core/components/ModalBase` (`ModalBase`,
 * `ModalBaseOverlay`, `ModalBaseContent`, `ModalBaseHeader`,
 * `ModalBaseTitle`, `ModalBaseCloseButton`, `ModalBaseBody`). Same DOM
 * (`root > overlay + inner > content > header(title, close) + body`),
 * classes, data attributes and CSS variables (`--mb-z-index`, `--mb-shadow`,
 * `--mb-padding`), so Mantine's CSS styles it unchanged.
 *
 * The kit's parts land on Mantine's elements: `portal` on the root,
 * `backdrop` on the overlay, `viewport` on the inner wrapper, `popup` on the
 * content, `title` on the title and `close` on the close button. The kit
 * owns focus (trap, initial focus, return focus), the scroll lock, the
 * inert page behind, Escape and outside presses; the caller owns `opened`
 * and hears every close request as `onClose`.
 *
 * Declared divergences (shared by Modal and Drawer):
 * - No portal: the root is the kit's portal, a `popover="manual"` element
 *   in the top layer, with the kit's inline box reset added to its style and
 *   a transparent blocker layer as its first child while `trapFocus &&
 *   lockScroll` (kit `modal: true`). `withinPortal`/`portalProps` don't exist.
 * - No enter/exit `Transition`: the content and overlay show in their end
 *   state. The kit still waits for CSS transitions on close and reports the
 *   end through `onExitTransitionEnd`/`onEnterTransitionEnd`.
 * - The content is a `<div role="dialog">`, not a `<section>`: the kit's popup
 *   part only takes a `<div>`. Mantine's CSS targets classes, not the tag.
 * - The kit writes its own ARIA/state attributes: `id`, `aria-labelledby`
 *   (the title's id, from the first render, where Mantine adds it after an
 *   effect), `aria-modal` only while modal, `inert` while closing,
 *   `data-open`/`data-closed`/`data-nested*`, `role="presentation"` on the
 *   overlay and inner wrapper, and `--nested-dialogs` on the content.
 *   `aria-describedby` points at the body as Mantine's does once mounted.
 * - Mantine's `trapFocus`/`lockScroll` map to the kit's `modal`: both →
 *   `true` (inert page, scroll lock), `trapFocus` only → `"trap-focus"`,
 *   neither → `false`. `removeScrollProps` doesn't exist.
 * - `Modal.Stack`/`Drawer.Stack` (`stackId`) aren't ported: the kit stacks
 *   dialogs itself (the later one is on top and hears Escape).
 * - `scrollAreaComponent` isn't ported (Mantine's default renders none).
 */
import { getDefaultZIndex } from "../core/zIndex.ts"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Dialog } from "@effect/ui-kit"
import { ModalBaseClasses, OverlayClasses, PaperClasses } from "../core/classes.ts"
import { rgba } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type Mod,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  getRadius,
  getShadow,
  getSpacing,
  type MantineRadius,
  type MantineShadow,
  type MantineSpacing,
  rem
} from "../core/units.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"


export type ModalBaseSelector = "root" | "overlay" | "inner" | "content" | "header" | "title" | "close" | "body"

/** Options shared by `Modal`/`ModalRoot` and `Drawer`/`DrawerRoot`, as Mantine's `ModalBaseProps`. */
export interface ModalBaseOptions<Msg> extends BoxProps, ThemeProps {
  /** Distinguishes two modals rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the modal is open. The caller owns it. */
  readonly opened: boolean
  /** Sent when the modal asks to close: close button, Escape, outside press. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Sent once the close has finished (the kit waits for CSS transitions). */
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** Sent once the open has finished. */
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  /** Base id: the title is `${id}-title`, the body `${id}-body`. */
  readonly id?: string | undefined
  readonly keepMounted?: boolean | undefined
  /** `true` by default. */
  readonly trapFocus?: boolean | undefined
  /** `true` by default: focus goes back to what had it before the modal opened. */
  readonly returnFocus?: boolean | undefined
  /** `true` by default. */
  readonly closeOnEscape?: boolean | undefined
  /** `true` by default. */
  readonly closeOnClickOutside?: boolean | undefined
  /** `true` by default. */
  readonly lockScroll?: boolean | undefined
  /** `200` by default. */
  readonly zIndex?: number | string | undefined
  readonly shadow?: MantineShadow | undefined
  readonly padding?: MantineSpacing | undefined
}

/** What Mantine's `Overlay` takes through `overlayProps`. */
export interface ModalOverlayOptions extends BoxProps, StylesApiProps<"root"> {
  readonly backgroundOpacity?: number | undefined
  readonly color?: string | undefined
  readonly blur?: number | string | undefined
  readonly gradient?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly center?: boolean | undefined
}

/** The kit `Dialog` parts this port uses. */
export interface KitDialogParts {
  readonly open: boolean
  readonly portal: <B>(element: B) => B | undefined
  readonly backdrop: <B>(element: B) => B | undefined
  readonly viewport: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly title: <B>(element: B) => B
  readonly close: <B>(element: B) => B
}

/** What a compound part (`ModalOverlay`, `ModalContent`…) needs from its root. */
export interface ModalBaseContext<Msg> {
  readonly h: Html.H<Msg>
  /** `"Modal"` or `"Drawer"`: the static class prefix. */
  readonly name: string
  readonly theme: MantineTheme
  readonly unstyled: boolean
  readonly zIndex: number | string
  readonly baseId: string
  readonly getStyles: (selector: ModalBaseSelector, options?: { readonly className?: string | undefined; readonly style?: Html.Style | undefined }) => ResolvedStyles
  readonly dialog: KitDialogParts
  /** Mods and style the root component adds to the content (`data-full-screen`…). */
  readonly contentMod: Mod
  /** The radius the content's `Paper` gets. */
  readonly contentRadius: MantineRadius | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false

/** Per-part options: Mantine's `className`, `style` and `mod` on a compound part. */
export interface ModalPartOptions {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

const resolved = <Msg>(
  ctx: ModalBaseContext<Msg>,
  selector: ModalBaseSelector,
  options: ModalPartOptions
): ResolvedStyles => {
  const own = ctx.getStyles(selector, { className: options.className, style: options.style })
  const base = (ModalBaseClasses as Record<string, string>)[selector]
  return { ...own, className: cx(!ctx.unstyled && base, own.className) }
}

/** `ModalBaseOverlay` → Mantine's `Overlay`, fixed, on the kit's `backdrop`. */
export const modalBaseOverlay = <Msg>(
  ctx: ModalBaseContext<Msg>,
  options: ModalPartOptions & ModalOverlayOptions = {}
) => {
  const own = ctx.getStyles("overlay", { className: options.className, style: options.style })
  const { backgroundOpacity, blur, color, gradient, radius } = options
  const overlay = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "Overlay",
    classes: OverlayClasses,
    props: {
      theme: ctx.theme,
      unstyled: ctx.unstyled || options.unstyled,
      className: own.className,
      style: own.style as Html.Style,
      classNames: options.classNames,
      styles: options.styles,
      attributes: options.attributes,
      vars: options.vars
    },
    varsResolver: () => ({
      root: {
        "--overlay-bg": gradient ||
          ((color !== undefined || backgroundOpacity !== undefined) && rgba(color || "#000", backgroundOpacity ?? 0.6)) ||
          undefined,
        "--overlay-filter": blur ? `blur(${rem(blur)})` : undefined,
        "--overlay-radius": radius === undefined ? undefined : getRadius(radius),
        "--overlay-z-index": String(ctx.zIndex)
      }
    })
  })("root")
  return ctx.dialog.backdrop(
    applyBox(ctx.h.div, overlay, {
      mod: [{ center: options.center, fixed: true }, options.mod],
      box: options,
      theme: ctx.theme
    })
  )
}

/**
 * `ModalBaseContent`: the inner wrapper (kit `viewport`) around the content
 * (`Paper`, kit `popup`). Returns the content: `.children(...)` lands in it.
 */
export const modalBaseContent = <Msg>(
  ctx: ModalBaseContext<Msg>,
  options: ModalPartOptions & { readonly radius?: MantineRadius | undefined; readonly innerProps?: ModalPartOptions | undefined } = {}
) => {
  const content = resolved(ctx, "content", options)
  const inner = resolved(ctx, "inner", options.innerProps ?? {})
  const radius = options.radius ?? ctx.contentRadius
  // ModalBaseContent renders `Paper` with the content's classes and style.
  const paper = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "Paper",
    classes: PaperClasses,
    props: { theme: ctx.theme, unstyled: ctx.unstyled, className: content.className, style: content.style as Html.Style },
    varsResolver: () => ({
      root: { "--paper-radius": radius === undefined ? undefined : getRadius(radius), "--paper-shadow": getShadow(undefined) }
    })
  })("root")
  const popup = ctx.dialog.popup(
    applyBox(ctx.h.div, paper, { mod: [ctx.contentMod, options.mod], theme: ctx.theme })
      .attrs({ "aria-describedby": `${ctx.baseId}-body` })
  )
  return popup.forward((node) => ctx.dialog.viewport(applyBox(ctx.h.div, inner, { theme: ctx.theme })).children(node))
}

/** `ModalBaseHeader`: a `<header>`. */
export const modalBaseHeader = <Msg>(ctx: ModalBaseContext<Msg>, options: ModalPartOptions = {}) =>
  applyBox(ctx.h.header, resolved(ctx, "header", options), { mod: options.mod, theme: ctx.theme })

/** `ModalBaseTitle`: an `<h2>` with id `${id}-title`, the kit's `title` (labels the dialog). */
export const modalBaseTitle = <Msg>(ctx: ModalBaseContext<Msg>, options: ModalPartOptions = {}) =>
  ctx.dialog.title(
    applyBox(ctx.h.h2, resolved(ctx, "title", options), { mod: options.mod, theme: ctx.theme })
      .attr("id", `${ctx.baseId}-title`)
  )

/** `ModalBaseCloseButton`: Mantine's `CloseButton` on the kit's `close` part. */
export const modalBaseCloseButton = <Msg>(
  ctx: ModalBaseContext<Msg>,
  options: Omit<CloseButtonOptions<Msg>, "onPress"> = {}
) => {
  const own = resolved(ctx, "close", { className: options.className, style: options.style })
  return ctx.dialog.close(
    CloseButton(ctx.h, {
      ...options,
      theme: ctx.theme,
      unstyled: ctx.unstyled || options.unstyled,
      className: own.className,
      style: own.style as Html.Style
    })
  )
}

/** `ModalBaseBody`: a `<div>` with id `${id}-body`, which describes the dialog. */
export const modalBaseBody = <Msg>(ctx: ModalBaseContext<Msg>, options: ModalPartOptions = {}) =>
  applyBox(ctx.h.div, resolved(ctx, "body", options), { mod: options.mod, theme: ctx.theme })
    .attr("id", `${ctx.baseId}-body`)

/** Maps Mantine's ModalBase props to the kit `Dialog` and draws the root. */
export const modalBase = <Msg>(
  h: Html.H<Msg>,
  config: {
    readonly name: string
    readonly props: ModalBaseOptions<Msg> & { readonly theme: MantineTheme; readonly unstyled?: boolean | undefined }
    /** The root's resolved class and style (component vars), before ModalBase's own. */
    readonly root: ResolvedStyles
    readonly rootMod: Mod
    /** Box's `size` → `data-size`, as Mantine passes `size` through to the root. */
    readonly size?: string | number | undefined
    readonly contentMod: Mod
    readonly contentRadius: MantineRadius | undefined
    readonly getStyles: ModalBaseContext<Msg>["getStyles"]
    readonly children: (ctx: ModalBaseContext<Msg>) => View.Input<Msg>
  }
) => {
  const { props } = config
  const trapFocus = props.trapFocus !== false
  const lockScroll = props.lockScroll !== false
  const zIndex = props.zIndex ?? getDefaultZIndex("modal")
  const baseId = props.id ?? h.id(`mantine-${config.name}`, props.key)
  const { onClose, onEnterTransitionEnd, onExitTransitionEnd } = props
  const closeOnEscape = props.closeOnEscape !== false
  const closeOnClickOutside = props.closeOnClickOutside !== false
  const rootStyle = {
    ...config.root.style,
    "--mb-z-index": String(zIndex),
    "--mb-shadow": getShadow(props.shadow),
    "--mb-padding": getSpacing(props.padding)
  }
  return Dialog(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.opened,
      modal: trapFocus ? (lockScroll ? true : "trap-focus") : false,
      disablePointerDismissal: !closeOnClickOutside,
      keepMounted: props.keepMounted === true,
      finalFocus: props.returnFocus !== false
    },
    onEmit: {
      RequestedOpen: () => undefined,
      RequestedClose: ({ reason }) =>
        reason === "escape-key" && !closeOnEscape
          ? undefined
          : reason === "outside-press" && !closeOnClickOutside
          ? undefined
          : onClose,
      Settled: ({ open }) => (open ? onEnterTransitionEnd : onExitTransitionEnd)
    },
    view: (kit) => {
      const dialog = kit as unknown as KitDialogParts
      const ctx: ModalBaseContext<Msg> = {
        h,
        name: config.name,
        theme: props.theme,
        unstyled: props.unstyled === true,
        zIndex,
        baseId,
        getStyles: config.getStyles,
        dialog,
        contentMod: config.contentMod,
        contentRadius: config.contentRadius
      }
      const root = applyBox(h.div, { ...config.root, style: definedStyle(rootStyle) }, {
        size: config.size,
        mod: [config.rootMod, props.mod],
        box: props,
        theme: props.theme
      })
      return dialog.portal(root)?.children(config.children(ctx)) ?? h.text("")
    }
  })
}

const definedStyle = (style: Readonly<Record<string, string | undefined>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(style)) if (value !== undefined && value !== "") out[key] = value
  return out
}

export const isPresent = present
