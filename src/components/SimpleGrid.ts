/**
 * SimpleGrid — Mantine `SimpleGrid` on Effect UI: a CSS grid of equal columns.
 *
 * Upstream: `@mantine/core/components/SimpleGrid`. Same DOM, classes, data
 * attributes and CSS variables (`--sg-cols`, `--sg-spacing-x`,
 * `--sg-spacing-y`, `--sg-min-col-width`, `--sg-auto-rows`). With
 * `type: "container"` the grid sits in Mantine's container-query wrapper and
 * its responsive values are container queries. The returned builder is the
 * grid: `.children(...)` lands in it.
 *
 *   SimpleGrid(h, { cols: { base: 1, sm: 2, lg: 4 }, spacing: { base: "xs", md: "lg" } }).children(a, b, c)
 *   SimpleGrid(h, { type: "container", cols: { base: 1, "400px": 2, "800px": 4 } }).children(a, b, c)
 *   SimpleGrid(h, { minColWidth: 200, autoFlow: "auto-fit" }).children(a, b, c)
 *
 * Mantine's `SimpleGridMediaVariables`/`SimpleGridContainerVariables` write a
 * `<style>` element for a generated class. The port turns media values on
 * through `core/responsive.ts`'s generated rules, and writes container
 * queries with `InlineStyles` as the grid's first child (Mantine renders it
 * before the grid); the rules have the same effect.
 *
 * Declared divergences: Mantine's own bug (item 4): with `type: "container"`
 * Mantine also turns a `base` key into an `@container simple-grid
 * (min-width: base)` rule, which browsers drop as invalid; the port writes
 * `base` only as the base value.
 */
import type { Html } from "@effect/ui/html"
import { SimpleGridClasses } from "../core/classes.ts"
import { getBaseValue, InlineStyles, type ResponsiveProp } from "../core/responsive.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing, px, rem } from "../core/units.ts"
import { responsiveVariables } from "./Box.ts"

export type SimpleGridSelector = "root" | "container"

export interface SimpleGridOptions extends BoxProps, StylesApiProps<SimpleGridSelector>, ThemeProps {
  /** Number of columns, or one per breakpoint. Defaults to `1`. Ignored with `minColWidth`. */
  readonly cols?: ResponsiveProp<number> | undefined
  /** Gap between columns, or one per breakpoint. Defaults to `md`. */
  readonly spacing?: ResponsiveProp<MantineSpacing> | undefined
  /** Gap between rows, or one per breakpoint. Defaults to `spacing`. */
  readonly verticalSpacing?: ResponsiveProp<MantineSpacing> | undefined
  /** `media` (the default) or `container` queries for responsive values. */
  readonly type?: "media" | "container" | undefined
  /** Minimum column width: columns are generated with `repeat(auto-fill|auto-fit, minmax(…))`. */
  readonly minColWidth?: number | string | undefined
  /** With `minColWidth`: `auto-fill` (the default) or `auto-fit`. */
  readonly autoFlow?: "auto-fill" | "auto-fit" | undefined
  /** `grid-auto-rows`. */
  readonly autoRows?: string | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<SimpleGridOptions> = { cols: 1, spacing: "md", type: "media" }

const getMinColWidthValue = (value: number | string | undefined) =>
  value === undefined ? undefined : typeof value === "number" ? rem(value) : value

const keysOf = (value: unknown): Array<string> =>
  typeof value === "object" && value !== null ? Object.keys(value) : []

/** Mantine's SimpleGrid variables: declarations per breakpoint. */
export const simpleGridVariables = (
  theme: MantineTheme,
  { spacing, verticalSpacing, cols, minColWidth, autoRows, type }: SimpleGridOptions
): Record<string, Record<string, string | undefined>> => {
  const vertical = verticalSpacing === undefined ? spacing : verticalSpacing
  const auto = minColWidth !== undefined
  const out: Record<string, Record<string, string | undefined>> = {
    base: {
      "--sg-spacing-x": getSpacing(getBaseValue(spacing)),
      "--sg-spacing-y": getSpacing(getBaseValue(vertical)),
      "--sg-auto-rows": autoRows,
      ...(auto
        ? { "--sg-min-col-width": getMinColWidthValue(minColWidth) }
        : { "--sg-cols": getBaseValue(cols)?.toString() })
    }
  }
  // Media queries go over the theme's breakpoints; container queries over
  // every key the values use, sorted by width.
  const breakpoints = type === "container"
    ? Array.from(new Set([...keysOf(spacing), ...keysOf(verticalSpacing), ...(auto ? [] : keysOf(cols))]))
      .sort((a, b) => (px(a) as number) - (px(b) as number))
    : Object.keys(theme.breakpoints)
  for (const breakpoint of breakpoints) {
    const at: Record<string, string | undefined> = {}
    const pick = (value: unknown) =>
      typeof value === "object" && value !== null ? (value as Record<string, unknown>)[breakpoint] : undefined
    if (pick(spacing) !== undefined) at["--sg-spacing-x"] = getSpacing(pick(spacing))
    if (pick(vertical) !== undefined) at["--sg-spacing-y"] = getSpacing(pick(vertical))
    if (!auto && pick(cols) !== undefined) at["--sg-cols"] = String(pick(cols))
    if (Object.keys(at).length > 0 && breakpoint !== "base") out[breakpoint] = at
  }
  return out
}

export const SimpleGrid = <Msg>(h: Html.H<Msg>, options: SimpleGridOptions = {}) => {
  const props = useProps("SimpleGrid", defaultProps, options)
  const getStyles = createStyles<SimpleGridSelector, typeof props>({
    name: "SimpleGrid",
    classes: SimpleGridClasses,
    props
  })
  const container = props.type === "container"
  const variables = responsiveVariables(
    simpleGridVariables(props.theme, props),
    props.theme,
    container ? { container: (breakpoint) => `simple-grid (min-width: ${breakpoint})` } : {}
  )
  const root = applyBox(h.div, getStyles("root", { className: variables.className, style: variables.style }), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: { "data-auto-cols": props.minColWidth !== undefined ? props.autoFlow || "auto-fill" : undefined }
  })
  const grid = variables.css === "" ? root : root.children(InlineStyles(h, variables.css))
  return container ? grid.forward((node) => styled(h.div, getStyles, "container").children(node)) : grid
}
