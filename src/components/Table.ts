/**
 * Table and its parts — Mantine `Table`, `Table.Thead`, `Table.Tbody`,
 * `Table.Tfoot`, `Table.Tr`, `Table.Th`, `Table.Td` and `Table.Caption` on
 * Effect UI.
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
 * Declared divergences: the table's settings reach a part only through its
 * `table` option. With both `data` and children, Mantine ignores `data`; the
 * port renders the data rows, then the children. `Table.ScrollContainer` isn't
 * ported (it is a ScrollArea wrapper).
 */
import type { View } from "@effect/ui"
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
  return props.data ? root.children(TableDataRenderer(h, { data: props.data, table: props, theme: props.theme })) : root
}
