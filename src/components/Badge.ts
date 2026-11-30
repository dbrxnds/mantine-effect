/**
 * Badge — Mantine `Badge` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Badge`. Same DOM
 * (`root > [section] label [section]`), classes, data attributes and CSS
 * variables. The returned builder is the label: `.children(...)` lands where
 * Mantine puts `children`. Root classes, style and attributes go through the
 * options (`className`, `style`, `attributes.root`, style props).
 *
 *   Badge(h, { variant: "dot", color: "teal" }).children("Online")
 *
 * Polymorphic: `component` takes a tag name or a builder
 * (`component: h.a.attr("href", "/new")`), `renderRoot` maps the styled
 * root.
 *
 * Declared divergences: none.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { BadgeClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { type PolymorphicProps, polymorphicRoot, renderRootWith } from "./UnstyledButton.ts"

export type BadgeVariant =
  | "filled"
  | "light"
  | "outline"
  | "dot"
  | "transparent"
  | "white"
  | "default"
  | "gradient"
  | (string & {})

export type BadgeSelector = "root" | "section" | "label"

export interface BadgeOptions<Msg>
  extends BoxProps, StylesApiProps<BadgeSelector>, ThemeProps, PolymorphicProps<Msg>
{
  readonly size?: MantineSize | (string & {}) | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  readonly fullWidth?: boolean | undefined
  /** Same width and height, as a circle. */
  readonly circle?: boolean | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: BadgeVariant | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

export const badgeVars = (theme: MantineTheme, props: BadgeOptions<any>) => {
  const { radius, color, gradient, variant, size, autoContrast, circle } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    gradient,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--badge-height": getSize(size, "badge-height"),
      "--badge-padding-x": getSize(size, "badge-padding-x"),
      "--badge-fz": getSize(size, "badge-fz"),
      "--badge-radius": circle || radius === undefined ? undefined : getRadius(radius),
      "--badge-bg": color || variant ? colors.background : undefined,
      "--badge-color": color || variant ? colors.color : undefined,
      "--badge-bd": color || variant ? colors.border : undefined,
      "--badge-dot-color": variant === "dot" ? getThemeColor(color, theme) : undefined
    }
  }
}

export const Badge = <Msg>(h: Html.H<Msg>, options: BadgeOptions<Msg> = {}) => {
  const props = useProps("Badge", null, options)
  const { theme, variant } = props
  const getStyles = createStyles<BadgeSelector, typeof props>({
    name: "Badge",
    classes: BadgeClasses,
    props,
    varsResolver: badgeVars
  })
  const label = styled(h.span, getStyles, "label")
  return label.forward((labelNode) =>
    renderRootWith(applyBox(polymorphicRoot(h, props.component, "div"), getStyles("root", { variant }), {
      variant,
      size: props.size,
      mod: [{
        block: props.fullWidth,
        circle: props.circle,
        "with-right-section": present(props.rightSection),
        "with-left-section": present(props.leftSection)
      }, props.mod],
      box: props,
      theme
    }).children(
      present(props.leftSection) &&
        styled(h.span, getStyles, "section", { mod: { position: "left" } }).children(props.leftSection),
      labelNode,
      present(props.rightSection) &&
        styled(h.span, getStyles, "section", { mod: { position: "right" } }).children(props.rightSection)
    ), props.renderRoot)
  )
}
