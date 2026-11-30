/**
 * Popover — Mantine `Popover` (with `PopoverTarget` and `PopoverDropdown`)
 * on Effect UI, built on the `@effect/ui-kit` headless `Popover`.
 *
 * Upstream: `@mantine/core/components/Popover`. Same dropdown DOM
 * (`dropdown > children + [arrow]`), classes, data attributes
 * (`data-position`, `data-fixed`) and CSS variables (`--popover-radius`,
 * `--popover-shadow`), so Mantine's CSS styles it unchanged. The kit owns the
 * ids, ARIA, focus, dismissal (Escape, outside press, focus leaving) and the
 * placement; the caller owns `opened`:
 *
 *   Popover(h, {
 *     opened: model.filters,
 *     onChange: (opened) => opened ? Msg.RequestedOpenFilters() : Msg.RequestedCloseFilters(),
 *     position: "bottom-start",
 *     withArrow: true,
 *     children: (popover) => [
 *       PopoverTarget(popover, h.button.children("Filters")),
 *       PopoverDropdown(popover).children("…")
 *     ]
 *   })
 *
 * `PopoverTarget` takes the target's builder (a `<button>`, as the kit's
 * trigger requires) and returns it with the trigger applied. A press on it
 * asks to toggle: Mantine's controlled popover leaves the toggle to the
 * caller's own `onClick`, here it comes back through `onChange`/`onOpen`/
 * `onClose`. `PopoverDropdown` returns the dropdown: `.children(...)` lands
 * in it, before the arrow, as Mantine's `children`.
 *
 * Requests: `onChange(opened)` wins when given; otherwise `onOpen`/`onClose`.
 * `onDismiss` replaces `onClose` for an Escape or an outside press, as
 * Mantine calls both. `closeOnEscape: false` and `closeOnClickOutside: false`
 * drop those requests.
 *
 * Declared divergences:
 * - No portal and no Floating UI: the dropdown sits in the kit's top-layer
 *   portal, inside the kit's positioner (`position: absolute`, `left`/`top`
 *   written by the kit's `Positioning`), so Mantine's inline `top`, `left`
 *   and `z-index` aren't written, and the dropdown gets `position: relative`
 *   inline so the positioner takes its size (Mantine's CSS makes it
 *   `absolute`). Floating UI `middlewares` map to the kit's collision
 *   avoidance (flip + shift, always on); `hideDetached` to the kit's
 *   `data-anchor-hidden`. `width: "target"` is `var(--anchor-width)`.
 * - The dropdown stays in the page while closed, inside the kit's hidden
 *   portal (Mantine removes it unless `keepMounted`), so `PopoverDropdown`
 *   can return a builder.
 * - No `Transition`: the dropdown shows in its end state.
 * - The kit writes its own ids, `aria-*`, `data-open`/`data-closed`,
 *   `data-side`/`data-align`, and puts focus in the dropdown only with
 *   `trapFocus` (kit `initialFocus`), as Mantine. `returnFocus` is the kit's
 *   `finalFocus`.
 * - The target must be a `<button>` (kit trigger), not any element; the kit
 *   gives it `type="button"`.
 * - What `children` returns is wrapped in a `display: contents` `<div>` (a
 *   kit view returns one node); `withOverlay` draws its overlay there too.
 * - `withRoles: false`, `clickOutsideEvents`, `portalProps`, `positionDependencies`,
 *   `onPositionChange` and `preventPositionChangeWhenVisible` aren't ported.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Popover as KitPopover } from "@effect/ui-kit"
import { OverlayClasses, PopoverClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getShadow, type MantineRadius, type MantineShadow, rem } from "../core/units.ts"

export type PopoverSelector = "dropdown" | "arrow" | "overlay"

export type FloatingSide = "top" | "right" | "bottom" | "left"
export type FloatingPosition = FloatingSide | `${FloatingSide}-${"start" | "end"}`
export type ArrowPosition = "center" | "side"
export type PopoverWidth = "target" | number | (string & {})

/** Mantine's `FloatingPosition` as the kit's `side` and `align`. */
export const toPlacement = (position: FloatingPosition | undefined, fallback: FloatingSide) => {
  const [side, align] = (position ?? fallback).split("-") as [FloatingSide, "start" | "end" | undefined]
  return { side, align: align ?? "center" } as const
}

/** The kit's resolved `side` and `align` as Mantine's `data-position`. */
export const toPosition = (side: string, align: string): string => {
  const physical = side === "inline-start" ? "left" : side === "inline-end" ? "right" : side
  return align === "center" ? physical : `${physical}-${align}`
}

/** The reset a kit positioner that is itself a popover needs (the browser styles `[popover]`). */
export const popoverReset = "border:0;padding:0;background:transparent;color:inherit;overflow:visible"

const arrowBorder: Record<FloatingSide, Html.Style> = {
  left: { borderLeftColor: "transparent", borderBottomColor: "transparent", clipPath: "polygon(100% 0, 0 0, 100% 100%)" },
  right: { borderRightColor: "transparent", borderTopColor: "transparent", clipPath: "polygon(0 100%, 0 0, 100% 100%)" },
  top: { borderTopColor: "transparent", borderLeftColor: "transparent", clipPath: "polygon(0 100%, 100% 100%, 100% 0)" },
  bottom: { borderBottomColor: "transparent", borderRightColor: "transparent", clipPath: "polygon(0 100%, 0 0, 100% 0)" }
}
const radiusBySide: Record<FloatingSide, string> = {
  bottom: "borderTopLeftRadius",
  left: "borderTopRightRadius",
  right: "borderBottomLeftRadius",
  top: "borderBottomRightRadius"
}
const outerSide: Record<FloatingSide, FloatingSide> = { left: "right", right: "left", top: "bottom", bottom: "top" }

/**
 * Mantine's `getArrowPositionStyles`, for the side the kit resolved. The
 * centred arrow's offset along the edge is the kit's (`left`/`top` from its
 * `arrow` part); `start`/`end` keep Mantine's `arrowOffset`.
 */
export const arrowStyle = (options: {
  readonly side: string
  readonly align: string
  readonly arrowSize: number
  readonly arrowOffset: number
  readonly arrowRadius: number
  readonly arrowPosition: ArrowPosition
}): Html.Style => {
  const side = (toPosition(options.side, "center") as FloatingSide)
  const { arrowSize, arrowOffset, arrowRadius, arrowPosition, align } = options
  const along: Record<string, string> = {}
  if (align !== "center" && arrowPosition !== "center") {
    const vertical = side === "left" || side === "right"
    const key = vertical ? (align === "end" ? "bottom" : "top") : (align === "end" ? "right" : "left")
    along[key] = `${arrowOffset}px`
  }
  return {
    width: `${arrowSize}px`,
    height: `${arrowSize}px`,
    transform: "rotate(45deg)",
    position: "absolute",
    [radiusBySide[side]]: `${arrowRadius}px`,
    ...along,
    [outerSide[side]]: `${-arrowSize / 2}px`,
    ...arrowBorder[side]
  } as Html.Style
}

/** What a dropdown needs from the kit component under it (Popover, Menu, Combobox…). */
export interface FloatingParts {
  readonly side: string
  readonly align: string
  /** Wraps the dropdown in the kit's portal/positioner. */
  readonly wrap: <B>(popup: B) => any
  readonly popup: <B>(element: B) => B
  readonly arrow?: (<B>(element: B) => B) | undefined
}

/** Options every Mantine popover-based dropdown resolves. */
export interface DropdownConfig {
  readonly theme: MantineTheme
  readonly getStyles: GetStyles<any>
  readonly variant?: string | undefined
  readonly width?: PopoverWidth | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  readonly withArrow?: boolean | undefined
  readonly arrowSize: number
  readonly arrowOffset: number
  readonly arrowRadius: number
  readonly arrowPosition: ArrowPosition
}

export interface DropdownOptions extends BoxProps {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

/**
 * Mantine's `PopoverDropdown` markup on a kit popup: the dropdown builder,
 * with the arrow after the caller's children and the kit wrappers around.
 */
export const floatingDropdown = <Msg>(
  h: Html.H<Msg>,
  config: DropdownConfig,
  kit: FloatingParts,
  options: DropdownOptions & {
    /** Extra resolved classes on the dropdown (Menu's own dropdown class). */
    readonly extraClassName?: string | undefined
    readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
    readonly mod?: Mod | undefined
  } = {}
) => {
  const styles = config.getStyles("dropdown", { className: options.className, style: options.style })
  const width = config.width === "target" ? "var(--anchor-width)" : rem(config.width ?? "max-content")
  const dropdown = applyBox(
    h.div,
    {
      ...styles,
      className: options.extraClassName ? `${styles.className} ${options.extraClassName}` : styles.className,
      style: { ...styles.style, position: "relative", width }
    },
    {
      variant: config.variant,
      mod: [{ position: toPosition(kit.side, kit.align), fixed: config.floatingStrategy === "fixed" }, options.mod],
      box: options,
      theme: config.theme,
      attrs: options.attrs
    }
  )
  const arrowStyles = config.getStyles("arrow")
  const centred = kit.align === "center" || config.arrowPosition === "center"
  const arrow = () => {
    const element = applyBox(h.div, {
      ...arrowStyles,
      style: { ...arrowStyles.style, ...arrowStyle({ ...config, side: kit.side, align: kit.align }) as Record<string, string> }
    }, { theme: config.theme })
    return centred && kit.arrow ? kit.arrow(element) : element
  }
  return kit.popup(dropdown).forward((node: any) => kit.wrap(config.withArrow ? node.children(arrow()) : node))
}

export interface PopoverOptions<Msg> extends StylesApiProps<PopoverSelector>, ThemeProps {
  /** Distinguishes two popovers rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly opened: boolean
  /** Maps an open or close request to the caller's message. */
  readonly onChange?: ((opened: boolean) => Msg | undefined) | undefined
  readonly onOpen?: NoInfer<Msg> | undefined
  readonly onClose?: NoInfer<Msg> | undefined
  /** Sent for an Escape or an outside press, in place of `onClose`. */
  readonly onDismiss?: NoInfer<Msg> | undefined
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** `bottom` by default. */
  readonly position?: FloatingPosition | undefined
  /** Gap between target and dropdown in px, `8` by default. */
  readonly offset?: number | undefined
  /** `max-content` by default; `target` matches the target's width. */
  readonly width?: PopoverWidth | undefined
  readonly withArrow?: boolean | undefined
  /** `7` by default. */
  readonly arrowSize?: number | undefined
  /** `5` by default. */
  readonly arrowOffset?: number | undefined
  readonly arrowRadius?: number | undefined
  /** `side` by default. */
  readonly arrowPosition?: ArrowPosition | undefined
  /** `true` by default. */
  readonly closeOnClickOutside?: boolean | undefined
  /** `true` by default. */
  readonly closeOnEscape?: boolean | undefined
  /** Moves focus into the dropdown and keeps it there. `false` by default. */
  readonly trapFocus?: boolean | undefined
  /** Gives focus back to the target on close. `false` by default. */
  readonly returnFocus?: boolean | undefined
  readonly radius?: MantineRadius | undefined
  readonly shadow?: MantineShadow | undefined
  /** The dropdown isn't rendered and requests to open are dropped. */
  readonly disabled?: boolean | undefined
  readonly variant?: string | undefined
  /** `absolute` by default; `fixed` sets `data-fixed` and the kit's fixed positioning. */
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  readonly withOverlay?: boolean | undefined
  readonly overlayProps?: (BoxProps & { readonly className?: string | undefined; readonly style?: Html.Style | undefined; readonly zIndex?: number | string | undefined }) | undefined
  /** Accepted for API parity; the top layer needs no z-index. */
  readonly zIndex?: number | string | undefined
  readonly id?: string | undefined
  /** Mantine's `__staticSelector`: the static class prefix (`Popover`, `HoverCard`…). */
  readonly staticSelector?: string | undefined
  /** Target, dropdown and anything else, given the popover's context. */
  readonly children: (popover: PopoverContext<Msg>) => View.Input<Msg>
}

/** The kit `Popover` parts this port uses. */
interface KitPopoverParts {
  readonly open: boolean
  readonly side: string
  readonly align: string
  readonly trigger: <B>(options: {
    readonly element: B
    readonly openOnHover?: boolean | undefined
    readonly delay?: number | undefined
    readonly closeDelay?: number | undefined
    readonly disabled?: boolean | undefined
  }) => B
  readonly portal: <B>(element: B) => B | undefined
  readonly backdrop: <B>(element: B) => B | undefined
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
}

/** What `PopoverTarget` and `PopoverDropdown` need from their `Popover`. */
export interface PopoverContext<Msg> {
  readonly h: Html.H<Msg>
  readonly opened: boolean
  readonly config: DropdownConfig
  readonly kit: KitPopoverParts
  /** Set by HoverCard: the target opens on hover. */
  readonly hover?: { readonly delay: number; readonly closeDelay: number } | undefined
}

const defaultProps: Partial<PopoverOptions<unknown>> = {
  position: "bottom",
  offset: 8,
  arrowSize: 7,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  closeOnClickOutside: true,
  closeOnEscape: true,
  trapFocus: false,
  returnFocus: false,
  withOverlay: false,
  width: "max-content",
  staticSelector: "Popover"
}

export const popoverVars = (_: MantineTheme, { radius, shadow }: PopoverOptions<unknown>) => ({
  dropdown: {
    "--popover-radius": radius === undefined ? undefined : getRadius(radius),
    "--popover-shadow": getShadow(shadow)
  }
})

/** Shared by Popover and HoverCard: resolves props and draws the kit `Popover`. */
export const popoverRoot = <Msg>(
  h: Html.H<Msg>,
  options: PopoverOptions<Msg>,
  hover?: { readonly delay: number; readonly closeDelay: number }
) => {
  const props = useProps(options.staticSelector ?? "Popover", defaultProps as Partial<PopoverOptions<Msg>>, options)
  const getStyles = createStyles<PopoverSelector, typeof props & BoxProps>({
    name: props.staticSelector ?? "Popover",
    classes: PopoverClasses,
    props,
    varsResolver: popoverVars as any,
    rootSelector: "dropdown"
  })
  const { side, align } = toPlacement(props.position, "bottom")
  const arrowSize = props.arrowSize ?? 7
  const request = (opened: boolean, dismissed: boolean): Msg | undefined =>
    props.onChange !== undefined
      ? props.onChange(opened)
      : opened
      ? props.onOpen
      : dismissed && props.onDismiss !== undefined
      ? props.onDismiss
      : props.onClose
  return KitPopover(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.opened && props.disabled !== true,
      modal: props.trapFocus ? "trap-focus" : false,
      keepMounted: true,
      initialFocus: props.trapFocus === true,
      finalFocus: props.returnFocus === true,
      side,
      align,
      sideOffset: (props.offset ?? 8) + (props.withArrow ? arrowSize / 2 : 0),
      positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute",
      ...(props.id === undefined ? {} : { id: `${props.id}-dropdown` })
    },
    onEmit: {
      RequestedOpen: () => (props.disabled === true || props.opened ? undefined : request(true, false)),
      RequestedClose: ({ reason }) =>
        !props.opened
          ? undefined
          : reason === "escape-key"
          ? (props.closeOnEscape === false ? undefined : request(false, true))
          : reason === "outside-press"
          ? (props.closeOnClickOutside === false ? undefined : request(false, true))
          : request(false, false),
      Settled: ({ open }) => (open ? props.onEnterTransitionEnd : props.onExitTransitionEnd)
    },
    view: (parts) => {
      const kit = parts as unknown as KitPopoverParts
      const ctx: PopoverContext<Msg> = {
        h,
        opened: props.opened,
        kit,
        hover,
        config: {
          theme: props.theme,
          getStyles,
          variant: props.variant,
          width: props.width,
          floatingStrategy: props.floatingStrategy,
          withArrow: props.withArrow,
          arrowSize,
          arrowOffset: props.arrowOffset ?? 5,
          arrowRadius: props.arrowRadius ?? 0,
          arrowPosition: props.arrowPosition ?? "side"
        }
      }
      const overlay = props.withOverlay && props.opened
        ? (() => {
          const { className, style, zIndex, ...box } = props.overlayProps ?? {}
          const own = getStyles("overlay", { className, style })
          const styles = createStyles<"root", ThemeProps & BoxProps>({
            name: "Overlay",
            classes: OverlayClasses,
            props: { theme: props.theme, className: own.className, style: own.style as Html.Style },
            varsResolver: () => ({ root: { "--overlay-z-index": String(zIndex ?? 200) } })
          })("root")
          return applyBox(h.div, styles, { box, theme: props.theme })
        })()
        : undefined
      const content = props.children(ctx)
      return h.div.style({ display: "contents" }).children(content, overlay)
    }
  })
}

/** Mantine's `Popover`: the caller's target and dropdown, given the popover's context. */
export const Popover = <Msg>(h: Html.H<Msg>, options: PopoverOptions<Msg>) => popoverRoot(h, options)

/**
 * Mantine's `PopoverTarget`: applies the kit's trigger to the target's
 * builder. A press asks to toggle the dropdown.
 */
export const PopoverTarget = <Msg, B extends View.PartTarget<"button">>(
  popover: PopoverContext<Msg>,
  element: B
): ReturnType<B["attr"]> =>
  popover.kit.trigger({
    element,
    ...(popover.hover === undefined
      ? {}
      : { openOnHover: true, delay: popover.hover.delay, closeDelay: popover.hover.closeDelay })
  }) as unknown as ReturnType<B["attr"]>

/**
 * Mantine's `PopoverDropdown`: returns the dropdown, `.children(...)` lands
 * in it before the arrow.
 */
export const PopoverDropdown = <Msg>(popover: PopoverContext<Msg>, options: DropdownOptions = {}) => {
  const { h, kit } = popover
  return floatingDropdown(h, popover.config, {
    side: kit.side,
    align: kit.align,
    popup: kit.popup,
    arrow: kit.arrow,
    wrap: (popup) => kit.portal(h.div)!.children(kit.positioner(h.div).children(popup as any))
  }, options)
}
