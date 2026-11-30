/**
 * Table and its parts — Mantine `Table`, `Table.Thead`, `Table.Tbody`,
 * `Table.Tfoot`, `Table.Tr`, `Table.Th`, `Table.Td`, `Table.Caption`,
 * `Table.ScrollContainer` and `Table.DataRenderer` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Table`. Same DOM (native table
 * elements), classes, data attributes and CSS variables. `Table` returns the
 * `<table>` and each part its element: `.children(...)` lands in them.
 * `data` renders Mantine's `TableDataRenderer` (caption, head, body, foot).
 *
 * Mantine's parts read the table's settings (`striped`, `highlightOnHover`,
 * `withColumnBorders`, `withRowBorders`, `captionSide`, `stickyHeader`) and
 * Styles API through React context. Here a part takes the table's options as
 * `table`; without it, it renders as in a table with Mantine's defaults:
 *
 *   const table = { striped: true, withColumnBorders: true }
 *   Table(h, table).children(
 *     TableThead(h, { table }).children(TableTr(h, { table }).children(TableTh(h, { table }).children("Name"))),
 *     TableTbody(h, { table }).children(TableTr(h, { table }).children(TableTd(h, { table }).children("Carbon")))
 *   )
 *
 *   Table(h, { data: { head: ["Element", "Mass"], body: [["Carbon", "12.011"]] } })
 *
 * With children, `data` is ignored, as in Mantine.
 *
 * `TableScrollContainer` wraps a table in a `ScrollArea` (or, with
 * `type: "native"`, a scrolling `div`) with a minimum table width and a
 * maximum height. Its content is the `children` option, as the ScrollArea is
 * a component:
 *
 *   TableScrollContainer(h, { minWidth: 500, maxHeight: 300, children: Table(h).children(rows) })
 *
 * Declared divergences: Composition (item 2): the table's settings reach a
 * part through its `table` option, as React context can't.
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { TableClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing, rem } from "../core/units.ts"
import { boxElement, type BoxElement, mergeStylesApi } from "./Box.ts"
import { ScrollArea, type ScrollAreaOptions } from "./ScrollArea.ts"

export type TableSelector =
  | "table"
  | "thead"
  | "tbody"
  | "tfoot"
  | "tr"
  | "th"
  | "td"
  | "caption"
  | "scrollContainer"
  | "scrollContainerInner"

export interface TableData<Msg> {
  readonly caption?: View.Input<Msg> | undefined
  readonly head?: ReadonlyArray<View.Input<Msg>> | undefined
  readonly body?: ReadonlyArray<ReadonlyArray<View.Input<Msg>>> | undefined
  readonly foot?: ReadonlyArray<View.Input<Msg>> | undefined
}

export interface TableOptions<Msg> extends BoxProps, StylesApiProps<TableSelector>, ThemeProps {
  /** `table-layout`. */
  readonly layout?: "auto" | "fixed" | (string & {}) | undefined
  /** `caption-side`. Defaults to `bottom`. */
  readonly captionSide?: "top" | "bottom" | undefined
  /** Horizontal cell padding. Defaults to `xs` in Mantine's CSS. */
  readonly horizontalSpacing?: MantineSpacing | undefined
  /** Vertical cell padding. Defaults to `7`. */
  readonly verticalSpacing?: MantineSpacing | undefined
  readonly borderColor?: string | undefined
  readonly stripedColor?: string | undefined
  readonly highlightOnHoverColor?: string | undefined
  /** Stripes odd rows (`true` or `odd`) or even rows. */
  readonly striped?: boolean | "odd" | "even" | undefined
  readonly highlightOnHover?: boolean | undefined
  readonly withTableBorder?: boolean | undefined
  readonly withColumnBorders?: boolean | undefined
  /** Defaults to `true`. */
  readonly withRowBorders?: boolean | undefined
  readonly stickyHeader?: boolean | undefined
  readonly stickyHeaderOffset?: number | string | undefined
  readonly tabularNums?: boolean | undefined
  /** Rows to render, as Mantine's `data` prop. */
  readonly data?: TableData<Msg> | undefined
  readonly variant?: "default" | "vertical" | (string & {}) | undefined
}

const tableDefaults = { withRowBorders: true, verticalSpacing: 7 } as const

export const tableVars = (theme: MantineTheme, props: TableOptions<unknown>) => ({
  table: {
    "--table-layout": props.layout,
    "--table-caption-side": props.captionSide,
    "--table-horizontal-spacing": getSpacing(props.horizontalSpacing),
    "--table-vertical-spacing": getSpacing(props.verticalSpacing),
    "--table-border-color": props.borderColor ? getThemeColor(props.borderColor, theme) : undefined,
    "--table-striped-color": props.striped && props.stripedColor
      ? getThemeColor(props.stripedColor, theme)
      : undefined,
    "--table-highlight-on-hover-color": props.highlightOnHover && props.highlightOnHoverColor
      ? getThemeColor(props.highlightOnHoverColor, theme)
      : undefined,
    "--table-sticky-header-offset": props.stickyHeader ? rem(props.stickyHeaderOffset) : undefined
  }
})

export interface TablePartOptions<Msg> extends BoxProps, StylesApiProps<TableSelector>, ThemeProps {
  /** The options of the `Table` the part is in (Mantine's table context). */
  readonly table?: TableOptions<Msg> | undefined
  readonly variant?: string | undefined
}

type PartTag = "thead" | "tbody" | "tfoot" | "tr" | "th" | "td" | "caption"

interface PartData {
  readonly columnBorder?: boolean
  readonly rowBorder?: boolean
  readonly striped?: boolean
  readonly highlightOnHover?: boolean
  readonly captionSide?: boolean
  readonly stickyHeader?: boolean
}

const partData = (table: TableOptions<unknown>, data: PartData): Record<string, string | undefined> => {
  const striped = table.striped === true ? "odd" : table.striped || undefined
  return {
    "data-with-column-border": data.columnBorder && table.withColumnBorders ? "true" : undefined,
    "data-with-row-border": data.rowBorder && table.withRowBorders ? "true" : undefined,
    "data-striped": data.striped && striped ? striped : undefined,
    "data-hover": data.highlightOnHover && table.highlightOnHover ? "true" : undefined,
    "data-side": data.captionSide ? table.captionSide || "bottom" : undefined,
    "data-sticky": data.stickyHeader && table.stickyHeader ? "true" : undefined
  }
}

const tablePart = <T extends PartTag>(tag: T, data: PartData) => {
  const name = `Table${tag.charAt(0).toUpperCase()}${tag.slice(1)}`
  return <Msg>(h: Html.H<Msg>, options: TablePartOptions<Msg> = {}): BoxElement<Msg, T> => {
    const props = useProps(name, {}, options)
    const table = useProps<TableOptions<Msg>>("Table", tableDefaults, { theme: props.theme, ...props.table })
    const getStyles = createStyles<TableSelector, TableOptions<Msg>>({
      name: "Table",
      classes: TableClasses,
      props: { ...table, ...mergeStylesApi(table, props) },
      rootSelector: "table",
      varsResolver: tableVars
    })
    return applyBox(boxElement(h, tag), getStyles(tag, { className: props.className, style: props.style }), {
      variant: props.variant,
      mod: [partData(table, data), props.mod],
      box: props,
      theme: props.theme
    })
  }
}

export const TableThead = tablePart("thead", { stickyHeader: true })
export const TableTbody = tablePart("tbody", {})
export const TableTfoot = tablePart("tfoot", {})
export const TableTr = tablePart("tr", { rowBorder: true, striped: true, highlightOnHover: true })
export const TableTh = tablePart("th", { columnBorder: true })
export const TableTd = tablePart("td", { columnBorder: true })
export const TableCaption = tablePart("caption", { captionSide: true })

const present = (value: unknown) => value !== undefined && value !== null && value !== false && value !== ""

/** Mantine's `TableDataRenderer`: the rows of `data`, with the table's parts. */
export const TableDataRenderer = <Msg>(h: Html.H<Msg>, options: {
  readonly data: TableData<Msg>
  /** The options of the `Table` the rows are in. */
  readonly table?: TableOptions<Msg> | undefined
  readonly theme?: MantineTheme | undefined
}) => {
  const { data } = options
  const part = { table: options.table, theme: options.theme }
  return [
    present(data.caption) && TableCaption(h, part).children(data.caption),
    data.head && TableThead(h, part).children(
      TableTr(h, part).children(data.head.map((item) => TableTh(h, part).children(item)))
    ),
    data.body && TableTbody(h, part).children(
      data.body.map((row) => TableTr(h, part).children(row.map((item) => TableTd(h, part).children(item))))
    ),
    data.foot && TableTfoot(h, part).children(
      TableTr(h, part).children(data.foot.map((item) => TableTh(h, part).children(item)))
    )
  ]
}

export const Table = <Msg>(h: Html.H<Msg>, options: TableOptions<Msg> = {}) => {
  const props = useProps<TableOptions<Msg>>("Table", tableDefaults, options)
  const getStyles = createStyles<TableSelector, typeof props>({
    name: "Table",
    classes: TableClasses,
    props,
    rootSelector: "table",
    varsResolver: tableVars
  })
  const root = applyBox(h.table, getStyles("table"), {
    variant: props.variant,
    mod: [{ "data-with-table-border": props.withTableBorder, "data-tabular-nums": props.tabularNums }, props.mod],
    box: props,
    theme: props.theme
  })
  const data = props.data
  if (!data) return root
  // Mantine renders `children || data`: the data rows only without children.
  return root.forward((node) => {
    const element = View.build(node, [])
    if (element.children.length > 0) return element
    return {
      ...element,
      children: View.children(TableDataRenderer(h, { data, table: props, theme: props.theme })) as typeof element.children
    }
  })
}

export type TableScrollContainerSelector = "scrollContainer" | "scrollContainerInner"

export interface TableScrollContainerOptions<Msg>
  extends BoxProps, StylesApiProps<TableScrollContainerSelector>, ThemeProps
{
  /** `min-width` of the table: the container scrolls horizontally below it. */
  readonly minWidth: number | string
  /** `max-height` of the container: it scrolls vertically above it. */
  readonly maxHeight?: number | string | undefined
  /** `scrollarea` (Mantine's `ScrollArea`, the default) or `native` (`overflow: auto`). */
  readonly type?: "scrollarea" | "native" | undefined
  /** Options of the `ScrollArea`, with `type: "scrollarea"`. */
  readonly scrollAreaProps?: Omit<ScrollAreaOptions<Msg>, "children"> | undefined
  /** The table. */
  readonly children?: View.Input<Msg> | undefined
  readonly variant?: string | undefined
  /** Names the container's `ScrollArea` among its parent's scroll areas. */
  readonly key?: string | undefined
}

export const tableScrollContainerVars = (
  _theme: unknown,
  { minWidth, maxHeight, type }: Pick<TableScrollContainerOptions<unknown>, "minWidth" | "maxHeight" | "type">
) => ({
  scrollContainer: {
    "--table-min-width": rem(minWidth),
    "--table-max-height": rem(maxHeight),
    "--table-overflow": type === "native" ? "auto" : undefined
  }
})

export const TableScrollContainer = <Msg>(h: Html.H<Msg>, options: TableScrollContainerOptions<Msg>) => {
  const props = useProps<TableScrollContainerOptions<Msg>>("TableScrollContainer", { type: "scrollarea" }, options)
  const getStyles = createStyles<TableScrollContainerSelector, typeof props>({
    name: "TableScrollContainer",
    classes: TableClasses,
    props,
    rootSelector: "scrollContainer",
    varsResolver: tableScrollContainerVars
  })
  const container = getStyles("scrollContainer")
  const inner = applyBox(h.div, getStyles("scrollContainerInner"), {}).children(props.children)
  if (props.type === "scrollarea") {
    const {
      classNames: _classNames,
      styles: _styles,
      vars: _vars,
      attributes: _attributes,
      unstyled: _unstyled,
      className: _className,
      style: _style,
      minWidth: _minWidth,
      maxHeight,
      type: _type,
      scrollAreaProps,
      children: _children,
      key,
      ...box
    } = props
    return ScrollArea(h, {
      offsetScrollbars: maxHeight ? "xy" : "x",
      ...scrollAreaProps,
      ...box,
      ...(key === undefined ? {} : { key }),
      className: container.className,
      style: container.style as Html.Style,
      attributes: { root: container.attributes },
      children: inner
    })
  }
  return applyBox(h.div, container, { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
    .children(inner)
}
