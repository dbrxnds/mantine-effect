/**
 * Stack — Mantine `Stack` on Effect UI: a flex column.
 *
 * Upstream: `@mantine/core/components/Stack`. Same DOM, classes and CSS
 * variables. The returned builder is the root: `.children(...)` lands in it.
 *
 *   Stack(h, { gap: "xs", align: "flex-start" }).children(a, b)
 *
 * Declared divergences: none.
 */
import type { Html } from "@effect/ui/html"
import { StackClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getSpacing, type MantineSpacing } from "../core/units.ts"

export type StackSelector = "root"

export interface StackOptions extends BoxProps, StylesApiProps<StackSelector>, ThemeProps {
  /** Gap between children. Defaults to `md`. */
  readonly gap?: MantineSpacing | undefined
  /** `align-items`. Defaults to `stretch`. */
  readonly align?: string | undefined
  /** `justify-content`. Defaults to `flex-start`. */
  readonly justify?: string | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<StackOptions> = { gap: "md", align: "stretch", justify: "flex-start" }

export const stackVars = (_theme: unknown, { gap, align, justify }: StackOptions) => ({
  root: {
    "--stack-gap": getSpacing(gap),
    "--stack-align": align,
    "--stack-justify": justify
  }
})

export const Stack = <Msg>(h: Html.H<Msg>, options: StackOptions = {}) => {
  const props = useProps("Stack", defaultProps, options)
  const getStyles = createStyles<StackSelector, typeof props>({
    name: "Stack",
    classes: StackClasses,
    props,
    varsResolver: stackVars
  })
  return applyBox(h.div, getStyles("root"), { variant: props.variant, mod: props.mod, box: props, theme: props.theme })
}
