/**
 * Code — Mantine `Code` on Effect UI: inline `<code>` or a `<pre>` block.
 *
 * Upstream: `@mantine/core/components/Code`. Same DOM (with `dir="ltr"`),
 * classes, data attributes and CSS variables. The returned builder is the
 * root: `.children(...)` lands in it.
 *
 *   Code(h, { block: true }).children(source)
 *
 * With `block` the builder's static type is still the `<code>` one (the
 * element is a `<pre>`).
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { CodeClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { boxElement, type BoxElement } from "./Box.ts"

export type CodeSelector = "root"

export interface CodeOptions extends BoxProps, StylesApiProps<CodeSelector>, ThemeProps {
  /** Background: a theme color key or any CSS color. */
  readonly color?: string | undefined
  /** A `<pre>` block instead of inline `<code>`. */
  readonly block?: boolean | undefined
  readonly variant?: string | undefined
}

export const codeVars = (theme: MantineTheme, { color }: CodeOptions) => ({
  root: { "--code-bg": color ? getThemeColor(color, theme) : undefined }
})

export const Code = <Msg>(h: Html.H<Msg>, options: CodeOptions = {}): BoxElement<Msg, "code"> => {
  const props = useProps("Code", null, options)
  const getStyles = createStyles<CodeSelector, typeof props>({
    name: "Code",
    classes: CodeClasses,
    props,
    varsResolver: codeVars
  })
  return applyBox(boxElement(h, (props.block ? "pre" : "code") as "code"), getStyles("root"), {
    variant: props.variant,
    mod: [{ block: props.block }, props.mod],
    box: props,
    theme: props.theme,
    attrs: { dir: "ltr" }
  })
}
