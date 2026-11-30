/**
 * Tooltip — Mantine `Tooltip` on Effect UI, built on the `@effect/ui-kit`
 * headless `Tooltip`.
 *
 * Upstream: `@mantine/core/components/Tooltip`. Same tooltip DOM
 * (`tooltip > label + [arrow]`), classes, data attributes (`data-variant`,
 * `data-multiline`, `data-fixed`), CSS variables (`--tooltip-radius`,
 * `--tooltip-bg`, `--tooltip-color`) and ARIA (`role="tooltip"`, the target's
 * `aria-describedby`). The kit owns the hover/focus timing, Escape, the
 * placement and the top layer; the caller owns `opened`:
 *
 *   Tooltip(h, {
 *     label: "Bold (Ctrl+B)",
 *     opened: model.boldTip,
 *     onChange: (opened) => opened ? Msg.RequestedOpenBoldTip() : Msg.RequestedCloseBoldTip(),
 *     children: h.button.attr("aria-label", "Bold").children("B")
 *   })
 *
 * `children` is the target's builder (a `<button>` or an `<a href>`, as the
 * kit's trigger takes), returned with the trigger applied inside the result.
 *
 * Declared divergences:
 * - Controlled: the caller owns `opened` (Mantine also keeps it itself
 *   without `opened`); requests come as `onChange(opened)` or `onOpen`/`onClose`.
 * - No portal and no Floating UI: the tooltip sits in the kit's positioner
 *   (a `popover="manual"` element placed by the kit's `Positioning`), so
 *   Mantine's inline `top`/`left`/`z-index` aren't written and the tooltip
 *   gets `position: relative` inline (Mantine's CSS makes it `absolute`).
 *   The positioner stays in the page while closed (hidden), and the tooltip
 *   and target are wrapped in a `display: contents` `<div>` (a kit view
 *   returns one node). Mantine renders the tooltip before the target, so
 *   does the port.
 * - Timing is the kit's: `openDelay`/`closeDelay` are its `delay`
 *   (0 by default here, as Mantine)/`closeDelay`; keyboard focus always
 *   opens it (Mantine's `events.focus` is off by default), activating the
 *   target and Escape close it, and `events`/`inline`/`middlewares`/
 *   `positionDependencies` aren't ported. The tooltip isn't hoverable
 *   (`disableHoverablePopup`), as Mantine's `pointer-events: none`.
 * - No `Transition`; `keepMounted` is implied by the kit.
 * - `target` (a tooltip for an element elsewhere) isn't ported.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Tooltip as KitTooltip } from "@effect/ui-kit"
import { TooltipClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"
import { type ArrowPosition, arrowStyle, type FloatingPosition, popoverReset, toPlacement } from "./Popover.ts"

export type TooltipSelector = "tooltip" | "arrow"

export interface TooltipOptions<Msg, B extends View.PartTarget<"button" | "a">>
  extends BoxProps, StylesApiProps<TooltipSelector>, ThemeProps
{
  readonly key?: string | undefined
  readonly label: View.Input<Msg>
  /** Whether the tooltip shows. The caller owns it. */
  readonly opened: boolean
  readonly onChange?: ((opened: boolean) => Msg | undefined) | undefined
  readonly onOpen?: NoInfer<Msg> | undefined
  readonly onClose?: NoInfer<Msg> | undefined
  /** The target: a `<button>` or `<a href>` builder. */
  readonly children: B
  /** `top` by default. */
  readonly position?: FloatingPosition | undefined
  /** `5` by default. */
  readonly offset?: number | undefined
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
  /** Accepted for API parity; the top layer needs no z-index. */
  readonly zIndex?: number | string | undefined
}

const defaultProps = {
  position: "top",
  offset: 5,
  arrowSize: 4,
  arrowOffset: 5,
  arrowRadius: 0,
  arrowPosition: "side"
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

interface KitTooltipParts {
  readonly side: string
  readonly align: string
  readonly trigger: <B>(element: B) => B
  readonly positioner: <B>(element: B) => B
  readonly popup: <B>(element: B) => B
  readonly arrow: <B>(element: B) => B
}

export const Tooltip = <Msg, B extends View.PartTarget<"button" | "a">>(
  h: Html.H<Msg>,
  options: TooltipOptions<Msg, B>
) => {
  const props = useProps("Tooltip", defaultProps as Partial<TooltipOptions<Msg, B>>, options)
  const getStyles = createStyles<TooltipSelector, typeof props>({
    name: "Tooltip",
    classes: TooltipClasses,
    props,
    varsResolver: tooltipVars as any,
    rootSelector: "tooltip"
  })
  const { side, align } = toPlacement(props.position, "top")
  const arrowSize = props.arrowSize ?? 4
  const request = (opened: boolean): Msg | undefined =>
    props.onChange !== undefined ? props.onChange(opened) : opened ? props.onOpen : props.onClose
  return KitTooltip(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      open: props.opened && props.disabled !== true,
      disabled: props.disabled,
      delay: props.openDelay ?? 0,
      closeDelay: props.closeDelay ?? 0,
      disableHoverablePopup: true,
      describesTrigger: true,
      side,
      align,
      sideOffset: (props.offset ?? 5) + (props.withArrow ? arrowSize / 2 : 0),
      positionMethod: props.floatingStrategy === "fixed" ? "fixed" : "absolute"
    },
    onEmit: {
      RequestedOpen: () => (props.opened ? undefined : request(true)),
      RequestedClose: () => (props.opened ? request(false) : undefined)
    },
    view: (parts) => {
      const kit = parts as unknown as KitTooltipParts
      const styles = getStyles("tooltip")
      const tooltip = applyBox(h.div, { ...styles, style: { ...styles.style, position: "relative" } }, {
        variant: props.variant,
        mod: [{ multiline: props.multiline }, { "data-fixed": props.floatingStrategy === "fixed" }, props.mod],
        box: props,
        theme: props.theme
      })
      const arrowStyles = getStyles("arrow")
      const arrow = props.withArrow
        ? (() => {
          const element = applyBox(h.div, {
            ...arrowStyles,
            style: {
              ...arrowStyles.style,
              ...arrowStyle({
                side: kit.side,
                align: kit.align,
                arrowSize,
                arrowOffset: props.arrowOffset ?? 5,
                arrowRadius: props.arrowRadius ?? 0,
                arrowPosition: props.arrowPosition ?? "side"
              }) as Record<string, string>
            }
          }, { theme: props.theme })
          return kit.align === "center" || props.arrowPosition === "center" ? kit.arrow(element) : element
        })()
        : undefined
      return h.div.style({ display: "contents" }).children(
        kit.positioner(h.div.attr("style", popoverReset)).children(
          kit.popup(tooltip).children(props.label, arrow)
        ),
        // Mantine also puts `className` on the target.
        kit.trigger(props.className ? (props.children as any).class(props.className) : props.children) as unknown as View.Input<Msg>
      )
    }
  })
}
