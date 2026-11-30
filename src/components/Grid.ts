/**
 * Grid, GridCol — Mantine `Grid` and `Grid.Col` on Effect UI: a 12-column
 * (by default) flex grid.
 *
 * Upstream: `@mantine/core/components/Grid`. Same DOM
 * (`[container >] root > inner > col…`), classes and CSS variables. `Grid`
 * returns the inner element: `.children(...)` lands where Mantine puts
 * `children`. `GridCol` returns the column.
 *
 * Mantine's columns read `columns`, `grow` and the Styles API from the grid
 * through React context. Here a column takes the grid's options as `grid`:
 *
 *   const grid = { columns: 24, gutter: "lg" }
 *   Grid(h, grid).children(GridCol(h, { span: 12, grid }).children("a"), GridCol(h, { span: 12, grid }).children("b"))
 *
 * Declared divergences: `gutter`, `span`, `offset` and `order` take a single
 * value, not responsive objects. Mantine writes `--grid-gutter` and the
 * `--col-*` variables into generated `<style>` elements for random `__m__-*`
 * classes; the port writes them inline, so neither the `<style>` elements nor
 * the classes exist. The grid's settings reach a column only through its
 * `grid` option. Mantine leaks `overflow` onto the root as a DOM attribute;
 * the port only writes `--grid-overflow`.
 */
import type { Html } from "@effect/ui/html"
import { GridClasses } from "../core/classes.ts"
import type { MantineBreakpoint } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"
import { mergeStylesApi } from "./Box.ts"

export type GridSelector = "container" | "root" | "inner" | "col"

export interface GridOptions extends BoxProps, StylesApiProps<GridSelector>, ThemeProps {
  /** Gap between columns. Defaults to `md`. */
  readonly gutter?: MantineSpacing | undefined
  /** Columns in the last row grow to fill it. */
  readonly grow?: boolean | undefined
  /** `justify-content` of the columns. */
  readonly justify?: string | undefined
  /** `align-items` of the columns. */
  readonly align?: string | undefined
  /** Number of columns in a row. Defaults to `12`. */
  readonly columns?: number | undefined
  /** `overflow` of the root. */
  readonly overflow?: string | undefined
  /** `media` (the default) or `container` queries; `container` with `breakpoints` adds the container wrapper. */
  readonly type?: "media" | "container" | undefined
  readonly breakpoints?: Partial<Record<MantineBreakpoint, string>> | undefined
  readonly variant?: string | undefined
}

const gridDefaults: Partial<GridOptions> = { gutter: "md", grow: false, columns: 12 }

export const gridVars = (_theme: unknown, { justify, align, overflow, gutter }: GridOptions) => ({
  root: {
    "--grid-justify": justify,
    "--grid-align": align,
    "--grid-overflow": overflow,
    "--grid-gutter": getSpacing(gutter)
  }
})

export const Grid = <Msg>(h: Html.H<Msg>, options: GridOptions = {}) => {
  const props = useProps("Grid", gridDefaults, options)
  const getStyles = createStyles<GridSelector, typeof props>({
    name: "Grid",
    classes: GridClasses,
    props,
    varsResolver: gridVars
  })
  return styled(h.div, getStyles, "inner").forward((inner) => {
    const root = applyBox(h.div, getStyles("root"), {
      variant: props.variant,
      mod: props.mod,
      box: props,
      theme: props.theme
    }).children(inner)
    return props.type === "container" && props.breakpoints
      ? styled(h.div, getStyles, "container").children(root)
      : root
  })
}

export type GridColSpan = number | "auto" | "content"

export interface GridColOptions extends BoxProps, StylesApiProps<GridSelector>, ThemeProps {
  /** Columns the column spans, `auto` or `content`. Defaults to `12`. */
  readonly span?: GridColSpan | undefined
  /** `order` of the column. */
  readonly order?: number | undefined
  /** Columns left empty before the column. */
  readonly offset?: number | undefined
  /** The options of the `Grid` the column is in (Mantine's grid context). */
  readonly grid?: GridOptions | undefined
  readonly variant?: string | undefined
}

const getColumnFlexBasis = (span: GridColSpan | undefined, columns: number) =>
  span === "content" ? "auto" : span === "auto" ? "0rem" : span ? `${100 / (columns / span)}%` : undefined

const getColumnMaxWidth = (span: GridColSpan | undefined, columns: number, grow: boolean | undefined) =>
  grow || span === "auto" ? "100%" : span === "content" ? "unset" : getColumnFlexBasis(span, columns)

const getColumnFlexGrow = (span: GridColSpan | undefined, grow: boolean | undefined) =>
  !span ? undefined : span === "auto" || grow ? "1" : "auto"

const getColumnOffset = (offset: number | undefined, columns: number) =>
  offset === 0 ? "0" : offset ? `${100 / (columns / offset)}%` : undefined

export const gridColVars = (
  { span, order, offset }: GridColOptions,
  { columns, grow }: { readonly columns: number; readonly grow: boolean | undefined }
) => {
  const base = span === undefined ? 12 : span
  return {
    "--col-order": order?.toString(),
    "--col-flex-grow": getColumnFlexGrow(base, grow),
    "--col-flex-basis": getColumnFlexBasis(base, columns),
    "--col-width": base === "content" ? "auto" : undefined,
    "--col-max-width": getColumnMaxWidth(base, columns, grow),
    "--col-offset": getColumnOffset(offset, columns)
  }
}

export const GridCol = <Msg>(h: Html.H<Msg>, options: GridColOptions = {}) => {
  const props = useProps("GridCol", { span: 12 }, options)
  const grid = useProps("Grid", gridDefaults, { theme: props.theme, ...props.grid })
  const getStyles = createStyles<GridSelector, GridOptions>({
    name: "Grid",
    classes: GridClasses,
    props: { ...grid, ...mergeStylesApi(grid, props) },
    varsResolver: gridVars
  })
  const vars = gridColVars(props, { columns: grid.columns ?? 12, grow: grid.grow })
  const styles = getStyles("col", { className: props.className, style: { ...vars, ...props.style } })
  return applyBox(h.div, styles, { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
