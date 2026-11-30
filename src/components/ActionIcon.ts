/**
 * ActionIcon, ActionIconGroup and ActionIconGroupSection — Mantine
 * `ActionIcon`, `ActionIcon.Group` and `ActionIcon.GroupSection` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ActionIcon`. Same DOM
 * (`button > [loader] span.icon`), classes, data attributes and CSS
 * variables. A press sends `onPress` (Mantine's `onClick`). ActionIcon
 * returns the icon builder: `.children(...)` lands where Mantine puts
 * `children`. The groups return their root.
 *
 *   ActionIcon(h, { variant: "light", "aria-label": "Settings", onPress: Msg.ClickedSettings() }).children(icon)
 *
 * Declared divergences: the loader appears without Mantine's 150ms
 * slide-down transition (its end state, as Mantine renders it once
 * mounted); `component` (polymorphism) other than `href` → `<a>` isn't
 * supported. Mantine passes unknown props through to the DOM, so a `color`
 * or `size` given to ActionIconGroupSection becomes a DOM attribute there;
 * the port writes `size` as `data-size` (as Mantine's Box) and drops `color`.
 */
import type { Html } from "@effect/ui/html"
import { ActionIconClasses } from "../core/classes.ts"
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
import { getFontSize, getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import { Loader, type LoaderOptions } from "./Loader.ts"
import { unstyledButtonStyles } from "./UnstyledButton.ts"

export type ActionIconVariant =
  | "filled"
  | "light"
  | "outline"
  | "transparent"
  | "white"
  | "subtle"
  | "default"
  | "gradient"
  | (string & {})

export type ActionIconSize = MantineSize | `input-${MantineSize}` | (string & {}) | number

export type ActionIconSelector = "root" | "icon" | "loader"

export interface ActionIconOptions<Msg> extends BoxProps, StylesApiProps<ActionIconSelector>, ThemeProps {
  readonly size?: ActionIconSize | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ActionIconVariant | undefined
  readonly disabled?: boolean | undefined
  readonly loading?: boolean | undefined
  readonly loaderProps?: LoaderOptions | undefined
  readonly "aria-label"?: string | undefined
  readonly type?: "button" | "submit" | "reset" | undefined
  /** Mantine's `__staticSelector`: another component whose static classes the root also gets. */
  readonly staticSelector?: string | undefined
  /** Extra attributes on the button, as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
  /** Renders the root as a link, as Mantine's `component="a" href=…`. */
  readonly href?: string | undefined
}

export const actionIconVars = (theme: MantineTheme, props: ActionIconOptions<unknown>) => {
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
      "--ai-size": getSize(size, "ai-size"),
      "--ai-radius": radius === undefined ? undefined : getRadius(radius),
      "--ai-bg": color || variant ? colors.background : undefined,
      "--ai-hover": color || variant ? colors.hover : undefined,
      "--ai-hover-color": color || variant ? colors.hoverColor : undefined,
      "--ai-color": colors.color,
      "--ai-bd": color || variant ? colors.border : undefined
    }
  }
}

export const ActionIcon = <Msg>(h: Html.H<Msg>, options: ActionIconOptions<Msg> = {}) => {
  const props = useProps("ActionIcon", null, options)
  const { theme, disabled, loading } = props
  const getStyles = createStyles<ActionIconSelector, typeof props>({
    name: ["ActionIcon", props.staticSelector ?? ""],
    classes: ActionIconClasses,
    props,
    varsResolver: actionIconVars
  })
  const rootStyles = unstyledButtonStyles(getStyles("root", { active: !disabled && !loading }), {
    theme,
    unstyled: props.unstyled
  })
  const boxOptions = {
    variant: props.variant,
    size: props.size,
    mod: [{ loading, disabled }, props.mod],
    box: props,
    theme,
    attrs: { "aria-label": props["aria-label"], ...props.attrs }
  }
  const icon = styled(h.span, getStyles, "icon", { mod: { loading } })
  return icon.forward((iconNode) => {
    const content = [
      loading === true &&
      styled(h.span, getStyles, "loader", {
        style: {
          transitionProperty: "transform, opacity",
          WebkitBackfaceVisibility: "hidden",
          transitionDuration: "150ms",
          transitionTimingFunction: "ease",
          transformOrigin: "top",
          opacity: "1",
          transform: "translateY(0)"
        }
      }).attr("aria-hidden", "true").children(
        Loader(h, { color: "var(--ai-color)", size: "calc(var(--ai-size) * 0.55)", theme, ...props.loaderProps })
      ),
      iconNode
    ]
    if (props.href !== undefined) {
      return applyBox(h.a, rootStyles, boxOptions).attr("href", props.href).children(...content)
    }
    const root = applyBox(h.button, rootStyles, boxOptions)
      .attr("type", props.type ?? "button")
      .disabled(disabled === true || loading === true)
      .children(...content)
    return !disabled && !loading && props.onPress !== undefined ? root.on("click", props.onPress) : root
  })
}

export type ActionIconGroupSelector = "group"

export interface ActionIconGroupOptions extends BoxProps, StylesApiProps<ActionIconGroupSelector>, ThemeProps {
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Border width of the icons, in px or any CSS length. */
  readonly borderWidth?: number | string | undefined
  readonly variant?: string | undefined
}

export const ActionIconGroup = <Msg>(h: Html.H<Msg>, options: ActionIconGroupOptions = {}) => {
  const props = useProps("ActionIconGroup", { orientation: "horizontal" }, options)
  const getStyles = createStyles<ActionIconGroupSelector, typeof props>({
    name: "ActionIconGroup",
    classes: ActionIconClasses,
    props,
    rootSelector: "group",
    varsResolver: (_, { borderWidth }) => ({
      group: { "--ai-border-width": borderWidth === undefined ? undefined : rem(borderWidth) }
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

export type ActionIconGroupSectionSelector = "groupSection"

export interface ActionIconGroupSectionOptions
  extends BoxProps, StylesApiProps<ActionIconGroupSectionSelector>, ThemeProps
{
  readonly size?: ActionIconSize | undefined
  readonly radius?: MantineRadius | undefined
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ActionIconVariant | undefined
}

export const actionIconGroupSectionVars = (theme: MantineTheme, props: ActionIconGroupSectionOptions) => {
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
      "--section-fz": getFontSize(size),
      "--section-radius": radius === undefined ? undefined : getRadius(radius),
      "--section-bg": color || variant ? colors.background : undefined,
      "--section-color": colors.color,
      "--section-bd": color || variant ? colors.border : undefined
    }
  }
}

export const ActionIconGroupSection = <Msg>(h: Html.H<Msg>, options: ActionIconGroupSectionOptions = {}) => {
  const props = useProps("ActionIconGroupSection", null, options)
  const getStyles = createStyles<ActionIconGroupSectionSelector, typeof props>({
    name: "ActionIconGroupSection",
    classes: ActionIconClasses,
    props,
    rootSelector: "groupSection",
    varsResolver: actionIconGroupSectionVars
  })
  return applyBox(h.div, getStyles("groupSection"), {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}
