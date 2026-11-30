/**
 * ButtonGroup and ButtonGroupSection — Mantine `Button.Group` and
 * `Button.GroupSection` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Button/ButtonGroup` and
 * `ButtonGroupSection`. Same DOM (one `<div>` each), classes, data
 * attributes and CSS variables. Both return their root:
 * `.children(...)` takes the buttons or the section's content.
 *
 *   ButtonGroup(h).children(Button(h).children("One"), ButtonGroupSection(h).children("2"), Button(h).children("Three"))
 *
 * Declared divergences: Mantine's bug (rule 6): Mantine passes unknown props
 * through to the DOM, so a `color` given to ButtonGroupSection leaks as a
 * `color` attribute; not copied.
 */
import type { Html } from "@effect/ui/html"
import { ButtonClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getFontSize, getRadius, getSize, type MantineRadius, rem } from "../core/units.ts"
import type { ButtonSize, ButtonVariant } from "./Button.ts"

export type ButtonGroupSelector = "group"

export interface ButtonGroupOptions extends BoxProps, StylesApiProps<ButtonGroupSelector>, ThemeProps {
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Border width of the buttons, in px or any CSS length. */
  readonly borderWidth?: number | string | undefined
  readonly variant?: string | undefined
}

export const ButtonGroup = <Msg>(h: Html.H<Msg>, options: ButtonGroupOptions = {}) => {
  const props = useProps("ButtonGroup", { orientation: "horizontal" }, options)
  const getStyles = createStyles<ButtonGroupSelector, typeof props>({
    name: "ButtonGroup",
    classes: ButtonClasses,
    props,
    rootSelector: "group",
    varsResolver: (_, { borderWidth }) => ({
      group: { "--button-border-width": borderWidth === undefined ? undefined : rem(borderWidth) }
    })
  })
  return applyBox(h.div, getStyles("group"), {
    variant: props.variant,
    mod: [{ "data-orientation": props.orientation }, props.mod],
    box: props,
    theme: props.theme,
    attrs: { role: "group" }
  })
}

export type ButtonGroupSectionSelector = "groupSection"

export interface ButtonGroupSectionOptions extends BoxProps, StylesApiProps<ButtonGroupSectionSelector>, ThemeProps {
  readonly size?: ButtonSize | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ButtonVariant | undefined
}

export const buttonGroupSectionVars = (theme: MantineTheme, props: ButtonGroupSectionOptions) => {
  const { radius, color, gradient, variant, autoContrast, size } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    gradient,
    variant: variant || "filled",
    autoContrast
  })
  return {
    groupSection: {
      "--section-height": getSize(size, "section-height"),
      "--section-padding-x": getSize(size, "section-padding-x"),
      "--section-fz": size?.includes("compact") ? getFontSize(size.replace("compact-", "")) : getFontSize(size),
      "--section-radius": radius === undefined ? undefined : getRadius(radius),
      "--section-bg": color || variant ? colors.background : undefined,
      "--section-color": colors.color,
      "--section-bd": color || variant ? colors.border : undefined
    }
  }
}

export const ButtonGroupSection = <Msg>(h: Html.H<Msg>, options: ButtonGroupSectionOptions = {}) => {
  const props = useProps("ButtonGroupSection", null, options)
  const getStyles = createStyles<ButtonGroupSectionSelector, typeof props>({
    name: "ButtonGroupSection",
    classes: ButtonClasses,
    props,
    rootSelector: "groupSection",
    varsResolver: buttonGroupSectionVars
  })
  return applyBox(h.div, getStyles("groupSection"), {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
