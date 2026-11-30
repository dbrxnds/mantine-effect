/**
 * Typography — Mantine `Typography` (formerly `TypographyStylesProvider`) on
 * Effect UI: styles raw HTML content (headings, lists, tables, code…) inside it.
 *
 * Upstream: `@mantine/core/components/Typography`. Same DOM, classes and data
 * attributes. The returned builder is the root: `.children(...)` lands in it.
 *
 *   Typography(h).children(Markdown content…)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { TypographyClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"

export type TypographySelector = "root"

export interface TypographyOptions extends BoxProps, StylesApiProps<TypographySelector>, ThemeProps {
  readonly variant?: string | undefined
}

export const Typography = <Msg>(h: Html.H<Msg>, options: TypographyOptions = {}) => {
  const props = useProps("Typography", null, options)
  const getStyles = createStyles<TypographySelector, typeof props>({
    name: "Typography",
    classes: TypographyClasses,
    props
  })
  return applyBox(h.div, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
