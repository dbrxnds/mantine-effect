/**
 * Blockquote — Mantine `Blockquote` on Effect UI: a quote with an optional
 * icon and citation.
 *
 * Upstream: `@mantine/core/components/Blockquote`. Same DOM
 * (`blockquote > [span.icon] children [cite]`), classes and CSS variables.
 * The returned builder is the root: `.children(...)` lands between the icon
 * and the citation.
 *
 *   Blockquote(h, { color: "blue", cite: "– Forrest Gump", icon: InfoIcon(h) }).children("Life is like…")
 *
 * Declared divergences: Mantine's own bug (item 4): Mantine leaks `color` and
 * `radius` onto the `<blockquote>` as DOM attributes; the port only writes the
 * variables.
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor, parseThemeColor, rgba } from "../core/color.ts"
import { BlockquoteClasses } from "../core/classes.ts"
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
import { getRadius, type MantineRadius, rem } from "../core/units.ts"

export type BlockquoteSelector = "root" | "icon" | "cite"

export interface BlockquoteOptions<Msg> extends BoxProps, StylesApiProps<BlockquoteSelector>, ThemeProps {
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly icon?: View.Input<Msg> | undefined
  /** Icon size in px or any CSS length. Defaults to `48`. */
  readonly iconSize?: number | string | undefined
  readonly cite?: View.Input<Msg> | undefined
  /** `text-wrap`. */
  readonly textWrap?: "wrap" | "nowrap" | "balance" | "pretty" | "stable" | (string & {}) | undefined
  readonly variant?: string | undefined
}

export const blockquoteVars = (theme: MantineTheme, { color, iconSize, radius, textWrap }: BlockquoteOptions<unknown>) => {
  const dark = parseThemeColor({ color: color || theme.primaryColor, theme, colorScheme: "dark" })
  const light = parseThemeColor({ color: color || theme.primaryColor, theme, colorScheme: "light" })
  return {
    root: {
      "--bq-bg-light": rgba(light.value, 0.07),
      "--bq-bg-dark": rgba(dark.value, 0.06),
      "--bq-bd": getThemeColor(color, theme),
      "--bq-icon-size": rem(iconSize),
      "--bq-radius": getRadius(radius),
      "--bq-text-wrap": textWrap
    }
  }
}

const present = (value: unknown) => value !== undefined && value !== null && value !== false && value !== ""

export const Blockquote = <Msg>(h: Html.H<Msg>, options: BlockquoteOptions<Msg> = {}) => {
  const props = useProps<BlockquoteOptions<Msg>>("Blockquote", { iconSize: 48 }, options)
  const getStyles = createStyles<BlockquoteSelector, typeof props>({
    name: "Blockquote",
    classes: BlockquoteClasses,
    props,
    varsResolver: blockquoteVars
  })
  const root = applyBox(h.blockquote, getStyles("root"), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
  const icon = present(props.icon) && styled(h.span, getStyles, "icon").children(props.icon)
  const cite = present(props.cite) && styled(h.cite, getStyles, "cite").children(props.cite)
  if (!icon && !cite) return root
  // The caller's children go between the icon and the citation.
  return root.forward((node) => {
    const element = View.build(node, [])
    return { ...element, children: View.children([icon, element.children, cite]) as typeof element.children }
  })
}
