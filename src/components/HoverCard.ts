/**
 * HoverCard — Mantine `HoverCard` (with `HoverCardTarget`,
 * `HoverCardDropdown` and `HoverCardGroup`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/HoverCard`: Mantine's `Popover` with
 * the static selector `HoverCard` (`mantine-HoverCard-dropdown`), opened by
 * Floating UI's `useHover` (`openDelay` 0, `closeDelay` 150, the pointer on
 * the dropdown keeps it open), `useFocus` (keyboard focus, `events.focus`)
 * and `useDismiss` (`closeOnEscape`, `closeOnClickOutside`), with an
 * optional `FloatingDelayGroup` (`HoverCardGroup`). Same dropdown DOM,
 * classes, data attributes, CSS variables and transition styles as
 * `Popover`'s.
 *
 *   HoverCard(h, {
 *     onOpen: Msg.OpenedCard(),
 *     children: (hoverCard) => [
 *       HoverCardTarget(hoverCard, h.a.attr("href", "/u/ada").children("@ada")),
 *       HoverCardDropdown(hoverCard).children("Ada Lovelace")
 *     ]
 *   })
 *
 *   HoverCardGroup(h, { openDelay: 500, closeDelay: 100, children: [card1, card2] })
 *
 * The open state is the `FloatingHover` engine's (see `Popover.ts`): Mantine's
 * HoverCard is uncontrolled-only (`initiallyOpened`, no `opened`), so the
 * hover state, which the caller would never store, lives in that
 * component's Model, and `onOpen`/`onClose`/`onDismiss` report it.
 *
 * Declared divergences:
 * - State ownership (1): the open state is the engine's Model, which
 *   `initiallyOpened` seeds when it mounts.
 * - Composition (2): the target and the dropdown are parts of the context
 *   handed to `children`, wrapped in a `display: contents` `<div>`;
 *   `HoverCardGroup` takes its cards as `children`.
 * - Top layer (3): the dropdown sits in a `popover="manual"` positioner
 *   placed by the kit's `Positioning` (inline `top`/`left` there, the
 *   dropdown `position: relative`); no portal (`withinPortal`,
 *   `portalProps`); Floating UI's `safePolygon` (`interactive`) is the
 *   positioner's padding over the gap, which the pointer crosses without
 *   leaving; outside presses and Escape are the kit's dismissal stack
 *   (`clickOutsideEvents` doesn't exist). The target gets an `id` (the
 *   anchor the kit places against), as Popover's target does in Mantine.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { PopoverClasses } from "../core/classes.ts"
import { type BoxProps, createStyles, useProps } from "../core/styles.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import { Overlay } from "./Overlay.ts"
import {
  type DropdownConfig,
  type DropdownOptions,
  FloatingDelayGroup,
  FloatingHover,
  type FloatingHoverParts,
  type FloatingPosition,
  floatingDropdown,
  type PopoverOptions,
  type PopoverSelector,
  popoverVars,
  toPlacement,
  toPositioning,
  withTransition
} from "./Popover.ts"

export type HoverCardSelector = PopoverSelector

export interface HoverCardEventsOptions {
  /** `true` by default. */
  readonly hover?: boolean | undefined
  /** Keyboard focus on the target opens it, `true` by default. */
  readonly focus?: boolean | undefined
  /** A touch hover counts, `false` by default. */
  readonly touch?: boolean | undefined
}

export interface HoverCardOptions<Msg>
  extends Omit<PopoverOptions<Msg>, "opened" | "onChange" | "staticSelector" | "children" | "trapFocus">
{
  /** Milliseconds the pointer rests on the target before opening, `0` by default. */
  readonly openDelay?: number | undefined
  /** Milliseconds after the pointer leaves before closing, `150` by default. */
  readonly closeDelay?: number | undefined
  readonly events?: HoverCardEventsOptions | undefined
  /** Floating UI's safe polygon: the pointer may cross to the dropdown. */
  readonly interactive?: boolean | undefined
  /** Starts open (read once, when the card mounts). */
  readonly initiallyOpened?: boolean | undefined
  /** `dialog` by default; `tooltip` describes the target instead. */
  readonly role?: "dialog" | "tooltip" | undefined
  readonly children: (hoverCard: HoverCardContext<Msg>) => View.Input<Msg>
}

/** What `HoverCardTarget` and `HoverCardDropdown` need. */
export interface HoverCardContext<Msg> {
  readonly h: Html.H<Msg>
  readonly opened: boolean
  readonly config: DropdownConfig
  readonly hover: FloatingHoverParts
  readonly role: "dialog" | "tooltip"
  readonly withRoles: boolean
  readonly hideDetached: boolean
}

const defaultProps: Partial<HoverCardOptions<unknown>> = {
  openDelay: 0,
  closeDelay: 150,
  closeOnEscape: true,
  closeOnClickOutside: true,
  role: "dialog",
  position: "bottom",
  offset: 8,
  arrowSize: 7,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  withRoles: true,
  hideDetached: true,
  zIndex: getDefaultZIndex("popover"),
  width: "max-content"
}


export const HoverCard = <Msg>(h: Html.H<Msg>, options: HoverCardOptions<Msg>): View.Child<Msg> => {
  const props = useProps("HoverCard", defaultProps as Partial<HoverCardOptions<Msg>>, options)
  const getStyles = createStyles<HoverCardSelector, typeof props & BoxProps>({
    name: "HoverCard",
    classes: PopoverClasses,
    props,
    varsResolver: popoverVars as any,
    rootSelector: "dropdown"
  })
  const id = props.id ?? h.id("mantine-HoverCard", props.key)
  const events = {
    hover: props.events?.hover ?? true,
    focus: props.events?.focus ?? true,
    touch: props.events?.touch ?? false
  }
  const { side, align } = toPlacement(props.position, "bottom")
  const arrowSize = props.arrowSize ?? 7
  const positioning = toPositioning({
    offset: props.offset,
    withArrow: props.withArrow,
    arrowSize,
    middlewares: props.middlewares,
    shiftPadding: 5
  })
  const transitionProps = props.transitionProps ?? {}
  const duration = transitionProps.duration ?? 150
  const key = props.key ?? ""
  return FloatingHover(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      id,
      initiallyOpened: props.initiallyOpened === true,
      disabled: props.disabled,
      hover: events.hover,
      focus: events.focus,
      touch: events.touch,
      openDelay: props.openDelay,
      closeDelay: props.closeDelay,
      hoverableFloating: true,
      closeOnEscape: props.closeOnEscape !== false,
      closeOnClickOutside: props.closeOnClickOutside !== false,
      transitionName: (transitionProps.transition as string | undefined) || "fade",
      duration,
      exitDuration: typeof transitionProps.exitDuration === "number" ? transitionProps.exitDuration : duration,
      timingFunction: transitionProps.timingFunction ?? "ease",
      ...(transitionProps.enterDelay === undefined ? {} : { enterDelay: transitionProps.enterDelay }),
      ...(transitionProps.exitDelay === undefined ? {} : { exitDelay: transitionProps.exitDelay }),
      keepMounted: props.keepMounted === true,
      respectReducedMotion: props.theme.respectReducedMotion === true,
      side,
      align,
      sideOffset: positioning.sideOffset,
      alignOffset: positioning.alignOffset,
      collisionPadding: positioning.collisionPadding,
      collisionAvoidance: positioning.collisionAvoidance,
      positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute"
    },
    onEmit: {
      Opened: () => props.onOpen,
      Closed: () => props.onClose,
      Dismissed: () => props.onDismiss,
      StartedEnter: () => transitionProps.onEnter,
      Entered: () => transitionProps.onEntered ?? props.onEnterTransitionEnd,
      StartedExit: () => transitionProps.onExit,
      Exited: () => transitionProps.onExited ?? props.onExitTransitionEnd,
      ChangedPosition: ({ position }) => props.onPositionChange?.(position as FloatingPosition)
    },
    view: (hover) => {
      const ctx: HoverCardContext<Msg> = {
        h,
        opened: hover.opened,
        hover,
        role: props.role ?? "dialog",
        withRoles: props.withRoles !== false,
        hideDetached: props.hideDetached !== false,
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
          transition: hover.transition
        }
      }
      const overlay = props.withOverlay
        ? withTransition(h, {
          key: `${key}overlay`,
          mounted: hover.opened,
          ...props.overlayProps?.transitionProps,
          respectReducedMotion: props.theme.respectReducedMotion === true,
          transition: "fade",
          duration: transitionProps.duration ?? 250,
          exitDuration: transitionProps.exitDuration ?? transitionProps.duration ?? 250,
          view: (state) => {
            if (!state.render) return h.text("")
            const { className, style, transitionProps: _, ...rest } = props.overlayProps ?? {}
            const own = getStyles("overlay", { className, style: { ...(state.styles as any), ...(style as any) } })
            return Overlay(h, { ...rest, theme: props.theme, className: own.className, style: own.style as Html.Style })
          }
        })
        : undefined
      return h.div.style({ display: "contents" }).children(props.children(ctx), overlay) as any
    }
  }) as unknown as View.Child<Msg>
}

/**
 * Mantine's `HoverCardTarget`: the hover and focus handlers on the target's
 * builder (any element), with Popover's target attributes, or
 * `aria-describedby` for `role: "tooltip"`.
 */
export const HoverCardTarget = <Msg, B>(hoverCard: HoverCardContext<Msg>, element: B): B => {
  const { hover } = hoverCard
  const builder = element as any
  const accessible = !hoverCard.withRoles
    ? builder
    : hoverCard.role === "tooltip"
    ? builder.attr("aria-describedby", hoverCard.opened ? hover.floatingId : undefined)
    : builder.attrs({
      "aria-haspopup": "dialog",
      "aria-expanded": hoverCard.opened ? "true" : "false",
      "aria-controls": hoverCard.opened ? hover.floatingId : undefined
    })
  return hover.target(accessible)
}

/** Mantine's `HoverCardDropdown`: `.children(...)` lands in it, before the arrow. */
export const HoverCardDropdown = <Msg>(hoverCard: HoverCardContext<Msg>, options: DropdownOptions = {}) => {
  const { h, hover } = hoverCard
  const roles = !hoverCard.withRoles
    ? {}
    : hoverCard.role === "tooltip"
    ? { role: "tooltip", id: hover.floatingId }
    : { role: "dialog", id: hover.floatingId, "aria-labelledby": hover.targetId }
  return floatingDropdown(h, hoverCard.config, {
    side: hover.side,
    align: hover.align,
    arrowId: hover.arrowId,
    popup: (b) => hover.floating((b as any).attrs(roles)),
    wrap: (popup) =>
      hover.positioner(hoverCard.hideDetached ? h.div.attr("data-mantine-hide-detached", "true") : h.div).children(
        popup
      )
  }, options)
}

export interface HoverCardGroupOptions<Msg> {
  /** Milliseconds before a card of the group opens, `0` by default. */
  readonly openDelay?: number | undefined
  /** Milliseconds before a card of the group closes, `0` by default. */
  readonly closeDelay?: number | undefined
  readonly key?: string | undefined
  readonly children: View.Input<Msg>
}

/**
 * Mantine's `HoverCardGroup`: its cards share `openDelay` and `closeDelay`,
 * and once one is open, hovering another opens it at once.
 */
export const HoverCardGroup = <Msg>(h: Html.H<Msg>, options: HoverCardGroupOptions<Msg>): View.Child<Msg> =>
  FloatingDelayGroup(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: {
      ...(options.openDelay === undefined ? {} : { openDelay: options.openDelay }),
      ...(options.closeDelay === undefined ? {} : { closeDelay: options.closeDelay })
    },
    view: () => h.div.style({ display: "contents" }).children(options.children)
  }) as unknown as View.Child<Msg>

