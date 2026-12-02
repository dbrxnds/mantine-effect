/**
 * Tooltip — Mantine `Tooltip`, `TooltipGroup` (`Tooltip.Group`) and
 * `TooltipFloating` (`Tooltip.Floating`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Tooltip`. Same tooltip DOM
 * (`tooltip > label + [arrow]`, rendered before the target), classes, data
 * attributes (`data-variant`, `data-multiline`, `data-interactive`,
 * `data-fixed`, `data-position`), CSS variables (`--tooltip-radius`,
 * `--tooltip-bg`, `--tooltip-color`), inline styles (transition, `z-index`,
 * the arrow's) and ARIA (`role="tooltip"`, the target's `aria-describedby`
 * while it shows):
 *
 *   Tooltip(h, { label: "Bold (Ctrl+B)", children: h.button.attr("aria-label", "Bold").children("B") })
 *
 * `children` is the target's builder (any element); the result is the
 * tooltip and the target, wrapped in a `display: contents` `<div>`.
 *
 * Interactions are Floating UI's, as Mantine configures them, in the
 * `FloatingHover` engine (see `Popover.ts`): hover with `openDelay`/
 * `closeDelay` (`events.hover`), keyboard focus (`events.focus`, off by
 * default), touch (`events.touch`), `interactive` (the pointer may move onto
 * the tooltip), a `TooltipGroup`'s shared delays (once one tooltip of the
 * group is open, the next opens at once and the first leaves in 10ms).
 * Mantine's Tooltip keeps its open state itself and has no request
 * callback, so the engine owns it; `opened` forces it, as Mantine's
 * controlled tooltip, and then nothing the user does changes it.
 * `transitionProps` (default `fade`, 100ms) and `keepMounted` are Mantine's,
 * with enter and exit animations.
 *
 * Declared divergences:
 * - State ownership (1): the hover state is the engine's Model (Mantine's
 *   uncontrolled tooltip); `defaultOpened` (a seed) isn't ported.
 * - Composition (2): the tooltip and its target come back wrapped in a
 *   `display: contents` `<div>` (a view function returns one node);
 *   `TooltipGroup` takes its tooltips as `children`; `target` names the
 *   element by `id` (no refs).
 * - Top layer (3): the tooltip sits in a `popover="manual"` positioner placed
 *   by the kit's `Positioning` (inline `top`/`left` there, the tooltip
 *   `position: relative`), no portal (`withinPortal`, `portalProps`);
 *   `middlewares` map to the kit's collision avoidance as in Popover, and
 *   `inline` has no kit equivalent. Floating UI's `safePolygon`
 *   (`interactive`) is the positioner's padding over the gap. The target
 *   gets an `id`: the anchor the kit places against.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { TooltipClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  cx,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"
import { getDefaultZIndex } from "../core/zIndex.ts"
import {
  type ArrowPosition,
  arrowStyle,
  type FloatingAxesOffsets,
  FloatingDelayGroup,
  FloatingHover,
  type FloatingHoverParts,
  type FloatingMiddlewares,
  type FloatingPosition,
  mergeDropdownStyle,
  toPlacement,
  toPositioning,
  type TransitionOverride
} from "./Popover.ts"
import { Positioning } from "@effect/ui-kit"

export type TooltipSelector = "tooltip" | "arrow"

export interface TooltipEventsOptions {
  /** `true` by default. */
  readonly hover?: boolean | undefined
  /** Keyboard focus on the target opens it, `false` by default. */
  readonly focus?: boolean | undefined
  /** A touch hover counts, `false` by default. */
  readonly touch?: boolean | undefined
}

export interface TooltipOptions<Msg, B> extends BoxProps, StylesApiProps<TooltipSelector>, ThemeProps {
  readonly key?: string | undefined
  readonly label: View.Input<Msg>
  /** Forces the tooltip open or closed, as Mantine's controlled `opened`. */
  readonly opened?: boolean | undefined
  /** The target's builder (any element). Left out with `target`. */
  readonly children?: B | undefined
  /** The `id` of an element elsewhere to show the tooltip for, in place of `children`. */
  readonly target?: string | undefined
  /** `top` by default. */
  readonly position?: FloatingPosition | undefined
  /** `5` by default. */
  readonly offset?: number | FloatingAxesOffsets | undefined
  readonly middlewares?: FloatingMiddlewares | undefined
  readonly withArrow?: boolean | undefined
  /** `4` by default. */
  readonly arrowSize?: number | undefined
  /** `5` by default. */
  readonly arrowOffset?: number | undefined
  readonly arrowRadius?: number | undefined
  readonly arrowPosition?: ArrowPosition | undefined
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly multiline?: boolean | undefined
  readonly openDelay?: number | undefined
  readonly closeDelay?: number | undefined
  readonly disabled?: boolean | undefined
  readonly variant?: string | undefined
  readonly autoContrast?: boolean | undefined
  readonly floatingStrategy?: "absolute" | "fixed" | undefined
  /** `300` by default, written inline as Mantine does. */
  readonly zIndex?: number | string | undefined
  readonly transitionProps?: TransitionOverride<NoInfer<Msg>> | undefined
  readonly keepMounted?: boolean | undefined
  readonly events?: TooltipEventsOptions | undefined
  /** The pointer may move onto the tooltip (`data-interactive`). */
  readonly interactive?: boolean | undefined
  /** Accepted for API parity: the kit places against the target's box. */
  readonly inline?: boolean | undefined
  /** Hides the tooltip while its target is scrolled out of view. `true` by default. */
  readonly hideDetached?: boolean | undefined
  readonly onPositionChange?: ((position: FloatingPosition) => NoInfer<Msg> | undefined) | undefined
  readonly id?: string | undefined
}

const defaultProps = {
  position: "top",
  arrowSize: 4,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side",
  offset: 5,
  zIndex: getDefaultZIndex("popover"),
  hideDetached: true
} as const

export const tooltipVars = (
  theme: MantineTheme,
  { radius, color, variant, autoContrast }: { radius?: MantineRadius | undefined; color?: string | undefined; variant?: string | undefined; autoContrast?: boolean | undefined }
) => {
  const colors = theme.variantColorResolver({
    theme,
    color: color || theme.primaryColor,
    autoContrast,
    variant: variant || "filled"
  })
  return {
    tooltip: {
      "--tooltip-radius": radius === undefined ? undefined : getRadius(radius),
      "--tooltip-bg": color ? colors.background : undefined,
      "--tooltip-color": color ? colors.color : undefined
    }
  }
}


/** The tooltip element (and its arrow) for a hover engine's state. */
const tooltipElement = <Msg>(
  h: Html.H<Msg>,
  hover: FloatingHoverParts,
  options: {
    readonly styles: { readonly className: string; readonly style: Readonly<Record<string, string>>; readonly attributes: Readonly<Record<string, string | undefined>> }
    readonly arrow: { readonly className: string; readonly style: Readonly<Record<string, string>>; readonly attributes: Readonly<Record<string, string | undefined>> } | undefined
    readonly arrowConfig: { readonly arrowSize: number; readonly arrowOffset: number; readonly arrowRadius: number; readonly arrowPosition: ArrowPosition }
    readonly extraStyle: Readonly<Record<string, string>>
    readonly mod: any
    readonly variant: string | undefined
    readonly attrs: Readonly<Record<string, string | undefined>>
    readonly box: BoxProps
    readonly theme: MantineTheme
    readonly label: View.Input<Msg>
    readonly hideDetached: boolean
  }
) => {
  const tooltip = applyBox(
    h.div,
    { ...options.styles, style: { ...options.extraStyle, ...options.styles.style, position: "relative" } },
    { variant: options.variant, mod: options.mod, box: options.box, theme: options.theme, attrs: options.attrs }
  )
  const centred = hover.align === "center" || options.arrowConfig.arrowPosition === "center"
  const merged = options.arrowConfig.arrowPosition === "merge" && hover.align !== "center"
  const kitOffset: Record<string, string> = {}
  if (centred && !merged) {
    for (const declaration of Positioning.arrowStyle(hover.side as Positioning.Side).split(";")) {
      const [name, value] = declaration.split(":")
      if (name && value && name !== "position") kitOffset[name] = value
    }
  }
  const arrow = options.arrow &&
    applyBox(h.div, {
      ...options.arrow,
      style: {
        ...options.arrow.style,
        ...arrowStyle({ ...options.arrowConfig, side: hover.side, align: hover.align }) as Record<string, string>,
        ...kitOffset
      }
    }, { theme: options.theme }).attrs({ id: hover.arrowId, role: "presentation", "aria-hidden": "true" })
  if (!hover.transition.render) {
    return hover.positioner(options.hideDetached ? h.div.attr("data-mantine-hide-detached", "true") : h.div)
  }
  return hover.positioner(options.hideDetached ? h.div.attr("data-mantine-hide-detached", "true") : h.div).children(
    hover.floating(tooltip).children(options.label, arrow)
  )
}

export const Tooltip = <Msg, B = never>(h: Html.H<Msg>, options: TooltipOptions<Msg, B>): View.Child<Msg> => {
  const props = useProps("Tooltip", defaultProps as Partial<TooltipOptions<Msg, B>>, options)
  const getStyles = createStyles<TooltipSelector, typeof props>({
    name: "Tooltip",
    classes: TooltipClasses,
    props,
    varsResolver: tooltipVars as any,
    rootSelector: "tooltip"
  })
  const id = props.target ?? props.id ?? h.id("mantine-Tooltip", props.key)
  const { side, align } = toPlacement(props.position, "top")
  const arrowSize = props.arrowSize ?? 4
  const positioning = toPositioning({
    offset: props.offset,
    withArrow: props.withArrow,
    arrowSize,
    middlewares: props.middlewares,
    shiftPadding: 8
  })
  const transitionProps: TransitionOverride<Msg> = props.transitionProps ?? { duration: 100, transition: "fade" }
  const duration = transitionProps.duration ?? 100
  const interactive = props.interactive === true
  return FloatingHover(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      id,
      ...(props.opened === undefined ? {} : { opened: props.opened }),
      disabled: props.disabled,
      hover: props.events?.hover ?? true,
      focus: props.events?.focus ?? false,
      touch: props.events?.touch ?? false,
      openDelay: props.openDelay ?? 0,
      closeDelay: props.closeDelay ?? 0,
      hoverableFloating: interactive,
      passThrough: !interactive,
      // Floating UI's `useDismiss`, on while Mantine's tooltip is uncontrolled (the engine
      // ignores both while `opened` forces it).
      closeOnEscape: true,
      closeOnClickOutside: true,
      transitionName: (transitionProps.transition as string | undefined) ?? "fade",
      duration,
      ...(transitionProps.exitDuration === undefined ? {} : { exitDuration: transitionProps.exitDuration }),
      timingFunction: transitionProps.timingFunction ?? "ease",
      ...(transitionProps.enterDelay === undefined ? {} : { enterDelay: transitionProps.enterDelay }),
      ...(transitionProps.exitDelay === undefined ? {} : { exitDelay: transitionProps.exitDelay }),
      keepMounted: props.keepMounted === true,
      respectReducedMotion: props.theme.respectReducedMotion === true,
      groupPhaseDuration: 10,
      side,
      align,
      sideOffset: positioning.sideOffset,
      alignOffset: positioning.alignOffset,
      collisionPadding: positioning.collisionPadding,
      collisionAvoidance: positioning.collisionAvoidance,
      positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute"
    },
    onEmit: {
      Opened: () => undefined,
      Closed: () => undefined,
      Dismissed: () => undefined,
      StartedEnter: () => transitionProps.onEnter,
      Entered: () => transitionProps.onEntered,
      StartedExit: () => transitionProps.onExit,
      Exited: () => transitionProps.onExited,
      ChangedPosition: ({ position }) => props.onPositionChange?.(position as FloatingPosition)
    },
    view: (hover) => {
      const styles = getStyles("tooltip")
      const merge = props.withArrow && props.arrowPosition === "merge" ? mergeDropdownStyle(hover.side, hover.align) : undefined
      const tooltip = tooltipElement(h, hover, {
        styles,
        arrow: props.withArrow ? getStyles("arrow") : undefined,
        arrowConfig: {
          arrowSize,
          arrowOffset: props.arrowOffset ?? 5,
          arrowRadius: props.arrowRadius ?? 0,
          arrowPosition: props.arrowPosition ?? "side"
        },
        extraStyle: {
          ...(hover.transition.styles as Record<string, string>),
          ...(merge as Record<string, string> | undefined),
          zIndex: String(props.zIndex ?? 300)
        },
        mod: [{ multiline: props.multiline, interactive: interactive && props.disabled !== true && hover.opened }, {
          "data-fixed": props.floatingStrategy === "fixed"
        }, props.mod],
        variant: props.variant,
        attrs: { role: "tooltip", id: hover.floatingId },
        box: props,
        theme: props.theme,
        label: props.label,
        hideDetached: props.hideDetached !== false
      })
      const child = props.children as any
      const target = child === undefined || props.target !== undefined
        ? undefined
        : hover.target(
          (props.className ? child.class(props.className) : child).attr(
            "aria-describedby",
            hover.opened ? cx(child.elementAttrs?.["aria-describedby"], hover.floatingId) : child.elementAttrs?.["aria-describedby"]
          )
        )
      const wrapper = h.div.style({ display: "contents" })
      // A target elsewhere gets Floating UI's hover listeners, as Mantine's does (not its
      // focus ones nor ARIA, which Mantine's `getReferenceProps` only gives a child).
      return (props.target === undefined ? wrapper : hover.externalTarget(wrapper)).children(tooltip, target as any) as any
    }
  }) as unknown as View.Child<Msg>
}

export interface TooltipGroupOptions<Msg> {
  /** Milliseconds before a tooltip of the group opens, `0` by default. */
  readonly openDelay?: number | undefined
  /** Milliseconds before a tooltip of the group closes, `0` by default. */
  readonly closeDelay?: number | undefined
  readonly key?: string | undefined
  readonly children: View.Input<Msg>
}

/**
 * Mantine's `Tooltip.Group`: its tooltips share `openDelay` and
 * `closeDelay`; once one is open, hovering another opens it at once.
 */
export const TooltipGroup = <Msg>(h: Html.H<Msg>, options: TooltipGroupOptions<Msg>): View.Child<Msg> =>
  FloatingDelayGroup(h, {
    ...(options.key === undefined ? {} : { key: options.key }),
    props: {
      ...(options.openDelay === undefined ? {} : { openDelay: options.openDelay }),
      ...(options.closeDelay === undefined ? {} : { closeDelay: options.closeDelay })
    },
    view: () => h.div.style({ display: "contents" }).children(options.children)
  }) as unknown as View.Child<Msg>

export interface TooltipFloatingOptions<Msg, B> extends BoxProps, StylesApiProps<TooltipSelector>, ThemeProps {
  readonly key?: string | undefined
  readonly label: View.Input<Msg>
  /** The target's builder (any element): the tooltip follows the pointer over it. */
  readonly children: B
  /** `10` by default. */
  readonly offset?: number | undefined
  /** `right` by default. */
  readonly position?: FloatingPosition | undefined
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly multiline?: boolean | undefined
  /** `300` by default. */
  readonly zIndex?: number | string | undefined
  readonly disabled?: boolean | undefined
  readonly variant?: string | undefined
}

export const tooltipFloatingVars = (
  theme: MantineTheme,
  { radius, color }: { radius?: MantineRadius | undefined; color?: string | undefined }
) => ({
  tooltip: {
    "--tooltip-radius": radius === undefined ? undefined : getRadius(radius),
    "--tooltip-bg": color ? getThemeColor(color, theme) : undefined,
    "--tooltip-color": color ? "var(--mantine-color-white)" : undefined
  }
})

/**
 * Mantine's `Tooltip.Floating`: a tooltip that follows the pointer over its
 * target. Mantine's is uncontrolled-only, so its state is the engine's.
 */
export const TooltipFloating = <Msg, B>(h: Html.H<Msg>, options: TooltipFloatingOptions<Msg, B>): View.Child<Msg> => {
  const props = useProps("TooltipFloating", { offset: 10, position: "right", zIndex: getDefaultZIndex("popover") } as Partial<TooltipFloatingOptions<Msg, B>>, options)
  const getStyles = createStyles<TooltipSelector, typeof props>({
    name: "TooltipFloating",
    classes: TooltipClasses,
    props,
    varsResolver: tooltipFloatingVars as any,
    rootSelector: "tooltip"
  })
  const { side, align } = toPlacement(props.position, "right")
  return FloatingHover(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      id: h.id("mantine-TooltipFloating", props.key),
      disabled: props.disabled,
      followPointer: true,
      passThrough: true,
      keepMounted: true,
      side,
      align,
      sideOffset: props.offset ?? 10,
      collisionPadding: 5,
      collisionAvoidance: { side: "shift", align: "shift", fallbackAxisSide: "none" },
      positionMethod: "absolute"
    },
    onEmit: {
      Opened: () => undefined,
      Closed: () => undefined,
      Dismissed: () => undefined,
      StartedEnter: () => undefined,
      Entered: () => undefined,
      StartedExit: () => undefined,
      Exited: () => undefined,
      ChangedPosition: () => undefined
    },
    view: (hover) => {
      const styles = getStyles("tooltip")
      const tooltip = applyBox(
        h.div,
        {
          ...styles,
          style: {
            zIndex: String(props.zIndex ?? 300),
            display: props.disabled !== true && hover.opened ? "block" : "none",
            ...styles.style,
            position: "relative"
          }
        },
        { variant: props.variant, mod: [{ multiline: props.multiline }, props.mod], box: props, theme: props.theme }
      ).children(props.label)
      return h.div.style({ display: "contents" }).children(
        hover.positioner(h.div).children(tooltip),
        hover.target(props.children as any)
      ) as any
    }
  }) as unknown as View.Child<Msg>
}
