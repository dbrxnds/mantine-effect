/**
 * Popover — Mantine `Popover` (with `PopoverTarget`, `PopoverDropdown` and
 * `PopoverContextMenu`) on Effect UI, built on the `@effect/ui-kit` headless
 * `Popover`, and the floating helpers the other overlays share (the dropdown
 * markup, Mantine's arrow, transitions around a kit popup, the hover engine
 * of HoverCard and Tooltip, delay groups).
 *
 * Upstream: `@mantine/core/components/Popover`. Same dropdown DOM
 * (`dropdown > children + [arrow]`), classes, data attributes
 * (`data-position`, `data-fixed`), CSS variables (`--popover-radius`,
 * `--popover-shadow`) and inline styles (transition styles, `z-index`,
 * `width`, the arrow's), so Mantine's CSS styles it unchanged. The kit owns
 * the ids, ARIA, focus (trap, return), dismissal (Escape, outside press)
 * and the placement; the caller owns `opened`:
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
 * `PopoverTarget` takes the target's builder (any element) and returns it
 * with Mantine's target attributes (`id`, `aria-haspopup`, `aria-expanded`,
 * `aria-controls`). A press on it asks to toggle through `onChange`.
 * `PopoverDropdown` returns the dropdown: `.children(...)` lands in it,
 * before the arrow, as Mantine's `children`. `PopoverContextMenu` opens the
 * dropdown at the pointer on a right click or a long press.
 *
 * Callbacks, as Mantine's controlled popover: `onChange(opened)` is the
 * request (target press, Escape, outside press); Escape and an outside
 * press send `onDismiss` instead when it's given (one event, one message:
 * Mantine calls both); `onOpen`/`onClose` report that `opened` changed. `closeOnEscape: false` and `closeOnClickOutside: false` drop
 * those requests. `transitionProps` (`transition`, `duration`,
 * `exitDuration`, `timingFunction`, `enterDelay`, `exitDelay`, and the
 * `onEnter`/`onEntered`/`onExit`/`onExited` messages), `keepMounted` and
 * `keepMountedMode` are Mantine's: the dropdown animates in and out with
 * the headless `Transition`, and the kit keeps the popup shown through the
 * exit (`holdExit`).
 *
 * Declared divergences:
 * - State ownership (1): the caller owns `opened`; `defaultOpened` isn't
 *   ported.
 * - Composition (2): the target and the dropdown are parts of a context
 *   handed to `children`; what `children` returns is wrapped in a
 *   `display: contents` `<div>` (a kit view returns one node).
 * - Top layer (3): no portal and no Floating UI. The dropdown sits in the
 *   kit's portal and positioner (`popover="manual"`, placed by the kit's
 *   `Positioning`), so Mantine's inline `top`/`left` aren't written and the
 *   dropdown gets `position: relative` inline so the positioner takes its
 *   size (Mantine's CSS makes it `absolute` against the page).
 *   `withinPortal`/`portalProps` don't exist. Floating UI `middlewares` map
 *   to the kit's collision avoidance (`flip` → flip the side, `shift` →
 *   shift along the edge, `size` → `max-width`/`max-height` from the kit's
 *   `--available-*`); `inline` and `preventPositionChangeWhenVisible` have
 *   no kit equivalent. `width: "target"` is `var(--anchor-width)`.
 *   `hideDetached` hides the dropdown while the kit reports
 *   `data-anchor-hidden`. Outside presses are the kit's
 *   (`clickOutsideEvents`/`clickOutsideCapture` don't exist), and the kit
 *   writes its own ids and ARIA on the dropdown (`withRoles: false` can't
 *   remove them). Escape is the kit's too: its dismissal stack hears it on
 *   the document and closes the topmost layer wherever focus is, where
 *   Mantine hears it only inside the dropdown (`onKeyDownCapture`).
 *
 * Focus around the kit's, as Mantine's dropdown does (`TrackDropdownFocus`):
 * with `trapFocus`, the first `[data-autofocus]` element takes the initial
 * focus, and Escape inside the dropdown gives focus back to the element
 * focused when it opened, whatever `returnFocus` says.
 */
import { Command, Component, Mount, Subscription, UiSchema, View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Dismissal, Popover as KitPopover, Positioning } from "@effect/ui-kit"
import { Duration, Effect, Queue, Schema, Stream } from "effect"
import { PopoverClasses } from "../core/classes.ts"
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
import { getTransitionStyles, type MantineTransition } from "../core/transitionStyles.ts"
import { getRadius, getShadow, type MantineRadius, type MantineShadow, rem } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Overlay, type OverlayOptions } from "./Overlay.ts"
import { Transition, TransitionStatusSchema } from "./Transition.ts"

export type PopoverSelector = "dropdown" | "arrow" | "overlay"

export type FloatingSide = "top" | "right" | "bottom" | "left"
export type FloatingPosition = FloatingSide | `${FloatingSide}-${"start" | "end"}`
export type ArrowPosition = "center" | "side" | "merge"
export type PopoverWidth = "target" | number | (string & {}) | null

// ---------------------------------------------------------------------------
// Placement and arrow helpers
// ---------------------------------------------------------------------------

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

/** Floating UI's `offset`: the gap, or the gap and the move along the edge. */
export interface FloatingAxesOffsets {
  readonly mainAxis?: number | undefined
  readonly crossAxis?: number | undefined
  readonly alignmentAxis?: number | null | undefined
}

/** Mantine's `middlewares`, as far as the kit's collision avoidance has them. */
export interface FloatingMiddlewares {
  readonly shift?: boolean | { readonly padding?: number | undefined } | undefined
  readonly flip?: boolean | { readonly padding?: number | undefined } | undefined
  /** Accepted for API parity: the kit places against the anchor's box. */
  readonly inline?: boolean | undefined
  /** Limits the dropdown to the space the kit measures (`--available-width`/`--available-height`). */
  readonly size?: boolean | undefined
}

/** Maps Mantine's `offset` and `middlewares` to the kit's positioning props. */
export const toPositioning = (options: {
  readonly offset: number | FloatingAxesOffsets | undefined
  readonly withArrow?: boolean | undefined
  readonly arrowSize: number
  readonly middlewares?: FloatingMiddlewares | undefined
  /** Floating UI `shift`'s padding: 5 in Popover, 8 in Tooltip. */
  readonly shiftPadding: number
}) => {
  const { offset, middlewares } = options
  const main = typeof offset === "number" ? offset : offset?.mainAxis ?? 0
  const cross = typeof offset === "number" ? 0 : offset?.alignmentAxis ?? offset?.crossAxis ?? 0
  const flip = middlewares?.flip ?? true
  const shift = middlewares?.shift ?? true
  const padding = (typeof shift === "object" ? shift.padding : undefined) ??
    (typeof flip === "object" ? flip.padding : undefined) ?? options.shiftPadding
  return {
    sideOffset: main + (options.withArrow && typeof offset === "number" ? options.arrowSize / 2 : 0),
    alignOffset: cross,
    collisionPadding: padding,
    collisionAvoidance: {
      side: flip === false ? "none" : "flip",
      align: shift === false ? "none" : "shift",
      fallbackAxisSide: "none"
    }
  } as const
}

/** React's inline number: `px`, with a bare `0`. */
const px = (value: number) => (value === 0 ? "0" : `${value}px`)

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

/** Mantine's `getMergeArrowStyles` (left to right). */
const mergeArrowStyle = (side: FloatingSide, align: "start" | "end", arrowSize: number): Html.Style => {
  const base = { width: px(arrowSize), height: px(arrowSize), position: "absolute" }
  const start = align === "start"
  if (side === "bottom") {
    return {
      ...base,
      top: px(-arrowSize),
      [start ? "left" : "right"]: "0",
      clipPath: start ? "polygon(0% 0%, 0% 100%, 100% 100%)" : "polygon(100% 0%, 0% 100%, 100% 100%)"
    } as Html.Style
  }
  if (side === "top") {
    return {
      ...base,
      bottom: px(-arrowSize),
      [start ? "left" : "right"]: "0",
      clipPath: start ? "polygon(0% 0%, 100% 0%, 0% 100%)" : "polygon(0% 0%, 100% 0%, 100% 100%)"
    } as Html.Style
  }
  if (side === "left") {
    return {
      ...base,
      right: px(-arrowSize),
      [start ? "top" : "bottom"]: "0",
      clipPath: start ? "polygon(0% 0%, 100% 0%, 0% 100%)" : "polygon(0% 0%, 0% 100%, 100% 100%)"
    } as Html.Style
  }
  return {
    ...base,
    left: px(-arrowSize),
    [start ? "top" : "bottom"]: "0",
    clipPath: start ? "polygon(0% 0%, 100% 0%, 100% 100%)" : "polygon(100% 0%, 0% 100%, 100% 100%)"
  } as Html.Style
}

/**
 * Mantine's `getArrowPositionStyles`, for the side the kit resolved. The
 * centred arrow's offset along the edge is the kit's (`left`/`top` from its
 * measurement); `start`/`end` keep Mantine's `arrowOffset`.
 */
export const arrowStyle = (options: {
  readonly side: string
  readonly align: string
  readonly arrowSize: number
  readonly arrowOffset: number
  readonly arrowRadius: number
  readonly arrowPosition: ArrowPosition
}): Html.Style => {
  const side = toPosition(options.side, "center") as FloatingSide
  const { arrowSize, arrowOffset, arrowRadius, arrowPosition, align } = options
  if (arrowPosition === "merge" && align !== "center") {
    return mergeArrowStyle(side, align as "start" | "end", arrowSize)
  }
  const along: Record<string, string> = {}
  if (align !== "center" && arrowPosition !== "center") {
    const vertical = side === "left" || side === "right"
    const key = vertical ? (align === "end" ? "bottom" : "top") : (align === "end" ? "right" : "left")
    along[key] = px(arrowOffset)
  }
  return {
    width: px(arrowSize),
    height: px(arrowSize),
    transform: "rotate(45deg)",
    position: "absolute",
    [radiusBySide[side]]: px(arrowRadius),
    ...along,
    [outerSide[side]]: px(-arrowSize / 2),
    ...arrowBorder[side]
  } as Html.Style
}

/** Mantine's `getArrowMergeDropdownStyles`: the dropdown's corner the merged arrow replaces. */
export const mergeDropdownStyle = (side: string, align: string): Html.Style | undefined => {
  if (align === "center") return undefined
  const physical = toPosition(side, "center")
  const start = align === "start"
  if (physical === "bottom") return start ? { borderTopLeftRadius: "0" } : { borderTopRightRadius: "0" }
  if (physical === "top") return start ? { borderBottomLeftRadius: "0" } : { borderBottomRightRadius: "0" }
  if (physical === "left") return start ? { borderTopRightRadius: "0" } : { borderBottomRightRadius: "0" }
  return start ? { borderTopLeftRadius: "0" } : { borderBottomLeftRadius: "0" }
}

/** The kit's centred-arrow offset (`left`/`top` from its measurement) as a style object. */
const kitArrowOffset = (side: string): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const declaration of Positioning.arrowStyle(side as Positioning.Side).split(";")) {
    const [name, value] = declaration.split(":")
    if (name && value && name !== "position") out[name] = value
  }
  return out
}


// ---------------------------------------------------------------------------
// Transitions around a kit popup
// ---------------------------------------------------------------------------

/** Mantine's `transitionProps`, with its callbacks as messages. */
export interface TransitionOverride<Msg> {
  readonly transition?: MantineTransition | (string & {}) | undefined
  readonly duration?: number | undefined
  readonly exitDuration?: number | undefined
  readonly timingFunction?: string | undefined
  readonly enterDelay?: number | undefined
  readonly exitDelay?: number | undefined
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  readonly onEnter?: Msg | undefined
  readonly onEntered?: Msg | undefined
  readonly onExit?: Msg | undefined
  readonly onExited?: Msg | undefined
}

/** What a transitioned element needs: whether to draw it, its styles, and whether the kit holds the exit. */
export interface TransitionState {
  readonly status: typeof TransitionStatusSchema.Type
  /** Draw the element. */
  readonly render: boolean
  /** Inline styles for the element Mantine animates. */
  readonly styles: Html.Style
  /** The popup is closed but its exit still runs: the kit's `holdExit`. */
  readonly hold: boolean
}

/**
 * Mantine's `Transition` around a kit popup: the headless `Transition`
 * with `mounted`, and a closure that draws the popup from its state. The
 * popup's first open frame shows the "out" styles (the kit shows the popup
 * as soon as `open` is true, a frame before the Transition reports), and
 * `hold` keeps the kit's popup shown until the exit ends.
 */
export const withTransition = <Msg, V>(
  h: Html.H<Msg>,
  config: TransitionOverride<Msg> & {
    readonly key: string
    readonly mounted: boolean
    readonly duration: number
    readonly transition: MantineTransition | (string & {})
    /** `theme.respectReducedMotion`: no animation while the user prefers reduced motion (Mantine's `useTransition`). */
    readonly respectReducedMotion?: boolean | undefined
    readonly view: (state: TransitionState) => V
  }
): V => {
  const duration = config.duration
  const timingFunction = config.timingFunction ?? "ease"
  return Transition(h, {
    key: config.key,
    props: {
      mounted: config.mounted,
      transition: config.transition as string,
      duration,
      ...(config.exitDuration === undefined ? {} : { exitDuration: config.exitDuration }),
      timingFunction,
      ...(config.enterDelay === undefined ? {} : { enterDelay: config.enterDelay }),
      ...(config.exitDelay === undefined ? {} : { exitDelay: config.exitDelay }),
      keepMounted: config.keepMounted === true,
      ...(config.keepMountedMode === undefined ? {} : { keepMountedMode: config.keepMountedMode }),
      ...(config.respectReducedMotion === true ? { respectReducedMotion: true } : {})
    },
    onEmit: {
      StartedEnter: () => config.onEnter,
      Entered: () => config.onEntered,
      StartedExit: () => config.onExit,
      Exited: () => config.onExited
    },
    view: (transition) => {
      const exited = transition.status === "exited"
      const starting = config.mounted && exited && config.enterDelay === undefined
      const styles = starting
        ? duration > 0
          ? getTransitionStyles({ transition: config.transition, state: "pre-entering", duration, timingFunction })
          : {}
        : transition.styles
      return config.view({
        status: transition.status,
        render: starting || transition.shouldRender,
        styles,
        hold: !config.mounted && !exited
      }) as any
    }
  }) as unknown as V
}

// ---------------------------------------------------------------------------
// The dropdown markup
// ---------------------------------------------------------------------------

/** What a dropdown needs from the kit component under it (Popover, Menu, Combobox…). */
export interface FloatingParts {
  readonly side: string
  readonly align: string
  /** Wraps the dropdown (or nothing, while it isn't drawn) in the kit's portal/positioner. */
  readonly wrap: (popup: any) => any
  readonly popup: <B>(element: B) => B
  readonly arrow?: (<B>(element: B) => B) | undefined
  /** The arrow's id, for a positioner the port draws itself (the kit measures the arrow by id). */
  readonly arrowId?: string | undefined
}

/** Options every Mantine popover-based dropdown resolves. */
export interface DropdownConfig {
  readonly theme: MantineTheme
  readonly getStyles: GetStyles<any>
  readonly variant?: string | undefined
  readonly width?: PopoverWidth | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  /**
   * Mantine's `hideDetached` (`true` by default): the dropdown hides while its
   * target is scrolled or clipped out of view. The positioner carries
   * `data-mantine-hide-detached`, which `port.css` pairs with the kit's
   * `data-anchor-hidden`.
   */
  readonly hideDetached?: boolean | undefined
  readonly withArrow?: boolean | undefined
  readonly arrowSize: number
  readonly arrowOffset: number
  readonly arrowRadius: number
  readonly arrowPosition: ArrowPosition
  /** Mantine's inline `z-index`. */
  readonly zIndex?: number | string | undefined
  /** `middlewares.size`: `max-width`/`max-height` from the kit's measurement. */
  readonly size?: boolean | undefined
  /** The transition's state; left out, the dropdown is drawn in its end state. */
  readonly transition?: TransitionState | undefined
}

export interface DropdownOptions extends BoxProps {
  /** The dropdown's own `variant` (`data-variant`), as `PopoverDropdown`'s. */
  readonly variant?: string | undefined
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
  const width = config.width === "target"
    ? "var(--anchor-width)"
    : config.width === null
    ? undefined
    : rem(config.width ?? "max-content")
  const merge = config.withArrow && config.arrowPosition === "merge"
    ? mergeDropdownStyle(kit.side, kit.align)
    : undefined
  const dropdown = applyBox(
    h.div,
    {
      ...styles,
      className: options.extraClassName ? `${styles.className} ${options.extraClassName}` : styles.className,
      style: {
        ...(config.transition?.styles as Record<string, string> | undefined),
        ...(merge as Record<string, string> | undefined),
        ...(config.zIndex === undefined ? {} : { zIndex: String(config.zIndex) }),
        ...(width === undefined ? {} : { width }),
        ...(config.size ? { maxWidth: "var(--available-width)", maxHeight: "var(--available-height)" } : {}),
        ...styles.style,
        position: "relative"
      }
    },
    {
      variant: options.variant,
      mod: [{ position: toPosition(kit.side, kit.align), fixed: config.floatingStrategy === "fixed" }, options.mod],
      box: options,
      theme: config.theme,
      attrs: options.attrs
    }
  )
  const arrowStyles = config.getStyles("arrow")
  const centred = kit.align === "center" || config.arrowPosition === "center"
  const arrow = () => {
    const merged = config.arrowPosition === "merge" && kit.align !== "center"
    const element = applyBox(h.div, {
      ...arrowStyles,
      style: {
        ...arrowStyles.style,
        ...arrowStyle({ ...config, side: kit.side, align: kit.align }) as Record<string, string>,
        ...(centred && !merged && kit.arrow === undefined && kit.arrowId !== undefined ? kitArrowOffset(kit.side) : {})
      }
    }, { theme: config.theme })
    return centred && !merged && kit.arrow
      ? kit.arrow(element)
      : kit.arrowId === undefined
      ? element
      : element.attrs({ id: kit.arrowId, "aria-hidden": "true" })
  }
  const render = config.transition?.render ?? true
  return kit.popup(dropdown).forward((node: any) => kit.wrap(render ? (config.withArrow ? node.children(arrow()) : node) : undefined))
}

// ---------------------------------------------------------------------------
// A watcher: reports when a value it's given changes (Mantine's useDidUpdate)
// ---------------------------------------------------------------------------

const WatchMessage = UiSchema.TaggedEnum({ ObservedValue: { value: Schema.String } })
const WatchEvents = UiSchema.TaggedEnum({ Changed: { value: Schema.String } })

/**
 * Reports each change of `value` after the first one it sees, as Mantine's
 * `useDidUpdate` effects do (`onOpen`/`onClose`, `onPositionChange`).
 */
export const ValueWatch = Html.component({
  name: "ValueWatch",
  props: Schema.Struct({ value: Schema.String }),
  model: Schema.Struct({ seen: Schema.NullOr(Schema.String) }),
  message: WatchMessage,
  events: WatchEvents,
  restore: false
}).make({
  init: ({ props }) => ({ seen: props.value }),
  update: ($, { value }) =>
    $.model.seen === value ? $.model : $.evolve({ seen: value }).emit(WatchEvents.Changed({ value })),
  subscriptions: ({ props }) => [
    Subscription.make("value", props.value, (value: string) => Stream.make(WatchMessage.ObservedValue({ value })))
  ],
  parts: () => ({})
})

// ---------------------------------------------------------------------------
// Delay groups (Floating UI's FloatingDelayGroup, for Tooltip.Group and HoverCard.Group)
// ---------------------------------------------------------------------------

const DelayGroupMessage = UiSchema.TaggedEnum({ ChangedOpenMembers: { ids: Schema.Array(Schema.String) } })

/**
 * Floating UI's `FloatingDelayGroup`: members share its `openDelay` and
 * `closeDelay`, and while one is open, another opens at once and the first
 * one closes.
 */
export const FloatingDelayGroup = Html.component({
  name: "FloatingDelayGroup",
  props: Schema.Struct({ openDelay: Schema.optional(Schema.Number), closeDelay: Schema.optional(Schema.Number) }),
  model: Schema.Struct({ open: Schema.Array(Schema.String), currentId: Schema.NullOr(Schema.String) }),
  message: DelayGroupMessage,
  shares: {
    value: ({ model, props }) => ({
      currentId: model.currentId,
      openDelay: props.openDelay ?? 0,
      closeDelay: props.closeDelay ?? 0
    }),
    schema: Schema.Struct({ currentId: Schema.NullOr(Schema.String), openDelay: Schema.Number, closeDelay: Schema.Number }),
    collects: {
      schema: Schema.NullOr(Schema.String),
      onChange: (collected) =>
        DelayGroupMessage.ChangedOpenMembers({ ids: collected.filter((id): id is string => id !== null) })
    }
  },
  restore: false
}).make({
  init: () => ({ open: [], currentId: null }),
  update: ($, { ids }) => {
    const opened = ids.filter((id) => !$.model.open.includes(id))
    const currentId = opened[opened.length - 1] ??
      ($.model.currentId !== null && ids.includes($.model.currentId) ? $.model.currentId : ids[ids.length - 1] ?? null)
    return $.evolve({ open: ids, currentId })
  }
})

// ---------------------------------------------------------------------------
// The hover engine of HoverCard and Tooltip (Floating UI's useHover,
// useFocus, useDismiss, useDelayGroup and positioning)
// ---------------------------------------------------------------------------

const PointSchema = Schema.Struct({ x: Schema.Number, y: Schema.Number })

export const FloatingHoverProps = Schema.Struct({
  /** The target's id (the engine anchors to it), from the consumer's `h.id`; the floating element is `${id}-dropdown`. */
  id: Schema.String,
  /** Forces the open state (Mantine's controlled `opened`); left out, the engine owns it. */
  opened: Schema.optional(Schema.Boolean),
  /** A seed: the engine starts open (Mantine's `initiallyOpened`). */
  initiallyOpened: Schema.optional(Schema.Boolean),
  disabled: Schema.optional(Schema.Boolean),
  /** Opens on hover (`events.hover`), `true` by default. */
  hover: Schema.optional(Schema.Boolean),
  /** Opens on keyboard focus (`events.focus`). */
  focus: Schema.optional(Schema.Boolean),
  /** Touch hovers count (`events.touch`). */
  touch: Schema.optional(Schema.Boolean),
  openDelay: Schema.optional(Schema.Number),
  closeDelay: Schema.optional(Schema.Number),
  /** The pointer on the floating element keeps it open. */
  hoverableFloating: Schema.optional(Schema.Boolean),
  closeOnEscape: Schema.optional(Schema.Boolean),
  closeOnClickOutside: Schema.optional(Schema.Boolean),
  /** Tooltip.Floating: placed at the pointer, which moves it. */
  followPointer: Schema.optional(Schema.Boolean),
  /** The positioner's `pointer-events: none` (a tooltip that isn't interactive). */
  passThrough: Schema.optional(Schema.Boolean),
  /** Draws the transition at all (Tooltip.Floating has none). */
  transitionName: Schema.optional(Schema.String),
  duration: Schema.optional(Schema.Number),
  exitDuration: Schema.optional(Schema.Number),
  timingFunction: Schema.optional(Schema.String),
  enterDelay: Schema.optional(Schema.Number),
  exitDelay: Schema.optional(Schema.Number),
  keepMounted: Schema.optional(Schema.Boolean),
  /** The duration while another member of a delay group takes over (Tooltip's 10ms). */
  groupPhaseDuration: Schema.optional(Schema.Number),
  /** `theme.respectReducedMotion`: no animation while the user prefers reduced motion. */
  respectReducedMotion: Schema.optional(Schema.Boolean),
  ...Positioning.PositionerFields
})
export type FloatingHoverProps = typeof FloatingHoverProps.Type

const FloatingHoverModel = Schema.Struct({
  open: Schema.Boolean,
  onTarget: Schema.Boolean,
  onFloating: Schema.Boolean,
  run: Schema.Number,
  placement: Schema.NullOr(Positioning.Placement),
  point: Schema.NullOr(PointSchema)
})

const FloatingHoverMessage = UiSchema.TaggedEnum({
  EnteredTarget: { pointerType: Schema.String, x: Schema.Number, y: Schema.Number },
  LeftTarget: { pointerType: Schema.String },
  MovedOverTarget: { x: Schema.Number, y: Schema.Number },
  EnteredFloating: {},
  LeftFloating: {},
  FocusedTarget: { visible: Schema.Boolean },
  BlurredTarget: {},
  CompletedWaitBeforeOpening: { run: Schema.Number },
  CompletedWaitBeforeClosing: { run: Schema.Number },
  ChangedPlacement: { placement: Positioning.Placement },
  RequestedDismissFloating: { request: Dismissal.Request },
  ChangedGroup: { currentId: Schema.NullOr(Schema.String) },
  StartedEnterTransition: {},
  EnteredTransition: {},
  StartedExitTransition: {},
  ExitedTransition: {}
})
type FloatingHoverMessage = typeof FloatingHoverMessage.Type

/**
 * What the hover engine reports: it opened or closed (`Opened`/`Closed`,
 * Mantine's `onOpen`/`onClose`), a close came from Escape or an outside
 * press (`Dismissed`, Mantine's `onDismiss`), the transition's callbacks,
 * and placement changes (`onPositionChange`).
 */
export const FloatingHoverEvents = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {},
  Dismissed: {},
  StartedEnter: {},
  Entered: {},
  StartedExit: {},
  Exited: {},
  ChangedPosition: { position: Schema.String }
})
export type FloatingHoverEvents = typeof FloatingHoverEvents.Type

const WaitBeforeOpening = Command.make(
  "WaitBeforeOpening",
  { args: { run: Schema.Number, delay: Schema.Number }, mode: "switch" },
  ({ delay, run }) =>
    Effect.as(Effect.sleep(Duration.millis(delay)), FloatingHoverMessage.CompletedWaitBeforeOpening({ run }))
)

const WaitBeforeClosing = Command.make(
  "WaitBeforeClosing",
  { args: { run: Schema.Number, delay: Schema.Number }, mode: "switch" },
  ({ delay, run }) =>
    Effect.as(Effect.sleep(Duration.millis(delay)), FloatingHoverMessage.CompletedWaitBeforeClosing({ run }))
)

const FloatingReport = Schema.Union([
  Schema.TaggedStruct("Placement", { placement: Positioning.Placement }),
  Schema.TaggedStruct("Dismiss", { request: Dismissal.Request })
])
type FloatingReport = typeof FloatingReport.Type

/** Places the positioner (kit `Positioning`) and joins the kit's dismissal stack. */
export const TrackFloating = Mount.makeStream(
  "TrackFloating",
  {
    args: Schema.Struct({
      position: Positioning.TrackPositionArgs,
      dismissal: Schema.NullOr(Dismissal.TrackDismissalArgs)
    })
  },
  (node: HTMLElement, args, changes) => {
    const placed: Stream.Stream<FloatingReport> = Positioning.trackPosition(
      node,
      args.position,
      Stream.map(changes, (next) => next.position)
    ).pipe(Stream.map((placement) => ({ _tag: "Placement" as const, placement })))
    if (args.dismissal === null) return placed
    const dismissed: Stream.Stream<FloatingReport> = Dismissal.trackDismissal(node, args.dismissal).pipe(
      Stream.map((request) => ({ _tag: "Dismiss" as const, request }))
    )
    return Stream.merge(placed, dismissed)
  }
)

/**
 * Floating UI's `useHover` on a target named by id, outside the view
 * (Mantine's Tooltip `target`): the listeners it adds to the reference
 * element itself, `mouseenter` and `mouseleave`.
 */
export const TrackTargetHover = Mount.makeStream(
  "TrackTargetHover",
  { args: Schema.Struct({ targetId: Schema.String }) },
  (node: HTMLElement, args) =>
    Stream.callback<"entered" | "left">((queue) =>
      Effect.gen(function*() {
        const target = node.ownerDocument.getElementById(args.targetId)
        if (target === null) return
        const entered = () => Queue.offerUnsafe(queue, "entered")
        const left = () => Queue.offerUnsafe(queue, "left")
        target.addEventListener("mouseenter", entered)
        target.addEventListener("mouseleave", left)
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            target.removeEventListener("mouseenter", entered)
            target.removeEventListener("mouseleave", left)
          })
        )
      })
    )
)

type FloatingHoverUpdate = {
  readonly props: FloatingHoverProps
  readonly model: typeof FloatingHoverModel.Type
  readonly reads: { readonly group?: { readonly currentId: string | null; readonly openDelay: number; readonly closeDelay: number } | undefined }
}

const shownOf = (props: FloatingHoverProps, model: typeof FloatingHoverModel.Type) =>
  props.disabled !== true && (props.opened ?? model.open)

const delaysOf = ($: FloatingHoverUpdate) => {
  const group = $.reads.group
  if (group === undefined) return { open: $.props.openDelay ?? 0, close: $.props.closeDelay ?? 0 }
  // Floating UI's instant phase: another member is open.
  if (group.currentId !== null && group.currentId !== $.props.id) return { open: 0, close: group.closeDelay }
  return { open: group.openDelay, close: group.closeDelay }
}

/**
 * The hover engine of HoverCard and Tooltip: Floating UI's `useHover`
 * (`openDelay`, `closeDelay`, `mouseOnly`, the floating element keeping it
 * open), `useFocus` (keyboard focus only), `useDismiss` (Escape, outside
 * press), `useDelayGroup` (a `FloatingDelayGroup` above) and the placement
 * (kit `Positioning`), with Mantine's `Transition` as a child. It owns the
 * open state, as Mantine's uncontrolled HoverCard and Tooltip do; `opened`
 * forces it.
 */
export const FloatingHover = Html.component({
  name: "FloatingHover",
  props: FloatingHoverProps,
  model: FloatingHoverModel,
  message: FloatingHoverMessage,
  events: FloatingHoverEvents,
  reads: {
    group: {
      owner: FloatingDelayGroup,
      optional: true,
      report: (model, props) => (shownOf(props, model) ? props.id : null),
      onChange: (value) => FloatingHoverMessage.ChangedGroup({ currentId: value.currentId })
    }
  },
  restore: false
}).make({
  init: ({ props }) => ({
    open: props.initiallyOpened === true,
    onTarget: false,
    onFloating: false,
    run: 0,
    placement: null,
    point: null
  }),
  update: ($, message: FloatingHoverMessage) => {
    const shown = shownOf($.props, $.model)
    const forced = $.props.opened !== undefined
    const setOpen = (step: any, open: boolean, dismissed = false) => {
      if (forced || $.props.disabled === true || $.model.open === open) return step
      const next = step.evolve({ open }).emit(open ? FloatingHoverEvents.Opened() : FloatingHoverEvents.Closed())
      return dismissed ? next.emit(FloatingHoverEvents.Dismissed()) : next
    }
    const closeLater = (step: any, delay: number) => {
      const run = $.model.run + 1
      return step.evolve({ run }).run(WaitBeforeClosing.make({ run, delay }))
    }
    return FloatingHoverMessage.match(message, {
      EnteredTarget: ({ pointerType, x, y }) => {
        if ($.props.hover === false) return $.model
        if (pointerType === "touch" && $.props.touch !== true) return $.model
        const entered = $.evolve({ onTarget: true, point: $.props.followPointer ? { x, y } : $.model.point })
          .run(Command.interrupt(WaitBeforeClosing))
        if ($.model.open) return entered
        const delay = delaysOf($).open
        if (delay <= 0) return setOpen(entered, true)
        const run = $.model.run + 1
        return entered.evolve({ run }).run(WaitBeforeOpening.make({ run, delay }))
      },
      LeftTarget: ({ pointerType }) => {
        if ($.props.hover === false) return $.model
        if (pointerType === "touch" && $.props.touch !== true) return $.model
        const left = $.evolve({ onTarget: false }).run(Command.interrupt(WaitBeforeOpening))
        if (!$.model.open) return left
        const delay = delaysOf($).close
        // The floating element may take the pointer next: wait at least a turn.
        return $.props.hoverableFloating === true || delay > 0 ? closeLater(left, delay) : setOpen(left, false)
      },
      MovedOverTarget: ({ x, y }) => ($.props.followPointer ? $.evolve({ point: { x, y } }) : $.model),
      EnteredFloating: () =>
        $.props.hoverableFloating === true
          ? $.evolve({ onFloating: true }).run(Command.interrupt(WaitBeforeClosing))
          : $.model,
      LeftFloating: () =>
        $.props.hoverableFloating === true && $.model.open && !$.model.onTarget
          ? closeLater($.evolve({ onFloating: false }), delaysOf($).close)
          : $.evolve({ onFloating: false }),
      FocusedTarget: ({ visible }) =>
        $.props.focus === true && visible && !$.model.open ? setOpen($.run(Command.interrupt(WaitBeforeClosing)), true) : $.model,
      BlurredTarget: () =>
        $.props.focus === true && $.model.open && !$.model.onTarget && !$.model.onFloating
          ? setOpen($.run(Command.interrupt(WaitBeforeOpening)), false)
          : $.model,
      CompletedWaitBeforeOpening: ({ run }) =>
        run === $.model.run && $.model.onTarget && !$.model.open ? setOpen($, true) : $.model,
      CompletedWaitBeforeClosing: ({ run }) =>
        run === $.model.run && !$.model.onTarget && !$.model.onFloating && $.model.open ? setOpen($, false) : $.model,
      ChangedPlacement: ({ placement }) => {
        const before = $.model.placement
        const changed = before !== null &&
          toPosition(before.side, before.align) !== toPosition(placement.side, placement.align)
        const stored = $.evolve({ placement })
        return changed
          ? stored.emit(FloatingHoverEvents.ChangedPosition({ position: toPosition(placement.side, placement.align) }))
          : stored
      },
      RequestedDismissFloating: ({ request }) =>
        (request.reason === "escape-key" && $.props.closeOnEscape === true) ||
          (request.reason === "outside-press" && $.props.closeOnClickOutside === true)
          ? setOpen($.run(Command.interrupt(WaitBeforeClosing)).run(Command.interrupt(WaitBeforeOpening)), false, true)
          : $.model,
      // Another member of the group took over.
      ChangedGroup: ({ currentId }) =>
        shown && currentId !== null && currentId !== $.props.id ? setOpen($, false) : $.model,
      StartedEnterTransition: () => $.emit(FloatingHoverEvents.StartedEnter()),
      EnteredTransition: () => $.emit(FloatingHoverEvents.Entered()),
      StartedExitTransition: () => $.emit(FloatingHoverEvents.StartedExit()),
      ExitedTransition: () => $.emit(FloatingHoverEvents.Exited())
    })
  },
  parts: (p, model) => {
    const props = p.props
    const shown = shownOf(props, model)
    const group = p.reads.group
    // Another member of the group has taken over (Mantine's `isGroupPhase`).
    const groupPhase = group !== undefined && group.currentId !== null && group.currentId !== props.id
    const duration = groupPhase && props.groupPhaseDuration !== undefined ? props.groupPhaseDuration : props.duration ?? 0
    const animated = props.transitionName !== undefined
    return p.child(Transition, {
      props: {
        mounted: shown,
        transition: props.transitionName ?? "fade",
        duration: animated ? duration : 0,
        ...(props.exitDuration === undefined || groupPhase ? {} : { exitDuration: props.exitDuration }),
        timingFunction: props.timingFunction ?? "ease",
        ...(props.enterDelay === undefined ? {} : { enterDelay: props.enterDelay }),
        ...(props.exitDelay === undefined ? {} : { exitDelay: props.exitDelay }),
        keepMounted: props.keepMounted === true,
        ...(props.respectReducedMotion === true ? { respectReducedMotion: true } : {})
      },
      onEmit: {
        StartedEnter: () => FloatingHoverMessage.StartedEnterTransition(),
        Entered: () => FloatingHoverMessage.EnteredTransition(),
        StartedExit: () => FloatingHoverMessage.StartedExitTransition(),
        Exited: () => FloatingHoverMessage.ExitedTransition()
      },
      parts: (transition) => {
        const exited = transition.status === "exited"
        const starting = shown && exited && props.enterDelay === undefined
        const styles: Html.Style = !animated
          ? (shown || props.keepMounted !== true ? {} : { display: "none" })
          : starting
          ? getTransitionStyles({
            transition: props.transitionName ?? "fade",
            state: "pre-entering",
            duration,
            timingFunction: props.timingFunction ?? "ease"
          })
          : transition.styles
        const render = !animated ? shown || props.keepMounted === true : starting || transition.shouldRender
        const visible = shown || !exited || props.keepMounted === true
        const targetId = props.id
        const arrowId = `${props.id}-arrow`
        const anchorSelector = `[id="${targetId}"]`
        const tracked = Positioning.trackArgs(props, {
          side: "top",
          anchorSelector,
          anchorRect: props.followPointer && model.point !== null
            ? { x: model.point.x, y: model.point.y, width: 0, height: 0 }
            : null,
          arrowId,
          offsetAsPadding: true
        })
        const side = model.placement?.side ?? tracked.options.side
        const align = model.placement?.align ?? tracked.options.align
        const reasons = [
          ...(props.closeOnEscape === true ? ["escape-key" as const] : []),
          ...(props.closeOnClickOutside === true ? ["outside-press" as const] : [])
        ]
        const target = p.part((b: any) => {
          const out = b.attr("id", targetId)
            .on("pointerenter", ({ pointerType, x, y }: Html.PointerPayload) =>
              FloatingHoverMessage.EnteredTarget({ pointerType, x, y }))
            .on("pointerleave", ({ pointerType }: Html.PointerPayload) => FloatingHoverMessage.LeftTarget({ pointerType }))
            .on("focus", ({ focusVisible }: Html.FocusPayload) => FloatingHoverMessage.FocusedTarget({ visible: focusVisible }))
            .on("blur", () => FloatingHoverMessage.BlurredTarget())
          return props.followPointer === true
            ? out.on("pointermove", ({ x, y }: Html.PointerPayload) => FloatingHoverMessage.MovedOverTarget({ x, y }))
            : out
        })
        const externalTarget = p.part((b: any) =>
          b.onMount(
            TrackTargetHover({ targetId }).pipe(
              Mount.map((report: "entered" | "left") =>
                report === "entered"
                  ? FloatingHoverMessage.EnteredTarget({ pointerType: "mouse", x: 0, y: 0 })
                  : FloatingHoverMessage.LeftTarget({ pointerType: "mouse" })
              )
            )
          )
        )
        const floating = p.part((b: any) =>
          b
            .attrs({ tabindex: "-1", "data-floating-ui-focusable": "" })
            .on("pointerenter", () => FloatingHoverMessage.EnteredFloating())
            .on("pointerleave", () => FloatingHoverMessage.LeftFloating())
        )
        const positioner = p.part((b: any) => {
          const base = b
            .popover("manual", visible)
            .attrs({
              role: "presentation",
              "data-side": side,
              "data-align": align,
              "data-anchor-hidden": shown && model.placement?.anchorHidden ? "" : undefined,
              style: `${popoverReset};${Positioning.positionerStyle(tracked.positionMethod)}${
                props.passThrough === true ? ";pointer-events:none" : ""
              }`
            })
          return visible
            ? base.onMount(
              TrackFloating({
                position: tracked,
                dismissal: reasons.length === 0 ? null : { insideSelector: anchorSelector, reasons }
              }).pipe(
                Mount.map((report: FloatingReport) =>
                  report._tag === "Placement"
                    ? FloatingHoverMessage.ChangedPlacement({ placement: report.placement })
                    : FloatingHoverMessage.RequestedDismissFloating({ request: report.request })
                )
              )
            )
            : base
        })
        return {
          opened: shown,
          status: transition.status,
          transition: { status: transition.status, render, styles, hold: false } satisfies TransitionState,
          side,
          align,
          position: toPosition(side, align),
          groupPhase,
          targetId,
          arrowId,
          floatingId: `${props.id}-dropdown`,
          target: target as unknown as <B>(element: B) => B,
          externalTarget: externalTarget as unknown as <B>(element: B) => B,
          floating: floating as unknown as <B>(element: B) => B,
          positioner: positioner as unknown as <B>(element: B) => B
        }
      }
    })
  }
})

/** What the hover engine hands a view: the open state, the transition and the parts. */
export interface FloatingHoverParts {
  readonly opened: boolean
  readonly status: string
  readonly transition: TransitionState
  readonly side: string
  readonly align: string
  readonly position: string
  readonly groupPhase: boolean
  readonly targetId: string
  readonly arrowId: string
  readonly floatingId: string
  readonly target: <B>(element: B) => B
  /** On an element of the view, while the target is an element elsewhere (`targetId`): hovering that element. */
  readonly externalTarget: <B>(element: B) => B
  readonly floating: <B>(element: B) => B
  readonly positioner: <B>(element: B) => B
}

// ---------------------------------------------------------------------------
// Popover
// ---------------------------------------------------------------------------

export interface PopoverOptions<Msg> extends StylesApiProps<PopoverSelector>, ThemeProps {
  /** Distinguishes two popovers rendered by one parent. */
  readonly key?: string | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly opened: boolean
  /** Maps an open or close request to the caller's message. */
  readonly onChange?: ((opened: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Sent once `opened` became `true`. */
  readonly onOpen?: NoInfer<Msg> | undefined
  /** Sent once `opened` became `false`. */
  readonly onClose?: NoInfer<Msg> | undefined
  /** Sent for an Escape or an outside press, with the `onChange(false)` request. */
  readonly onDismiss?: NoInfer<Msg> | undefined
  readonly onEnterTransitionEnd?: NoInfer<Msg> | undefined
  readonly onExitTransitionEnd?: NoInfer<Msg> | undefined
  /** Maps the position the dropdown ended up at, once it changes. */
  readonly onPositionChange?: ((position: FloatingPosition) => NoInfer<Msg> | undefined) | undefined
  /** `bottom` by default. */
  readonly position?: FloatingPosition | undefined
  /** Gap between target and dropdown in px, `8` by default, or Floating UI's axes. */
  readonly offset?: number | FloatingAxesOffsets | undefined
  readonly middlewares?: FloatingMiddlewares | undefined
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
  readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  /** The dropdown stays in the DOM while closed, hidden. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: "activity" | "display-none" | undefined
  /** Hides the dropdown while its target is scrolled out of view. `true` by default. */
  readonly hideDetached?: boolean | undefined
  readonly withOverlay?: boolean | undefined
  readonly overlayProps?: (OverlayOptions & { readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined }) | undefined
  /** `300` by default (`getDefaultZIndex("popover")`), written inline as Mantine does. */
  readonly zIndex?: number | string | undefined
  /** The target's id; the dropdown is `${id}-dropdown`. */
  readonly id?: string | undefined
  /** `false` leaves Mantine's `aria-*` and ids off the target. */
  readonly withRoles?: boolean | undefined
  /** Mantine's `__staticSelector`: the static class prefix (`Popover`, `HoverCard`…). */
  readonly staticSelector?: string | undefined
  /** Target, dropdown and anything else, given the popover's context. */
  readonly children: (popover: PopoverContext<Msg>) => View.Input<Msg>
}

/** The kit `Popover` parts this port uses. */
export interface KitPopoverParts {
  readonly open: boolean
  readonly side: string
  readonly align: string
  readonly trigger: <B>(options: { readonly element: B; readonly disabled?: boolean | undefined }) => B
  readonly portal: <B>(element: B) => B | undefined
  readonly backdrop: <B>(element: B) => B | undefined
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
}

/** What `PopoverTarget`, `PopoverDropdown` and `PopoverContextMenu` need from their `Popover`. */
export interface PopoverContext<Msg> {
  readonly h: Html.H<Msg>
  readonly opened: boolean
  readonly config: DropdownConfig
  readonly kit: KitPopoverParts
  /** Applies Mantine's target attributes and the toggle. */
  readonly target: <B>(element: B, options?: { readonly popupType?: string | undefined }) => B
  /** Applies the context-menu handlers. */
  readonly contextTarget: <B>(element: B, options?: { readonly disabled?: boolean | undefined }) => B
  /** The positioner's extra attributes (`hideDetached`). */
  readonly hideDetached: boolean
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
  withRoles: true,
  hideDetached: true,
  zIndex: getDefaultZIndex("popover"),
  width: "max-content",
  staticSelector: "Popover"
}

export const popoverVars = (_: MantineTheme, { radius, shadow }: { radius?: MantineRadius | undefined; shadow?: MantineShadow | undefined }) => ({
  dropdown: {
    "--popover-radius": radius === undefined ? undefined : getRadius(radius),
    "--popover-shadow": getShadow(shadow)
  }
})

const TOUCH_STYLES = "-webkit-touch-callout:none;-webkit-user-select:none;user-select:none"

/** The context menu target's style: its own, then no callout and no text selection. */
export const withTouchStyles = (style: string | undefined): string =>
  style === undefined || style.trim() === "" ? TOUCH_STYLES : `${style.replace(/;\s*$/, "")};${TOUCH_STYLES}`

const ContextMenuMessage = UiSchema.TaggedEnum({
  OpenedContextMenu: { x: Schema.Number, y: Schema.Number },
  StartedLongPress: { x: Schema.Number, y: Schema.Number },
  EndedLongPress: {},
  CompletedWaitForLongPress: { run: Schema.Number }
})
const ContextMenuEvents = UiSchema.TaggedEnum({ RequestedOpen: {} })

const WaitForLongPress = Command.make(
  "WaitForLongPress",
  { args: { run: Schema.Number, delay: Schema.Number }, mode: "switch" },
  ({ delay, run }) =>
    Effect.as(Effect.sleep(Duration.millis(delay)), ContextMenuMessage.CompletedWaitForLongPress({ run }))
)

/**
 * The point a context menu opened at (Mantine's virtual reference), and
 * its long press: interaction state, so a component of its own.
 */
export const ContextPoint = Html.component({
  name: "ContextPoint",
  props: Schema.Struct({ longPressDelay: Schema.optional(Schema.Number), disabled: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({
    point: Schema.NullOr(PointSchema),
    pressing: Schema.NullOr(PointSchema),
    run: Schema.Number
  }),
  message: ContextMenuMessage,
  events: ContextMenuEvents,
  restore: false
}).make({
  init: () => ({ point: null, pressing: null, run: 0 }),
  update: ($, message) =>
    ContextMenuMessage.match(message, {
      OpenedContextMenu: ({ x, y }) =>
        $.props.disabled === true ? $.model : $.evolve({ point: { x, y } }).emit(ContextMenuEvents.RequestedOpen()),
      StartedLongPress: ({ x, y }) => {
        if ($.props.disabled === true) return $.model
        const run = $.model.run + 1
        return $.evolve({ pressing: { x, y }, run }).run(WaitForLongPress.make({ run, delay: $.props.longPressDelay ?? 500 }))
      },
      EndedLongPress: () => $.evolve({ pressing: null }).run(Command.interrupt(WaitForLongPress)),
      CompletedWaitForLongPress: ({ run }) =>
        run === $.model.run && $.model.pressing !== null
          ? $.evolve({ point: $.model.pressing, pressing: null }).emit(ContextMenuEvents.RequestedOpen())
          : $.model
    }),
  parts: (p, model) => {
    const trigger = p.part((b: any) =>
      b
        .on("contextmenu", ({ x, y }: Html.PointerPayload) => ContextMenuMessage.OpenedContextMenu({ x, y }), {
          preventDefault: "always"
        })
        .on("pointerdown", ({ pointerType, x, y }: Html.PointerPayload) =>
          pointerType === "touch" ? ContextMenuMessage.StartedLongPress({ x, y }) : undefined)
        .on("pointerup", () => (model.pressing === null ? undefined : ContextMenuMessage.EndedLongPress()))
        .on("pointercancel", () => (model.pressing === null ? undefined : ContextMenuMessage.EndedLongPress()))
        .on("pointermove", () => (model.pressing === null ? undefined : ContextMenuMessage.EndedLongPress()))
    )
    return {
      anchor: model.point === null ? undefined : { x: model.point.x, y: model.point.y, width: 0, height: 0 },
      // The touch styles go after the element's own, as Mantine spreads `childProps.style` first.
      trigger: <B>(element: B, disabled: boolean): B =>
        disabled
          ? element
          : (trigger as any)((element as any).attr("style", withTouchStyles((element as any).elementAttrs?.style))) as B
    }
  }
})

/**
 * What Mantine's `PopoverDropdown` does with focus around the kit's:
 *
 * - its `FocusTrap` gives the initial focus to the first `[data-autofocus]`
 *   element; the kit's initial focus looks for `[autofocus]`, so with
 *   `autofocus` the first `[data-autofocus]` in the dropdown gets `autofocus`
 *   as the dropdown opens;
 * - Escape inside the dropdown (`closeOnEscape`) gives focus back to the
 *   element focused when it opened, whatever `returnFocus` says (Mantine's
 *   `closeOnEscape(…, { onTrigger: returnFocus })`);
 * - Menu's items cancel `mousedown`, and its `returnFocus` is Mantine's
 *   `useFocusReturn` (the kit's `finalFocus` would focus the target after a
 *   menu that hovering opened, where Mantine leaves focus on the page).
 *
 * Mounted on the root's `display: contents` element, around the dropdown,
 * while it's open (Popover, Menu).
 */
export const TrackDropdownFocus = Mount.make(
  "TrackDropdownFocus",
  {
    args: {
      /** Finds the dropdown inside the mount's element (its first match). */
      dropdownSelector: Schema.String,
      closeOnEscape: Schema.Boolean,
      /** Mirror `data-autofocus` to `autofocus` (a Popover's `trapFocus`). */
      autofocus: Schema.Boolean,
      /**
       * Cancels `mousedown` on these elements, so a press doesn't focus them
       * (Mantine's menu items: `onMouseDown: preventDefault`).
       */
      unfocusableSelector: Schema.NullOr(Schema.String),
      /**
       * Where Escape sends focus when the kit had already moved it into the
       * dropdown as it opened (Menu: the trigger).
       */
      returnSelector: Schema.NullOr(Schema.String),
      /**
       * Mantine's `useFocusReturn`, for a dropdown whose kit leaves focus
       * alone (Menu): 10ms after it closes, focus goes back to the element
       * focused when it opened, if it's on the body or where it was at close.
       */
      returnFocus: Schema.Boolean
    }
  },
  (node: HTMLElement, args, changes) =>
    Effect.gen(function*() {
      let current = args
      const dropdown = () => node.querySelector(current.dropdownSelector)
      // Mounted as the dropdown opens: what had focus then.
      const focused = node.ownerDocument.activeElement as HTMLElement | null
      const lastActive = focused !== null && (dropdown()?.contains(focused) ?? false) && current.returnSelector !== null
        ? node.querySelector<HTMLElement>(current.returnSelector)
        : focused
      const marked = current.autofocus ? dropdown()?.querySelector("[data-autofocus]") : undefined
      if (marked && !marked.hasAttribute("autofocus")) marked.setAttribute("autofocus", "")
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !current.closeOnEscape) return
        const target = event.target as Node | null
        if (target === null || !(dropdown()?.contains(target) ?? false)) return
        if (lastActive !== null && lastActive.isConnected && typeof lastActive.focus === "function") {
          lastActive.focus({ preventScroll: true })
        }
      }
      const onMouseDown = (event: MouseEvent) => {
        const target = event.target as Element | null
        if (current.unfocusableSelector !== null && target?.closest?.(current.unfocusableSelector)) event.preventDefault()
      }
      node.addEventListener("keydown", onKeyDown, true)
      node.addEventListener("mousedown", onMouseDown)
      // `changes` starts with the current args.
      yield* Stream.runForEach(changes, (next) => Effect.sync(() => (current = next))).pipe(
        Effect.andThen(Effect.never),
        Effect.ensuring(Effect.sync(() => {
          node.removeEventListener("keydown", onKeyDown, true)
          node.removeEventListener("mousedown", onMouseDown)
          if (!current.returnFocus || lastActive === null) return
          const document = node.ownerDocument
          const atClose = document.activeElement
          setTimeout(() => {
            const now = document.activeElement
            if ((now === null || now === document.body || now === atClose) && lastActive.isConnected) {
              lastActive.focus({ preventScroll: true })
            }
          }, 10)
        }))
      )
      return Component.noop
    })
)

/** Resolves Mantine's props and draws the kit `Popover` inside the transition. */
export const popoverRoot = <Msg>(
  h: Html.H<Msg>,
  options: PopoverOptions<Msg>
) => {
  const props = useProps(options.staticSelector ?? "Popover", defaultProps as Partial<PopoverOptions<Msg>>, options)
  const getStyles = createStyles<PopoverSelector, typeof props & BoxProps>({
    name: props.staticSelector ?? "Popover",
    classes: PopoverClasses,
    props,
    varsResolver: popoverVars as any,
    rootSelector: "dropdown"
  })
  const key = props.key ?? ""
  const baseId = props.id ?? h.id(`mantine-${props.staticSelector ?? "Popover"}`, props.key)
  const targetId = baseId
  const dropdownId = `${baseId}-dropdown`
  const { side, align } = toPlacement(props.position, "bottom")
  const arrowSize = props.arrowSize ?? 7
  const opened = props.opened && props.disabled !== true
  const request = (next: boolean): Msg | undefined => props.onChange?.(next)
  const positioning = toPositioning({
    offset: props.offset,
    withArrow: props.withArrow,
    arrowSize,
    middlewares: props.middlewares,
    shiftPadding: 5
  })
  const transitionProps: TransitionOverride<Msg> = props.transitionProps ?? { transition: "fade", duration: 150 }
  const dropdownDuration = transitionProps.duration ?? 150
  const watchers = (popoverSide: string, popoverAlign: string) => [
    (props.onOpen !== undefined || props.onClose !== undefined) &&
    ValueWatch(h, {
      key: `${key}opened`,
      props: { value: String(props.opened) },
      onEmit: { Changed: ({ value }: { value: string }) => (value === "true" ? props.onOpen : props.onClose) },
      view: () => h.text("")
    } as any),
    props.onPositionChange !== undefined &&
    ValueWatch(h, {
      key: `${key}position`,
      props: { value: toPosition(popoverSide, popoverAlign) },
      onEmit: { Changed: ({ value }: { value: string }) => props.onPositionChange?.(value as FloatingPosition) },
      view: () => h.text("")
    } as any)
  ]

  const draw = (state: TransitionState, anchor: Positioning.Rect | undefined, contextParts: any) =>
    KitPopover(h, {
      ...(props.key === undefined ? {} : { key: props.key }),
      props: {
        open: opened,
        modal: props.trapFocus ? "trap-focus" : false,
        keepMounted: true,
        initialFocus: props.trapFocus === true,
        finalFocus: props.returnFocus === true,
        holdExit: state.hold,
        side,
        align,
        sideOffset: positioning.sideOffset,
        alignOffset: positioning.alignOffset,
        collisionPadding: positioning.collisionPadding,
        collisionAvoidance: positioning.collisionAvoidance,
        positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute",
        anchor: anchor ?? targetId,
        id: dropdownId
      },
      onEmit: {
        RequestedOpen: () => (props.disabled === true || props.opened ? undefined : request(true)),
        RequestedClose: ({ reason }) =>
          !props.opened
            ? undefined
            : reason === "escape-key" || reason === "close-watcher"
            ? (props.closeOnEscape === false ? undefined : props.onDismiss ?? request(false))
            : reason === "outside-press"
            ? (props.closeOnClickOutside === false ? undefined : props.onDismiss ?? request(false))
            : reason === "trigger-press" || reason === "close-press"
            ? request(false)
            : undefined,
        Settled: () => undefined
      },
      view: (parts) => {
        const kit = parts as unknown as KitPopoverParts
        const withRoles = props.withRoles !== false
        const ctx: PopoverContext<Msg> = {
          h,
          opened,
          kit,
          hideDetached: props.hideDetached !== false,
          target: (element, targetOptions) => {
            const builder = (element as any)
            const accessible = withRoles
              ? builder.attrs({
                id: targetId,
                "aria-haspopup": targetOptions?.popupType ?? "dialog",
                "aria-expanded": opened ? "true" : "false",
                "aria-controls": opened ? dropdownId : undefined
              })
              : builder.attr("id", targetId)
            if (builder.tag === "button") return kit.trigger({ element: accessible })
            const toggle = request(!opened)
            return (toggle === undefined || props.disabled === true ? accessible : accessible.on("click", toggle)) as typeof element
          },
          contextTarget: (element, contextOptions) =>
            contextParts.trigger(
              (element as any).attr("data-expanded", opened ? "true" : undefined),
              contextOptions?.disabled === true || props.disabled === true
            ),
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
            arrowPosition: props.arrowPosition ?? "side",
            zIndex: props.zIndex,
            size: props.middlewares?.size === true,
            transition: state
          }
        }
        const overlayTransition = props.overlayProps?.transitionProps ?? {}
        const overlay = props.withOverlay
          ? withTransition(h, {
            key: `${key}overlay`,
            mounted: opened,
            ...overlayTransition,
            respectReducedMotion: props.theme.respectReducedMotion === true,
            transition: "fade",
            duration: transitionProps.duration ?? 250,
            exitDuration: transitionProps.exitDuration ?? transitionProps.duration ?? 250,
            view: (overlayState) => {
              if (!overlayState.render) return h.text("")
              const { className, style, transitionProps: _, ...rest } = props.overlayProps ?? {}
              const own = getStyles("overlay", { className, style: { ...(overlayState.styles as any), ...(style as any) } })
              return Overlay(h, {
                ...rest,
                theme: props.theme,
                className: own.className,
                style: own.style as Html.Style
              })
            }
          })
          : undefined
        const root = h.div.style({ display: "contents" })
        return (opened
          ? root.onMount(TrackDropdownFocus({
            dropdownSelector: `[id="${dropdownId}"]`,
            closeOnEscape: props.closeOnEscape !== false,
            autofocus: props.trapFocus === true,
            unfocusableSelector: null,
            returnSelector: null,
            // The kit's `finalFocus` returns it.
            returnFocus: false
          }))
          : root).children(
          props.children(ctx),
          overlay,
          ...watchers(kit.side, kit.align)
        )
      }
    })

  const transitioned = (anchor: Positioning.Rect | undefined, contextParts: any) =>
    withTransition(h, {
        key: `${key}dropdown`,
        mounted: opened,
        ...transitionProps,
        respectReducedMotion: props.theme.respectReducedMotion === true,
        transition: transitionProps.transition || "fade",
        duration: dropdownDuration,
        exitDuration: typeof transitionProps.exitDuration === "number" ? transitionProps.exitDuration : dropdownDuration,
        keepMounted: props.keepMounted,
        keepMountedMode: props.keepMountedMode,
        onEntered: transitionProps.onEntered ?? props.onEnterTransitionEnd,
        onExited: transitionProps.onExited ?? props.onExitTransitionEnd,
        view: (state) => draw(state, anchor, contextParts)
      })

  return ContextPoint(h, {
    key: `${key}context`,
    props: {},
    onEmit: { RequestedOpen: () => (props.disabled === true || props.opened ? undefined : request(true)) },
    view: (contextParts) => transitioned(contextParts.anchor, contextParts)
  })
}

/** Mantine's `Popover`: the caller's target and dropdown, given the popover's context. */
export const Popover = <Msg>(h: Html.H<Msg>, options: PopoverOptions<Msg>): View.Child<Msg> =>
  popoverRoot(h, options) as unknown as View.Child<Msg>

/**
 * Mantine's `PopoverTarget`: Mantine's target attributes and the toggle on
 * the target's builder. A `<button>` also gets the kit's trigger (focus
 * return, presses that don't count as outside).
 */
export const PopoverTarget = <Msg, B>(
  popover: PopoverContext<Msg>,
  element: B,
  options: { readonly popupType?: string | undefined } = {}
): B => popover.target(element, options)

/**
 * Mantine's `PopoverContextMenu`: a right click, or a touch held for
 * `longPressDelay` (500ms), opens the dropdown at that point.
 */
export const PopoverContextMenu = <Msg, B>(
  popover: PopoverContext<Msg>,
  element: B,
  options: { readonly disabled?: boolean | undefined } = {}
): B => popover.contextTarget(element, options)

/**
 * Mantine's `PopoverDropdown`: returns the dropdown, `.children(...)` lands
 * in it before the arrow. Nothing is drawn while it's closed (unless
 * `keepMounted`) or `disabled`.
 */
export const PopoverDropdown = <Msg>(popover: PopoverContext<Msg>, options: DropdownOptions = {}) => {
  const { h, kit } = popover
  return floatingDropdown(h, popover.config, {
    side: kit.side,
    align: kit.align,
    popup: kit.popup,
    arrow: kit.arrow,
    wrap: (popup) =>
      kit.portal(h.div)!.children(
        kit.positioner(popover.hideDetached ? h.div.attr("data-mantine-hide-detached", "true") : h.div).children(
          popup
        )
      )
  }, options)
}
