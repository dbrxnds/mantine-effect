/**
 * Mark — Mantine `Mark` on Effect UI: highlighted text.
 *
 * Upstream: `@mantine/core/components/Mark`. Same DOM (`<mark>`), classes
 * and CSS variables. The returned builder is the root: `.children(...)`
 * lands in it.
 *
 *   Mark(h, { color: "cyan" }).children("highlighted")
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { parseThemeColor } from "../core/color.ts"
import { MarkClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

export type MarkSelector = "root"

export interface MarkOptions extends BoxProps, StylesApiProps<MarkSelector>, ThemeProps {
  /** Theme color key or any CSS color. Defaults to `yellow`. */
  readonly color?: string | undefined
  readonly variant?: string | undefined
}

const getMarkColor = (color: string, theme: MantineTheme, defaultShade: number) => {
  const parsed = parseThemeColor({ color, theme })
  if (!parsed.isThemeColor) return color
  if (parsed.shade === undefined) return `var(--mantine-color-${parsed.color}-${defaultShade})`
  return `var(${parsed.variable})`
}

export const markVars = (theme: MantineTheme, { color }: MarkOptions) => ({
  root: {
    "--mark-bg-dark": getMarkColor(color ?? "yellow", theme, 5),
    "--mark-bg-light": getMarkColor(color ?? "yellow", theme, 2)
  }
})

export const Mark = <Msg>(h: Html.H<Msg>, options: MarkOptions = {}) => {
  const props = useProps("Mark", { color: "yellow" }, options)
  const getStyles = createStyles<MarkSelector, typeof props>({
    name: "Mark",
    classes: MarkClasses,
    props,
    varsResolver: markVars
  })
  return applyBox(h.mark, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
