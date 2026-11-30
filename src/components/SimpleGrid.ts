/**
 * SimpleGrid — Mantine `SimpleGrid` on Effect UI: a CSS grid of equal columns.
 *
 * Upstream: `@mantine/core/components/SimpleGrid`. Same DOM, classes and CSS
 * variables (`--sg-cols`, `--sg-spacing-x`, `--sg-spacing-y`). With
 * `type: "container"` the grid sits in Mantine's container-query wrapper. The
 * returned builder is the grid: `.children(...)` lands in it.
 *
 *   SimpleGrid(h, { cols: 3, spacing: "lg" }).children(a, b, c)
 *
 * Declared divergences: `cols`, `spacing` and `verticalSpacing` take a single
 * value, not responsive objects (`{ base: 1, sm: 2 }`). Mantine writes the
 * three variables into a generated `<style>` element for a random
 * `__m__-*` class; the port writes them inline on the grid, so neither the
 * `<style>` element nor the class exists.
 */
import type { Html } from "@effect/ui/html"
import { SimpleGridClasses } from "../core/classes.ts"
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

export type SimpleGridSelector = "root" | "container"

export interface SimpleGridOptions extends BoxProps, StylesApiProps<SimpleGridSelector>, ThemeProps {
  /** Number of columns. Defaults to `1`. */
  readonly cols?: number | undefined
  /** Gap between columns. Defaults to `md`. */
  readonly spacing?: MantineSpacing | undefined
  /** Gap between rows. Defaults to `spacing`. */
  readonly verticalSpacing?: MantineSpacing | undefined
  /** `media` (the default) or `container` queries; only affects the markup here. */
  readonly type?: "media" | "container" | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<SimpleGridOptions> = { cols: 1, spacing: "md", type: "media" }

export const simpleGridVars = (_theme: unknown, { spacing, verticalSpacing, cols }: SimpleGridOptions) => ({
  root: {
    "--sg-spacing-x": getSpacing(spacing),
    "--sg-spacing-y": getSpacing(verticalSpacing === undefined ? spacing : verticalSpacing),
    "--sg-cols": cols?.toString()
  }
})

export const SimpleGrid = <Msg>(h: Html.H<Msg>, options: SimpleGridOptions = {}) => {
  const props = useProps("SimpleGrid", defaultProps, options)
  const getStyles = createStyles<SimpleGridSelector, typeof props>({
    name: "SimpleGrid",
    classes: SimpleGridClasses,
    props,
    varsResolver: simpleGridVars
  })
  const root = applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
  return props.type === "container"
    ? root.forward((grid) => styled(h.div, getStyles, "container").children(grid))
    : root
}
