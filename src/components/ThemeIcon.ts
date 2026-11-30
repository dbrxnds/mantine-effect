/**
 * ThemeIcon — Mantine `ThemeIcon` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ThemeIcon`. Same DOM (one `<div>`),
 * classes, data attributes and CSS variables. The returned builder is the
 * root: `.children(...)` takes the icon.
 *
 *   ThemeIcon(h, { variant: "light", color: "teal", size: "lg" }).children(icon)
 *
 * Declared divergences: Mantine's bug (rule 6): Mantine passes `color`,
 * `radius` and `gradient` through to the `<div>` as attributes; not copied.
 */
import type { Html } from "@effect/ui/html"
import { ThemeIconClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"

export type ThemeIconVariant =
  | "filled"
  | "light"
  | "outline"
  | "transparent"
  | "white"
  | "default"
  | "gradient"
  | (string & {})

export type ThemeIconSelector = "root"

export interface ThemeIconOptions extends BoxProps, StylesApiProps<ThemeIconSelector>, ThemeProps {
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ThemeIconVariant | undefined
}

export const themeIconVars = (theme: MantineTheme, props: ThemeIconOptions) => {
  const { size, radius, variant, gradient, color, autoContrast } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    gradient,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--ti-size": getSize(size, "ti-size"),
      "--ti-radius": radius === undefined ? undefined : getRadius(radius),
      "--ti-bg": color || variant ? colors.background : undefined,
      "--ti-color": color || variant ? colors.color : undefined,
      "--ti-bd": color || variant ? colors.border : undefined
    }
  }
}

export const ThemeIcon = <Msg>(h: Html.H<Msg>, options: ThemeIconOptions = {}) => {
  const props = useProps("ThemeIcon", null, options)
  const getStyles = createStyles<ThemeIconSelector, typeof props>({
    name: "ThemeIcon",
    classes: ThemeIconClasses,
    props,
    varsResolver: themeIconVars
  })
  return applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
