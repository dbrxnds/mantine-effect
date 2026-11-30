/**
 * Divider — Mantine `Divider` on Effect UI: a horizontal or vertical line,
 * optionally with a label.
 *
 * Upstream: `@mantine/core/components/Divider`. Same DOM
 * (`root[role=separator][aria-orientation] > [span.label]`), classes, data attributes and CSS
 * variables. The divider takes no children; the returned builder is its root.
 *
 *   Divider(h, { label: "Or continue with", labelPosition: "center", my: "md" })
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { DividerClasses } from "../core/classes.ts"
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
import { getSize, type MantineSize } from "../core/units.ts"

export type DividerSelector = "root" | "label"

export interface DividerOptions<Msg> extends BoxProps, StylesApiProps<DividerSelector>, ThemeProps {
  /** Theme color key or any CSS color. */
  readonly color?: string | undefined
  /** Border width: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly label?: View.Input<Msg> | undefined
  readonly labelPosition?: "left" | "center" | "right" | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Border style. */
  readonly variant?: "solid" | "dashed" | "dotted" | (string & {}) | undefined
}

export const dividerVars = (theme: MantineTheme, { color, variant, size }: DividerOptions<unknown>) => ({
  root: {
    "--divider-color": color ? getThemeColor(color, theme) : undefined,
    "--divider-border-style": variant,
    "--divider-size": getSize(size, "divider-size")
  }
})

const hasNode = (value: unknown) => value !== undefined && value !== null && value !== false && value !== ""

export const Divider = <Msg>(h: Html.H<Msg>, options: DividerOptions<Msg> = {}) => {
  const props = useProps<DividerOptions<Msg>>("Divider", { orientation: "horizontal" }, options)
  const getStyles = createStyles<DividerSelector, typeof props>({
    name: "Divider",
    classes: DividerClasses,
    props,
    varsResolver: dividerVars
  })
  const withLabel = hasNode(props.label)
  const root = applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ orientation: props.orientation, "with-label": withLabel }, props.mod],
    box: props,
    theme: props.theme,
    attrs: { role: "separator", "aria-orientation": props.orientation }
  })
  return withLabel
    ? root.children(styled(h.span, getStyles, "label", { mod: { position: props.labelPosition } }).children(props.label))
    : root
}
