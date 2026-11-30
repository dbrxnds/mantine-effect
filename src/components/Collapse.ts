/**
 * Collapse — Mantine `Collapse` on Effect UI, built on the `@effect/ui-kit`
 * headless `Collapsible` (its panel only: Collapse has no trigger).
 *
 * Upstream: `@mantine/core/components/Collapse` (+ `use-collapse`). Same
 * element and the same inline styles at rest: open
 * `box-sizing; opacity: 1; transition: opacity …`, closed adds
 * `height: 0; overflow: hidden; display: none` (no `display` with
 * `keepMounted`), with `aria-hidden` and `inert` while closed. The caller owns
 * `in`; the kit measures the content and runs the height transition, which the
 * port draws from the kit's `--collapsible-panel-height` and transition
 * status, as Mantine's `useCollapse` does with measured heights.
 *
 *   Collapse(h, { in: model.open, children: h.p("Hidden text") })
 *
 * The children are an option: the kit's Collapsible is a child component, so
 * there's no builder to return. Two Collapses under one parent need a `key`.
 *
 * Declared divergences:
 * - The kit adds `id`, `data-open`/`data-closed`, `hidden` on a closed panel
 *   (unless `keepMounted`) and the custom properties
 *   `--collapsible-panel-height`/`--collapsible-panel-width` (`auto` at rest),
 *   plus `animation-name: none` on a panel open on the first render.
 * - While open the port keeps `height: var(--collapsible-panel-height)`
 *   (`auto` at rest), `overflow: hidden` and a `height, opacity` transition
 *   in the inline style, so an open panel clips what overflows it. Mantine
 *   drops those once its transition ends; the port can't tell a settled panel
 *   from an opening one.
 * - `transitionDuration` 0 renders nothing while closed and a bare element
 *   while open, as Mantine does; Mantine also uses 0 under reduced motion
 *   with `theme.respectReducedMotion`, which the port doesn't read.
 * - Mantine's automatic duration (from the height) when `transitionDuration`
 *   is falsy isn't ported: the default is 200ms, as Mantine's default prop.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Collapsible, type CollapsibleTransitionStatus } from "@effect/ui-kit"
import { applyBox, type BoxProps, createStyles, type ThemeProps, useProps } from "../core/styles.ts"

export interface CollapseOptions<Msg> extends BoxProps, ThemeProps {
  /** Whether the content shows. The caller owns it. */
  readonly in: boolean
  readonly children?: View.Input<Msg> | undefined
  /** In ms. Default 200. */
  readonly transitionDuration?: number | undefined
  readonly transitionTimingFunction?: string | undefined
  /** Fades the content as it opens and closes. Default `true`. */
  readonly animateOpacity?: boolean | undefined
  /** Keeps the closed content laid out (height 0) instead of `display: none`. */
  readonly keepMounted?: boolean | undefined
  /** Sent when an open or a close finishes. */
  readonly onTransitionEnd?: Msg | undefined
  /** Names this child among its parent's `Collapse`s. */
  readonly key?: string | undefined
  readonly id?: string | undefined
}

export interface CollapseStyleOptions {
  readonly opened: boolean
  /** The kit's panel is still shown, through its exit. */
  readonly mounted: boolean
  readonly transitionStatus: CollapsibleTransitionStatus
  readonly transitionDuration?: number | undefined
  readonly transitionTimingFunction?: string | undefined
  readonly animateOpacity?: boolean | undefined
  readonly keepMounted?: boolean | undefined
}

/**
 * The inline style of a collapsing element: Mantine's `useCollapse` styles,
 * with the measured height taken from a kit Collapsible's
 * `--collapsible-panel-height`. Shared with Accordion and NavLink.
 */
export const collapseStyle = (options: CollapseStyleOptions): Html.Style => {
  const duration = options.transitionDuration ?? 200
  const timing = options.transitionTimingFunction ?? "ease"
  const animateOpacity = options.animateOpacity ?? true
  const base = {
    boxSizing: "border-box",
    opacity: options.opened || !animateOpacity ? "1" : "0",
    transition: animateOpacity ? `opacity ${duration}ms ${timing}` : "none"
  }
  if (!options.opened && !options.mounted) {
    return {
      ...base,
      height: "0",
      overflow: "hidden",
      ...(options.keepMounted === true ? {} : { display: "none" })
    } as Html.Style
  }
  const collapsed = options.transitionStatus === "starting" || options.transitionStatus === "ending"
  return {
    ...base,
    transition: `height ${duration}ms ${timing}, opacity ${duration}ms ${timing}`,
    overflow: "hidden",
    height: collapsed ? "0" : "var(--collapsible-panel-height)"
  } as Html.Style
}

/**
 * The caller's style over the collapse's opacity and transition, under its
 * height, overflow and display, as `useCollapse` merges them.
 */
export const mergeCollapseStyle = (collapse: Html.Style, caller: Html.Style | Readonly<Record<string, string>>): Html.Style => {
  const { height, overflow, display, ...rest } = collapse as Record<string, string | undefined>
  const out: Record<string, string | undefined> = { ...rest, ...(caller as Record<string, string>) }
  if (height !== undefined) out.height = height
  if (overflow !== undefined) out.overflow = overflow
  if (display !== undefined) out.display = display
  return out as Html.Style
}

/** The kit Collapsible's `keepMounted` for Mantine's: the panel is always in the page. */
export const kitKeepMounted = (keepMounted: boolean | undefined): true | "css" => keepMounted === true ? "css" : true

const defaultProps: Partial<CollapseOptions<unknown>> = {
  transitionDuration: 200,
  transitionTimingFunction: "ease",
  animateOpacity: true
}

export const Collapse = <Msg>(h: Html.H<Msg>, options: CollapseOptions<Msg>) => {
  const props = useProps("Collapse", defaultProps as Partial<CollapseOptions<Msg>>, options)
  const opened = props.in
  // Collapse is a Box with no classes of its own: className, style and style props.
  const resolved = createStyles<"root", typeof props>({ name: "", classes: {}, props })("root", {
    withStaticClass: false
  })
  const element = (style: Html.Style) =>
    applyBox(
      h.div,
      { ...resolved, style: mergeCollapseStyle(style, resolved.style) as Readonly<Record<string, string>> },
      { mod: props.mod, box: props, theme: props.theme }
    ).attr("id", props.id)
  // Without a transition Mantine renders the bare Box, or nothing.
  if (props.transitionDuration === 0) return opened ? element({}).children(props.children) : null
  return Collapsible(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: { open: opened, keepMounted: kitKeepMounted(props.keepMounted) },
    onEmit: {
      Toggled: () => undefined,
      Settled: () => props.onTransitionEnd
    },
    view: (collapsible) =>
      collapsible.panel(element(collapseStyle({
        opened,
        mounted: collapsible.mounted,
        transitionStatus: collapsible.transitionStatus,
        transitionDuration: props.transitionDuration,
        transitionTimingFunction: props.transitionTimingFunction,
        animateOpacity: props.animateOpacity,
        keepMounted: props.keepMounted
      })))!
        .attrs({ "aria-hidden": opened ? "false" : "true", inert: opened ? undefined : "" })
        .children(props.children)
  })
}
