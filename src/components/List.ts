/**
 * List, ListItem — Mantine `List` and `List.Item` on Effect UI.
 *
 * Upstream: `@mantine/core/components/List`. Same DOM
 * (`ul|ol > li > div.itemWrapper > [span.itemIcon] span.itemLabel`), classes,
 * data attributes and CSS variables. `List` returns the list:
 * `.children(...)` lands in it. `ListItem` returns the label: its
 * `.children(...)` lands where Mantine puts an item's `children`.
 *
 * Mantine's items read the list's `icon`, `center` and Styles API through
 * React context. Here an item takes the list's options as `list`:
 *
 *   const list = { icon: CheckIcon(h), center: true, spacing: "xs" }
 *   List(h, list).children(ListItem(h, { list }).children("One"), ListItem(h, { list }).children("Two"))
 *
 * Declared divergences: Composition (item 2): the list's settings reach an
 * item through its `list` option, as React context can't.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ListClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getFontSize, getLineHeight, getSpacing, type MantineSize, type MantineSpacing } from "../core/units.ts"
import { type BoxElement, mergeStylesApi } from "./Box.ts"

export type ListSelector = "root" | "item" | "itemWrapper" | "itemIcon" | "itemLabel"

export interface ListOptions<Msg> extends BoxProps, StylesApiProps<ListSelector>, ThemeProps {
  /** `unordered` (`<ul>`, the default) or `ordered` (`<ol>`). */
  readonly type?: "ordered" | "unordered" | undefined
  /** Font size and line height: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Gap between items. */
  readonly spacing?: MantineSpacing | undefined
  /** Indents the items. */
  readonly withPadding?: boolean | undefined
  /** An icon for every item, replacing the list style. */
  readonly icon?: View.Input<Msg> | undefined
  /** Centers each item's icon with its content. */
  readonly center?: boolean | undefined
  /** `list-style-type`. */
  readonly listStyleType?: string | undefined
  readonly variant?: string | undefined
}

export const listVars = (_theme: unknown, { size, spacing }: ListOptions<unknown>) => ({
  root: {
    "--list-fz": getFontSize(size),
    "--list-lh": getLineHeight(size),
    "--list-spacing": getSpacing(spacing)
  }
})

const present = (value: unknown) => value !== undefined && value !== null && value !== false && value !== ""

export const List = <Msg>(h: Html.H<Msg>, options: ListOptions<Msg> = {}): BoxElement<Msg, "ul"> => {
  const props = useProps<ListOptions<Msg>>("List", { type: "unordered" }, options)
  const getStyles = createStyles<ListSelector, typeof props>({
    name: "List",
    classes: ListClasses,
    props,
    varsResolver: listVars
  })
  return applyBox(
    props.type === "unordered" ? h.ul : (h.ol as unknown as typeof h.ul),
    getStyles("root", { style: { listStyleType: props.listStyleType } }),
    {
      variant: props.variant,
      size: props.size,
      mod: [{ "with-padding": props.withPadding, type: present(props.icon) ? "none" : props.listStyleType }, props.mod],
      box: props,
      theme: props.theme
    }
  )
}

export interface ListItemOptions<Msg> extends BoxProps, StylesApiProps<ListSelector>, ThemeProps {
  /** The item's icon, over the list's. */
  readonly icon?: View.Input<Msg> | undefined
  /** The options of the `List` the item is in (Mantine's list context). */
  readonly list?: ListOptions<Msg> | undefined
  readonly variant?: string | undefined
}

export const ListItem = <Msg>(h: Html.H<Msg>, options: ListItemOptions<Msg> = {}) => {
  const props = useProps("ListItem", null, options)
  const list = useProps<ListOptions<Msg>>("List", { type: "unordered" }, { theme: props.theme, ...props.list })
  const getStyles = createStyles<ListSelector, ListOptions<Msg>>({
    name: "List",
    classes: ListClasses,
    props: { ...list, ...mergeStylesApi(list, props) },
    varsResolver: listVars
  })
  const icon = present(props.icon) ? props.icon : list.icon
  return styled(h.span, getStyles, "itemLabel").forward((label) =>
    applyBox(h.li, getStyles("item", { className: props.className, style: props.style }), {
      variant: props.variant,
      mod: [{ "with-icon": present(icon), centered: list.center }, props.mod],
      box: props,
      theme: props.theme
    }).children(
      styled(h.div, getStyles, "itemWrapper").children(
        present(icon) && styled(h.span, getStyles, "itemIcon").children(icon),
        label
      )
    )
  )
}
