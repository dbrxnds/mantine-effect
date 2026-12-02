/**
 * ModalBase — the shared base of Mantine's `Modal` and `Drawer` on Effect UI,
 * built on the `@effect/ui-kit` headless `Dialog`.
 *
 * Upstream: `@mantine/core/components/ModalBase` (`ModalBase`,
 * `ModalBaseOverlay`, `ModalBaseContent`, `ModalBaseHeader`,
 * `ModalBaseTitle`, `ModalBaseCloseButton`, `ModalBaseBody`) and the
 * `ModalStack`/`DrawerStack` contexts. Same DOM
 * (`root > overlay + inner > content > header(title, close) + body`),
 * classes, data attributes, CSS variables (`--mb-z-index`, `--mb-shadow`,
 * `--mb-padding`) and inline transition styles, so Mantine's CSS styles it
 * unchanged.
 *
 * The kit's parts land on Mantine's elements: `portal` on the root,
 * `backdrop` on the overlay, `viewport` on the inner wrapper, `popup` on the
 * content, `title` on the title and `close` on the close button. The kit
 * owns focus (trap, initial focus, return focus), the scroll lock, the
 * inert page behind, Escape and outside presses; the caller owns `opened`
 * and hears every close request as `onClose`.
 *
 * Transitions are Mantine's: the content with `transitionProps` (Modal:
 * `fade-down` 200ms, Drawer: a slide from its side), the overlay with a fade
 * of the same duration, each through the headless `Transition`; the kit
 * keeps the dialog shown until both exits end (`holdExit`), and
 * `onEnterTransitionEnd`/`onExitTransitionEnd` follow the content's.
 *
 * Stacks: inside `ModalStack`/`DrawerStack`, a modal with a `stackId` joins
 * the stack when it opens. The last one opened is the current one: only it
 * shows its overlay and hears Escape and keeps focus; the others are
 * `data-hidden`, and z-indexes follow the order of opening
 * (`calc(maxZIndex + index + 1)`), as Mantine's stack context does.
 *
 * Declared divergences (shared by Modal and Drawer):
 * - Composition (2): the compound parts take the context the root hands its
 *   `children` function; the per-part `transitionProps` of the overlay and
 *   the content, and the overlay's `visible`, are root options
 *   (`overlayTransitionProps`, `contentTransitionProps`, `overlayVisible`),
 *   since the kit dialog's exit (`holdExit`) is decided before the parts
 *   draw. `scrollAreaComponent` is a function given the content's `style`
 *   and `children`; `Modal`/`Drawer` apply it, compound content applies it
 *   with `modalScrollArea(modal, children)`. A stack is the
 *   `ModalStack`/`DrawerStack` component around the modals.
 * - Top layer (3): no portal: the root is the kit's portal, a
 *   `popover="manual"` element in the top layer (the kit's inline box reset
 *   added to its style, and a transparent blocker layer as its first child
 *   while `trapFocus && lockScroll`). `withinPortal`/`portalProps` don't
 *   exist; `removeScrollProps` neither (the kit locks the scroll). Mantine's
 *   `trapFocus`/`lockScroll` map to the kit's `modal`: both → `true`,
 *   `trapFocus` only → `"trap-focus"`, neither → `false`.
 * - Element changes the kit requires (5): the content is a `<div
 *   role="dialog">`, not a `<section>` (the kit's popup part only takes a
 *   `<div>`). The kit writes its own ids/ARIA (`aria-labelledby` from the
 *   first render, `aria-modal` only while modal, `inert` while closing),
 *   `data-open`/`data-closed`/`data-nested*`, `role="presentation"` on the
 *   overlay and inner wrapper, and `--nested-dialogs` on the content.
 */
import { UiSchema, View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Dialog } from "@effect/ui-kit"
import { Schema } from "effect"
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
import type { MantineTransition } from "../core/transitionStyles.ts"
import {
  getRadius,
  getShadow,
  getSpacing,
  type MantineRadius,
  type MantineShadow,
  type MantineSpacing,
  rem
} from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { CloseButton, type CloseButtonOptions } from "./CloseButton.ts"
import { type TransitionOverride, type TransitionState, withTransition } from "./Popover.ts"

export type ModalBaseSelector = "root" | "overlay" | "inner" | "content" | "header" | "title" | "close" | "body"

/** Options shared by `Modal`/`ModalRoot` and `Drawer`/`DrawerRoot`, as Mantine's `ModalBaseProps`. */
export interface ModalBaseOptions<Msg> extends BoxProps, ThemeProps {
  /** Distinguishes two modals rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the modal is open. The caller owns it. */
  readonly opened: boolean
  /** Sent when the modal asks to close: close button, Escape, outside press. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Sent once the content's exit transition has ended. */
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** Sent once the content's enter transition has ended. */
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  /** Base id: the title is `${id}-title`, the body `${id}-body`. */
  readonly id?: string | undefined
  /** The content stays in the DOM while closed, hidden. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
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
  /** The content's transition, Mantine's `transitionProps`. */
  readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  /** `ModalOverlay`'s own `transitionProps` (the overlay always fades). */
  readonly overlayTransitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  /** `ModalContent`'s own `transitionProps`. */
  readonly contentTransitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  /** `ModalOverlay`'s `visible`: the overlay shows while this is true (`opened` by default). */
  readonly overlayVisible?: boolean | undefined
  /** The modal's id in a `ModalStack`/`DrawerStack`. */
  readonly stackId?: string | undefined
  /** Wraps the content's children, Mantine's `scrollAreaComponent` (none by default). */
  readonly scrollAreaComponent?:
    | ((options: { readonly style: Html.Style; readonly children: View.Input<Msg> }) => View.Input<Msg>)
    | undefined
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
  /** The style of the content's scroll wrapper (`maxHeight` or `height`). */
  readonly scrollStyle: Html.Style
  readonly scrollAreaComponent: ModalBaseOptions<Msg>["scrollAreaComponent"]
  readonly overlay: TransitionState
  readonly content: TransitionState
  /** Not the stack's current modal: the content is `data-hidden`. */
  readonly hidden: boolean
  /** Mantine's `FocusTrap` is active: it focuses a `[data-autofocus]` element first. */
  readonly trapFocus: boolean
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

/** `ModalBaseOverlay` → Mantine's `Overlay`, fixed, on the kit's `backdrop`, with its fade. */
export const modalBaseOverlay = <Msg>(
  ctx: ModalBaseContext<Msg>,
  options: ModalPartOptions & ModalOverlayOptions = {}
) => {
  if (!ctx.overlay.render) return null
  const own = ctx.getStyles("overlay", { className: options.className, style: options.style })
  const { backgroundOpacity, blur, color, gradient, radius } = options
  const overlay = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "Overlay",
    classes: OverlayClasses,
    props: {
      theme: ctx.theme,
      unstyled: ctx.unstyled || options.unstyled,
      className: own.className,
      style: {
        ...(own.style as Html.Style),
        ...ctx.overlay.styles,
        ...(ctx.overlay.hold ? { pointerEvents: "none" } : {})
      } as Html.Style,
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
  ) ?? null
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
    props: {
      theme: ctx.theme,
      unstyled: ctx.unstyled,
      className: content.className,
      style: {
        ...(content.style as Html.Style),
        // Only while the overlay outlives the content: Mantine has no content left.
        ...(ctx.content.render ? ctx.content.styles : { display: "none" })
      } as Html.Style
    },
    varsResolver: () => ({
      root: { "--paper-radius": radius === undefined ? undefined : getRadius(radius), "--paper-shadow": getShadow(undefined) }
    })
  })("root")
  const popup = ctx.dialog.popup(
    applyBox(ctx.h.div, paper, { mod: [ctx.contentMod, { hidden: ctx.hidden }, options.mod], theme: ctx.theme })
      .attrs({ "aria-describedby": `${ctx.baseId}-body` })
  )
  return popup.forward((node) =>
    ctx.dialog.viewport(applyBox(ctx.h.div, inner, { theme: ctx.theme })).children(
      ctx.trapFocus ? markAutofocus(View.build(node, [])) : node
    )
  )
}

/**
 * Mantine's `FocusTrap` focuses a `[data-autofocus]` element first; the
 * kit's dialog looks for `[autofocus]`: the elements the content draws with
 * `data-autofocus` get `autofocus` too (not those inside a child component,
 * which the view doesn't hold).
 */
const markAutofocus = <N extends View.Node<any, any>>(node: N): N => {
  if (node._tag !== "Element") return node
  const element = node as unknown as View.Element<any, any>
  const marked = element.attrs["data-autofocus"] !== undefined && element.attrs["data-autofocus"] !== "false" &&
    element.attrs.autofocus === undefined
  return {
    ...element,
    attrs: marked ? { ...element.attrs, autofocus: "" } : element.attrs,
    children: element.children.map(markAutofocus)
  } as unknown as N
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

// ---------------------------------------------------------------------------
// Stacks (Mantine's ModalStack / DrawerStack contexts)
// ---------------------------------------------------------------------------

const StackEntry = Schema.Struct({ id: Schema.String, zIndex: Schema.NullOr(Schema.Number) })
const StackMessage = UiSchema.TaggedEnum({ ChangedOpenModals: { entries: Schema.Array(StackEntry) } })
const StackShared = Schema.Struct({ stack: Schema.Array(Schema.String), maxZIndex: Schema.Number })

/** The stack's state: the open modals in the order they opened, and the highest z-index. */
export interface StackState {
  readonly stack: ReadonlyArray<string>
  readonly maxZIndex: number
}

const makeStack = <const Name extends string>(name: Name) => {
  const Stack = Html.component({
    name,
    model: StackShared,
    message: StackMessage,
    shares: {
      value: ({ model }) => model,
      schema: StackShared,
      collects: {
        schema: Schema.NullOr(StackEntry),
        onChange: (collected) =>
          StackMessage.ChangedOpenModals({
            entries: collected.filter((entry): entry is typeof StackEntry.Type => entry !== null)
          })
      }
    },
    restore: false
  }).make({
    init: () => ({ stack: [], maxZIndex: getDefaultZIndex("modal") }),
    update: ($, { entries }) => {
      const ids = entries.map((entry) => entry.id)
      const kept = $.model.stack.filter((id) => ids.includes(id))
      const added = ids.filter((id) => !kept.includes(id))
      const zIndexes = entries.filter((entry) => added.includes(entry.id)).map((entry) => entry.zIndex)
        .filter((z): z is number => z !== null)
      return $.evolve({ stack: [...kept, ...added], maxZIndex: Math.max($.model.maxZIndex, ...zIndexes) })
    }
  })
  const Member = Html.component({
    name: `${name}Member`,
    props: Schema.Struct({ id: Schema.String, opened: Schema.Boolean, zIndex: Schema.NullOr(Schema.Number) }),
    model: Schema.Null,
    message: Schema.Never,
    reads: {
      stack: {
        owner: Stack,
        optional: true,
        report: (_, props) => (props.opened ? { id: props.id, zIndex: props.zIndex } : null)
      }
    },
    restore: false
  }).make({
    init: () => null,
    update: ($) => $.model,
    parts: (p) => ({ stack: p.reads.stack as StackState | undefined })
  })
  return { Stack, Member }
}

const modalStack = makeStack("ModalStack")
const drawerStack = makeStack("DrawerStack")

export interface ModalStackOptions<Msg> {
  readonly key?: string | undefined
  /** The modals of the stack, each with its `stackId`. */
  readonly children: View.Input<Msg>
}

const stackView = (owner: typeof modalStack.Stack) => <Msg>(h: Html.H<Msg>, options: ModalStackOptions<Msg>): View.Child<Msg> =>
  owner(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: {},
    view: () => h.div.style({ display: "contents" }).children(options.children)
  }) as unknown as View.Child<Msg>

/** Mantine's `Modal.Stack`: the modals with a `stackId` inside it stack in the order they open. */
export const ModalStack = stackView(modalStack.Stack)
/** Mantine's `Drawer.Stack`. */
export const DrawerStack = stackView(drawerStack.Stack as unknown as typeof modalStack.Stack)

// ---------------------------------------------------------------------------
// The root
// ---------------------------------------------------------------------------

/** Maps Mantine's ModalBase props to transitions and the kit `Dialog`, and draws the root. */
export const modalBase = <Msg>(
  h: Html.H<Msg>,
  config: {
    readonly name: "Modal" | "Drawer"
    readonly props: ModalBaseOptions<Msg> & { readonly theme: MantineTheme; readonly unstyled?: boolean | undefined }
    /** The root's resolved class and style (component vars), before ModalBase's own. */
    readonly root: ResolvedStyles
    readonly rootMod: Mod
    /** Box's `size` → `data-size`, as Mantine passes `size` through to the root. */
    readonly size?: string | number | undefined
    readonly contentMod: Mod
    readonly contentRadius: MantineRadius | undefined
    readonly scrollStyle: Html.Style
    /** The content's transition when `transitionProps` names none (`pop` in ModalBase; Modal and Drawer set theirs). */
    readonly transition: MantineTransition | (string & {})
    readonly getStyles: ModalBaseContext<Msg>["getStyles"]
    readonly children: (ctx: ModalBaseContext<Msg>) => View.Input<Msg>
  }
): View.Child<Msg> => {
  const { props } = config
  const key = props.key ?? ""
  const draw = (stack: StackState | undefined) => {
    const inStack = stack !== undefined && props.stackId !== undefined
    const currentId = inStack ? stack.stack[stack.stack.length - 1] : undefined
    const current = !inStack || currentId === props.stackId
    const trapFocus = props.trapFocus !== false && current
    const lockScroll = props.lockScroll !== false
    const closeOnEscape = props.closeOnEscape !== false && current
    const closeOnClickOutside = props.closeOnClickOutside !== false
    const zIndex: number | string = inStack
      ? `calc(${stack.maxZIndex} + ${stack.stack.indexOf(props.stackId!)} + 1)`
      : props.zIndex ?? getDefaultZIndex("modal")
    const baseId = props.id ?? h.id(`mantine-${config.name}`, props.key)
    const transitionProps = props.transitionProps ?? {}
    const contentTransition = { ...transitionProps, ...props.contentTransitionProps }
    const overlayTransition = {
      duration: 200,
      timingFunction: "ease",
      ...transitionProps,
      ...(inStack ? { duration: 0 } : {}),
      ...props.overlayTransitionProps
    }
    const overlayMounted = props.overlayVisible ?? (inStack ? props.opened && current : props.opened)
    const rootStyle = {
      ...config.root.style,
      "--mb-z-index": String(zIndex),
      "--mb-shadow": getShadow(props.shadow),
      "--mb-padding": getSpacing(props.padding)
    }
    return withTransition(h, {
      key: `${key}overlay`,
      mounted: overlayMounted,
      ...overlayTransition,
      respectReducedMotion: props.theme.respectReducedMotion === true,
      transition: "fade",
      duration: overlayTransition.duration ?? 200,
      keepMounted: props.keepMounted,
      keepMountedMode: props.keepMountedMode,
      view: (overlay) =>
        withTransition(h, {
          key: `${key}content`,
          mounted: props.opened,
          ...contentTransition,
          respectReducedMotion: props.theme.respectReducedMotion === true,
          transition: contentTransition.transition ?? config.transition,
          duration: contentTransition.duration ?? 250,
          keepMounted: props.keepMounted,
          keepMountedMode: props.keepMountedMode,
          onEntered: contentTransition.onEntered ?? props.onEnterTransitionEnd,
          onExited: contentTransition.onExited ?? props.onExitTransitionEnd,
          view: (content) =>
            Dialog(h, {
              ...(props.key === undefined ? {} : { key: props.key }),
              props: {
                open: props.opened,
                modal: trapFocus ? (lockScroll ? true : "trap-focus") : false,
                disablePointerDismissal: !closeOnClickOutside,
                keepMounted: true,
                // Mantine's FocusTrap moves focus in only while it traps it, and
                // `useFocusReturn` gives it back only then (`trapFocus && returnFocus`).
                initialFocus: trapFocus,
                finalFocus: trapFocus && props.returnFocus !== false,
                holdExit: content.hold || overlay.hold,
                nested: inStack ? false : undefined
              } as any,
              onEmit: {
                RequestedOpen: () => undefined,
                RequestedClose: ({ reason }) =>
                  (reason === "escape-key" || reason === "close-watcher") && !closeOnEscape
                    ? undefined
                    : reason === "outside-press" && !closeOnClickOutside
                    ? undefined
                    : reason === "focus-out"
                    ? undefined
                    : props.onClose,
                Settled: () => undefined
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
                  contentRadius: config.contentRadius,
                  scrollStyle: config.scrollStyle,
                  scrollAreaComponent: props.scrollAreaComponent,
                  overlay,
                  content,
                  hidden: inStack && props.opened && !current,
                  trapFocus
                }
                const root = applyBox(h.div, { ...config.root, style: definedStyle(rootStyle) }, {
                  size: config.size,
                  mod: [config.rootMod, { "offset-scrollbars": props.scrollAreaComponent !== undefined }, props.mod],
                  box: props,
                  theme: props.theme
                })
                return dialog.portal(root)?.children(
                  overlay.render || content.render ? config.children(ctx) : null
                ) ?? h.text("")
              }
            }) as any
        })
    })
  }
  if (props.stackId === undefined) return draw(undefined) as unknown as View.Child<Msg>
  const member = config.name === "Modal" ? modalStack.Member : drawerStack.Member
  return (member as typeof modalStack.Member)(h, {
    key: `${key}stack`,
    props: {
      id: props.stackId,
      opened: props.opened,
      zIndex: typeof props.zIndex === "number" ? props.zIndex : props.zIndex === undefined ? getDefaultZIndex("modal") : null
    },
    view: (parts) => draw(parts.stack) as any
  }) as unknown as View.Child<Msg>
}

/** The content's children inside `scrollAreaComponent`, when the root has one. */
export const modalScrollArea = <Msg>(ctx: ModalBaseContext<Msg>, children: View.Input<Msg>): View.Input<Msg> =>
  ctx.scrollAreaComponent === undefined ? children : ctx.scrollAreaComponent({ style: ctx.scrollStyle, children })

const definedStyle = (style: Readonly<Record<string, string | undefined>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(style)) if (value !== undefined && value !== "") out[key] = value
  return out
}

export const isPresent = present
