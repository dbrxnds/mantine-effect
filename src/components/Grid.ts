/**
 * Grid, GridCol — Mantine `Grid` and `Grid.Col` on Effect UI: a 12-column
 * (by default) flex grid.
 *
 * Upstream: `@mantine/core/components/Grid`. Same DOM
 * (`[container >] root > inner > col…`), classes and CSS variables. `Grid`
 * returns the inner element: `.children(...)` lands where Mantine puts
 * `children`. `GridCol` returns the column.
 *
 * `gap`, `rowGap`, `columnGap` and a column's `span`, `offset`, `order` and
 * `align` take a value or one per breakpoint. Mantine's `GridVariables` and
 * `GridColVariables` write them into `<style>` elements for generated
 * classes. The port turns media values on through `core/responsive.ts`'s
 * generated rules; the grid's own `breakpoints` and `type: "container"`
 * (container queries named `mantine-grid`) need their own rules, written
 * with `InlineStyles` as the element's first child (Mantine renders it
 * before the element).
 *
 * Mantine's columns read `columns`, `grow`, `breakpoints`, `type` and the
 * Styles API from the grid through React context. Here a column takes the
 * grid's options as `grid`:
 *
 *   const grid = { columns: 24, gap: { base: "xs", md: "lg" } }
 *   Grid(h, grid).children(
 *     GridCol(h, { grid, span: { base: 24, md: 12 } }).children("a"),
 *     GridCol(h, { grid, span: { base: 24, md: 12 } }).children("b")
 *   )
 *
 * Declared divergences:
 * - Composition (item 2): the grid's settings reach a column through its
 *   `grid` option, as React context can't.
 * - Mantine's own bug (item 4): Mantine leaks `overflow` onto the root as a
 *   DOM attribute; the port only writes `--grid-overflow`.
 */
import type { Html } from "@effect/ui/html"
import { GridClasses } from "../core/classes.ts"
import { getBaseValue, getSortedBreakpoints, InlineStyles, type ResponsiveProp } from "../core/responsive.ts"
import type { MantineBreakpoint, MantineTheme } from "../core/theme.ts"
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
import { mergeStylesApi, responsiveVariables } from "./Box.ts"

export type GridSelector = "container" | "root" | "inner" | "col"

export interface GridOptions extends BoxProps, StylesApiProps<GridSelector>, ThemeProps {
  /** Gap between rows and columns, or one per breakpoint. Defaults to `md`. */
  readonly gap?: ResponsiveProp<MantineSpacing> | undefined
  /** Gap between rows, over `gap`. */
  readonly rowGap?: ResponsiveProp<MantineSpacing> | undefined
  /** Gap between columns, over `gap`. */
  readonly columnGap?: ResponsiveProp<MantineSpacing> | undefined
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
  /** `media` (the default) or `container` queries for responsive values. */
  readonly type?: "media" | "container" | undefined
  /** Breakpoints of the responsive values, over the theme's (required for `container`). */
  readonly breakpoints?: Partial<Record<MantineBreakpoint, string>> | undefined
  readonly variant?: string | undefined
}

const gridDefaults: Partial<GridOptions> = { gap: "md", columns: 12 }

export const gridVars = (_theme: unknown, { justify, align, overflow }: GridOptions) => ({
  root: {
    "--grid-justify": justify,
    "--grid-align": align,
    "--grid-overflow": overflow
  }
})

type Declarations = Record<string, Record<string, string | undefined>>

const at = (value: unknown, breakpoint: string): unknown =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>)[breakpoint] : undefined

/**
 * Builds Mantine's per-breakpoint declarations: `base`, then each of the
 * breakpoints (the grid's or the theme's) that sets something, by width.
 */
const byBreakpoint = (
  base: Readonly<Record<string, string | undefined>>,
  breakpoints: Readonly<Record<string, string>>,
  declare: (breakpoint: string, out: Record<string, string | undefined>) => void
): Declarations => {
  const out: Declarations = { base: { ...base } }
  for (const { value } of getSortedBreakpoints(Object.keys(breakpoints), breakpoints)) {
    const declarations: Record<string, string | undefined> = {}
    declare(value, declarations)
    if (Object.keys(declarations).length > 0) out[value] = declarations
  }
  return out
}

const variablesFor = (
  declarations: Declarations,
  theme: MantineTheme,
  grid: Pick<GridOptions, "breakpoints" | "type">
) => {
  if (grid.type === "container") {
    const breakpoints = grid.breakpoints ?? theme.breakpoints
    return responsiveVariables(declarations, theme, {
      container: (breakpoint) => `mantine-grid (min-width: ${breakpoints[breakpoint as MantineBreakpoint]})`
    })
  }
  return responsiveVariables(declarations, theme, grid.breakpoints ? { breakpoints: grid.breakpoints } : {})
}

/** Mantine's `GridVariables`. */
export const gridVariables = (theme: MantineTheme, { gap, rowGap, columnGap, breakpoints }: GridOptions): Declarations =>
  byBreakpoint(
    {
      "--grid-gap": getSpacing(getBaseValue(gap)),
      "--grid-row-gap": getSpacing(getBaseValue(rowGap)),
      "--grid-column-gap": getSpacing(getBaseValue(columnGap))
    },
    breakpoints ?? theme.breakpoints,
    (breakpoint, out) => {
      if (at(gap, breakpoint) !== undefined) out["--grid-gap"] = getSpacing(at(gap, breakpoint))
      if (at(rowGap, breakpoint) !== undefined) out["--grid-row-gap"] = getSpacing(at(rowGap, breakpoint))
      if (at(columnGap, breakpoint) !== undefined) out["--grid-column-gap"] = getSpacing(at(columnGap, breakpoint))
    }
  )

export const Grid = <Msg>(h: Html.H<Msg>, options: GridOptions = {}) => {
  const props = useProps("Grid", gridDefaults, options)
  const getStyles = createStyles<GridSelector, typeof props>({
    name: "Grid",
    classes: GridClasses,
    props,
    varsResolver: gridVars
  })
  const variables = variablesFor(gridVariables(props.theme, props), props.theme, props)
  return styled(h.div, getStyles, "inner").forward((inner) => {
    const root = applyBox(h.div, getStyles("root", { className: variables.className, style: variables.style }), {
      variant: props.variant,
      mod: props.mod,
      box: props,
      theme: props.theme
    }).children(InlineStyles(h, variables.css), inner)
    return props.type === "container" && props.breakpoints
      ? styled(h.div, getStyles, "container").children(root)
      : root
  })
}

export type GridColSpan = number | "auto" | "content"

export interface GridColOptions extends BoxProps, StylesApiProps<GridSelector>, ThemeProps {
  /** Columns the column spans, `auto` or `content`, or one per breakpoint. Defaults to `12`. */
  readonly span?: ResponsiveProp<GridColSpan> | undefined
  /** `order` of the column, or one per breakpoint. */
  readonly order?: ResponsiveProp<number> | undefined
  /** Columns left empty before the column, or one per breakpoint. */
  readonly offset?: ResponsiveProp<number> | undefined
  /** `align-self` of the column, or one per breakpoint. */
  readonly align?: ResponsiveProp<string> | undefined
  /** The options of the `Grid` the column is in (Mantine's grid context). */
  readonly grid?: GridOptions | undefined
  readonly variant?: string | undefined
}

const getColumnFlexBasis = (span: GridColSpan | undefined, columns: number) => {
  if (span === "content") return "auto"
  if (span === "auto") return "0rem"
  if (!span) return undefined
  if (span === columns) return "100%"
  return `calc(${100 * span / columns}% - ${(columns - span) / columns} * var(--grid-column-gap))`
}

const getColumnMaxWidth = (span: GridColSpan | undefined, columns: number, grow: boolean | undefined) =>
  grow || span === "auto" ? "100%" : span === "content" ? "unset" : getColumnFlexBasis(span, columns)

const getColumnFlexGrow = (span: GridColSpan | undefined, grow: boolean | undefined) =>
  !span ? undefined : span === "auto" || grow ? "1" : "auto"

const getColumnOffset = (offset: number | undefined, columns: number) =>
  offset === 0 ? "0" : offset ? `calc(${100 * offset / columns}% + ${offset / columns} * var(--grid-column-gap))` : undefined

/** Mantine's `GridColVariables`. */
export const gridColVariables = (
  theme: MantineTheme,
  { span, order, offset, align }: GridColOptions,
  { columns, grow, breakpoints }: Pick<GridOptions, "columns" | "grow" | "breakpoints">
): Declarations => {
  const cols = columns ?? 12
  const baseValue = getBaseValue(span)
  const baseSpan = baseValue === undefined ? 12 : baseValue
  return byBreakpoint(
    {
      "--col-order": getBaseValue(order)?.toString(),
      "--col-flex-grow": getColumnFlexGrow(baseSpan, grow),
      "--col-flex-basis": getColumnFlexBasis(baseSpan, cols),
      "--col-width": baseSpan === "content" ? "auto" : undefined,
      "--col-max-width": getColumnMaxWidth(baseSpan, cols, grow),
      "--col-offset": getColumnOffset(getBaseValue(offset), cols),
      "--col-align-self": getBaseValue(align)
    },
    breakpoints ?? theme.breakpoints,
    (breakpoint, out) => {
      const atOrder = at(order, breakpoint) as number | undefined
      const atSpan = at(span, breakpoint) as GridColSpan | undefined
      const atOffset = at(offset, breakpoint) as number | undefined
      const atAlign = at(align, breakpoint) as string | undefined
      if (atOrder !== undefined) out["--col-order"] = atOrder.toString()
      if (atSpan !== undefined) {
        out["--col-flex-grow"] = getColumnFlexGrow(atSpan, grow)
        out["--col-flex-basis"] = getColumnFlexBasis(atSpan, cols)
        out["--col-width"] = atSpan === "content" ? "auto" : undefined
        out["--col-max-width"] = getColumnMaxWidth(atSpan, cols, grow)
      }
      if (atOffset !== undefined) out["--col-offset"] = getColumnOffset(atOffset, cols)
      if (atAlign !== undefined) out["--col-align-self"] = atAlign
    }
  )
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
  const variables = variablesFor(gridColVariables(props.theme, props, grid), props.theme, grid)
  const styles = getStyles("col", {
    className: [props.className, variables.className].filter(Boolean).join(" "),
    style: { ...variables.style, ...props.style }
  })
  const col = applyBox(h.div, styles, { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
  return variables.css === "" ? col : col.children(InlineStyles(h, variables.css))
}
