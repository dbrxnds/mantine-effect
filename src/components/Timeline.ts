/**
 * Timeline and TimelineItem — Mantine `Timeline` and `Timeline.Item` on
 * Effect UI.
 *
 * Upstream: `@mantine/core/components/Timeline`. Same DOM
 * (`root > item > ([itemOpposite | itemBody], itemBullet, [itemBody | itemOpposite])`),
 * classes, data attributes and CSS variables.
 *
 * Mantine's Timeline clones its children to tell each item its index,
 * whether it's active and the alignment. Here the items are data:
 * `Timeline(h, { active: 1, items: [{ title: "Created", children: "…" }, …] })`
 * returns the root with the items in it. `TimelineItem(h, options)` renders
 * one item on its own, with `active`, `lineActive` and `align` given
 * explicitly; it returns the item's content builder (`.children(...)` lands
 * where Mantine puts an item's `children`).
 *
 * Declared divergences (composition, rule 2): items are an `items`
 * option rather than children (no React `Children`/`cloneElement`). A lone
 * `TimelineItem` takes the Styles API props Mantine would read from the
 * Timeline's context (`classNames`, `styles`, `unstyled`) in its own options.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import { TimelineClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"

export type TimelineSelector = "root" | "item" | "itemBody" | "itemTitle" | "itemBullet" | "itemContent" | "itemOpposite"
export type TimelineItemSelector = Exclude<TimelineSelector, "root">

export interface TimelineItemOptions<Msg> extends BoxProps, StylesApiProps<TimelineItemSelector>, ThemeProps {
  readonly title?: View.Input<Msg> | undefined
  /** Content of the bullet. */
  readonly bullet?: View.Input<Msg> | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color of the active bullet and line. */
  readonly color?: string | undefined
  readonly lineVariant?: "solid" | "dashed" | "dotted" | undefined
  /** Highlights the bullet. Inside a `Timeline`, `true` forces it; otherwise `active` decides. */
  readonly active?: boolean | undefined
  /** Highlights the line below. Inside a `Timeline`, `true` forces it. */
  readonly lineActive?: boolean | undefined
  /** Bullet side. A Timeline sets it from its own `align`. */
  readonly align?: "left" | "right" | undefined
  /** Content on the other side of the bullet; any item with one sets the Timeline's `data-opposite`. */
  readonly opposite?: View.Input<Msg> | undefined
  /** Swaps the sides of the body and the opposite content. */
  readonly alternate?: boolean | undefined
  /** The item's content, when the item is given to `Timeline` as data. */
  readonly children?: View.Input<Msg> | undefined
}

export interface TimelineOptions<Msg> extends BoxProps, StylesApiProps<TimelineSelector>, ThemeProps {
  readonly items?: ReadonlyArray<TimelineItemOptions<Msg>> | undefined
  /** Index of the last active item. Defaults to -1 (none). */
  readonly active?: number | undefined
  /** Activates items from the end. */
  readonly reverseActive?: boolean | undefined
  /** Theme color key or any CSS color of active items. */
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** In px or any CSS length. */
  readonly bulletSize?: number | string | undefined
  /** Defaults to `"left"`. */
  readonly align?: "left" | "right" | undefined
  /** In px or any CSS length. */
  readonly lineWidth?: number | string | undefined
  readonly autoContrast?: boolean | undefined
}

export const timelineVars = (theme: MantineTheme, props: TimelineOptions<any>) => {
  const { bulletSize, lineWidth, radius, color, autoContrast } = props
  return {
    root: {
      "--tl-bullet-size": rem(bulletSize),
      "--tl-line-width": rem(lineWidth),
      "--tl-radius": radius === undefined ? undefined : getRadius(radius),
      "--tl-color": color ? getThemeColor(color, theme) : undefined,
      "--tl-icon-color": getAutoContrastValue(autoContrast, theme)
        ? getContrastColor({ color, theme, autoContrast })
        : undefined
    }
  }
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

/** One item, drawn with the Timeline's `getStyles` plus the item's own Styles API props. */
const timelineItem = <Msg>(
  h: Html.H<Msg>,
  getStyles: GetStyles<TimelineSelector>,
  item: TimelineItemOptions<Msg>,
  state: { readonly active: boolean; readonly lineActive: boolean; readonly align: string | undefined },
  theme: MantineTheme
) => {
  const own = (selector: TimelineItemSelector, extra: { className?: string | undefined; style?: Html.Style | undefined } = {}) =>
    getStyles(selector, {
      className: [item.classNames?.[selector], extra.className].filter(Boolean).join(" ") || undefined,
      style: { ...item.styles?.[selector], ...extra.style }
    })
  const content = applyBox(h.div, own("itemContent"))
  const bodyFirst = (state.align === "left" && !!item.alternate) || (state.align === "right" && !item.alternate)
  return content.forward((contentNode) => {
    const opposite = item.opposite !== undefined && item.opposite !== null &&
      applyBox(h.div, own("itemOpposite")).children(item.opposite)
    const body = applyBox(h.div, own("itemBody")).children(
      present(item.title) && applyBox(h.div, own("itemTitle")).children(item.title),
      contentNode
    )
    return applyBox(
      h.div,
      own("item", {
        className: item.className,
        style: {
          "--tli-radius": item.radius !== undefined ? getRadius(item.radius) : undefined,
          "--tli-color": item.color ? getThemeColor(item.color, theme) : undefined,
          "--tli-border-style": item.lineVariant || undefined,
          ...item.style
        } as Html.Style
      }),
      {
        mod: [{ "line-active": state.lineActive, active: state.active, alternate: item.alternate }, item.mod],
        box: item,
        theme
      }
    ).children(
      bodyFirst ? body : opposite,
      applyBox(h.div, own("itemBullet"), {
        mod: { "with-child": present(item.bullet), align: state.align, active: state.active }
      }).children(item.bullet),
      bodyFirst ? opposite : body
    )
  })
}

export const TimelineItem = <Msg>(h: Html.H<Msg>, options: TimelineItemOptions<Msg> = {}) => {
  const props = useProps("TimelineItem", null, options)
  const getStyles = createStyles<TimelineSelector, any>({
    name: "Timeline",
    classes: TimelineClasses,
    props: { theme: props.theme, unstyled: props.unstyled, attributes: props.attributes, vars: props.vars }
  })
  return timelineItem(h, getStyles, props, {
    active: props.active === true,
    lineActive: props.lineActive === true,
    align: props.align
  }, props.theme)
}

export const Timeline = <Msg>(h: Html.H<Msg>, options: TimelineOptions<Msg> = {}) => {
  const props = useProps("Timeline", { active: -1, align: "left" } as Partial<TimelineOptions<Msg>>, options)
  const { theme, align, reverseActive } = props
  const active = props.active ?? -1
  const getStyles = createStyles<TimelineSelector, typeof props>({
    name: "Timeline",
    classes: TimelineClasses,
    props,
    varsResolver: timelineVars
  })
  const items = props.items ?? []
  const hasOpposite = items.some((item) => item.opposite !== undefined && item.opposite !== null)
  return applyBox(h.div, getStyles("root"), { mod: [{ align, opposite: hasOpposite }, props.mod], box: props, theme }).children(
    items.map((options, index) => {
      const item = useProps("TimelineItem", null, { ...options, theme })
      return timelineItem(h, getStyles, item, {
        align,
        active: item.active || (reverseActive ? active >= items.length - index - 1 : active >= index),
        lineActive: item.lineActive || (reverseActive ? active >= items.length - index - 1 : active - 1 >= index)
      }, theme).children(item.children)
    })
  )
}
