/**
 * ActionIcon, ActionIconGroup and ActionIconGroupSection — Mantine
 * `ActionIcon`, `ActionIcon.Group` and `ActionIcon.GroupSection` on Effect UI.
 *
 * Upstream: `@mantine/core/components/ActionIcon`. Same DOM
 * (`button > [loader] span.icon`), classes, data attributes, ARIA
 * (`aria-busy` while loading) and CSS variables. A press sends `onPress`
 * (Mantine's `onClick`). With a `key`, the loader slides in and out with
 * Mantine's 150ms `slide-down` transition through the headless `Transition`
 * child; without one it renders in its settled state, as Mantine's server
 * render does (see Button). Polymorphic as Button: `component` (tag or
 * builder), `renderRoot`, `href`.
 *
 * ActionIcon returns the icon builder: `.children(...)` lands where Mantine
 * puts `children`. The groups return their root.
 *
 *   ActionIcon(h, { variant: "light", "aria-label": "Settings", onPress: Msg.ClickedSettings() }).children(icon)
 *
 * Declared divergences:
 * - Identity is explicit (rule 5): without `key`, no loader animation.
 * - `data-disabled`: Mantine only styles the button and still calls
 *   `onClick` (its docs pair it with `event.preventDefault()`); the port
 *   bakes that pattern in: the click is cancelled and `onPress` isn't sent.
 * - Mantine's bug (rule 6): a group section's `color` leaks onto the DOM as
 *   an attribute; not copied.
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
import { loaderTransition } from "./Button.ts"
import { Loader, type LoaderOptions } from "./Loader.ts"
import {
  type AnyElement,
  type PolymorphicProps,
  renderRootWith,
  unstyledButtonRoot,
  unstyledButtonStyles
} from "./UnstyledButton.ts"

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

export interface ActionIconOptions<Msg>
  extends BoxProps, StylesApiProps<ActionIconSelector>, ThemeProps, PolymorphicProps<Msg>
{
  readonly size?: ActionIconSize | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ActionIconVariant | undefined
  readonly disabled?: boolean | undefined
  /** Mantine's `data-disabled`: looks disabled, stays focusable; clicks are cancelled and send nothing. */
  readonly "data-disabled"?: boolean | undefined
  /** Shows the loader and disables the icon. A boolean mounts the loader's transition. */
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
  /** Animates the loader: mounts its Transition child under this key. Without one, no animation. */
  readonly key?: string | undefined
}

export const actionIconVars = (theme: MantineTheme, props: ActionIconOptions<any>) => {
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
  const dataDisabled = props["data-disabled"] === true
  const getStyles = createStyles<ActionIconSelector, typeof props>({
    name: ["ActionIcon", props.staticSelector ?? ""],
    classes: ActionIconClasses,
    props,
    varsResolver: actionIconVars
  })
  const rootStyles = unstyledButtonStyles(getStyles("root", { active: !disabled && !loading && !dataDisabled }), {
    theme,
    unstyled: props.unstyled
  })
  const icon = styled(h.span, getStyles, "icon", { mod: { loading } })
  return icon.forward((iconNode) => {
    const root = applyBox(
      unstyledButtonRoot(h, {
        component: props.component,
        href: props.href,
        type: props.type,
        disabled: disabled === true || loading === true
      }),
      rootStyles,
      {
        variant: props.variant,
        size: props.size,
        mod: [{ loading, disabled: disabled || dataDisabled }, props.mod],
        box: props,
        theme,
        attrs: { "aria-busy": loading ? "true" : undefined, "aria-label": props["aria-label"], ...props.attrs }
      }
    ).children(
      loaderTransition(h, {
        key: props.key,
        loading,
        transition: "slide-down",
        respectReducedMotion: theme.respectReducedMotion,
        loader: (style) =>
          styled(h.span, getStyles, "loader", { style }).attr("aria-hidden", "true").children(
            Loader(h, { color: "var(--ai-color)", size: "calc(var(--ai-size) * 0.55)", theme, ...props.loaderProps })
          )
      }),
      iconNode
    )
    const pressable: AnyElement<Msg> = dataDisabled
      ? root.on("click", () => undefined, { preventDefault: "always" })
      : !disabled && !loading && props.onPress !== undefined
      ? root.on("click", props.onPress)
      : root
    return renderRootWith(pressable, props.renderRoot)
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
