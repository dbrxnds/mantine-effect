/**
 * Button — Mantine `Button` (and `UnstyledButton`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Button`. Same DOM
 * (`root > [loader] + inner > [section] label [section]`), classes, data
 * attributes and CSS variables, so Mantine's CSS styles it unchanged.
 *
 * Here: a native `<button>` whose click sends `onPress`, as Mantine's. The
 * `@effect/ui-kit` `Button` isn't used: it writes `data-disabled` while
 * `loading`, which Mantine's CSS reads as disabled. `focusableWhenDisabled`
 * keeps the kit's behavior (`aria-disabled`, cancelled clicks, no native
 * `disabled`) for a tooltip on a disabled button. With `href` the root is an
 * `<a>`, as Mantine's `component="a"`.
 *
 * The returned builder is the label: `.children(...)` lands where Mantine
 * puts `children`. Root classes, style and attributes go through the
 * options (`className`, `style`, `attributes.root`, style props).
 *
 *   Button(h, { variant: "light", color: "red", onPress: Msg.ClickedDelete() }).children("Delete")
 *
 * Declared divergences: the loader appears without Mantine's 150ms
 * enter/leave transition; Mantine leaks `justify` onto the DOM as an
 * attribute, the port only writes `--button-justify`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ButtonClasses, UnstyledButtonClasses } from "../core/classes.ts"
import type { MantineGradient } from "../core/theme.ts"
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

export type ButtonVariant =
  | "filled"
  | "light"
  | "outline"
  | "transparent"
  | "white"
  | "subtle"
  | "default"
  | "gradient"
  | (string & {})

export type ButtonSize = MantineSize | `compact-${MantineSize}` | (string & {})

export type ButtonSelector = "root" | "inner" | "loader" | "section" | "label"

export interface ButtonOptions<Msg> extends BoxProps, StylesApiProps<ButtonSelector>, ThemeProps {
  readonly size?: ButtonSize | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  /** `justify-content` of the inner element. */
  readonly justify?: string | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  readonly fullWidth?: boolean | undefined
  readonly radius?: MantineRadius | undefined
  readonly gradient?: Partial<MantineGradient> | undefined
  readonly disabled?: boolean | undefined
  /** Keeps the button focusable while disabled (`aria-disabled` instead of `disabled`). */
  readonly focusableWhenDisabled?: boolean | undefined
  readonly loading?: boolean | undefined
  readonly loaderProps?: LoaderOptions | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ButtonVariant | undefined
  readonly type?: "button" | "submit" | "reset" | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
  /** Renders the root as a link, as Mantine's `component="a" href=…`. */
  readonly href?: string | undefined
}

export const buttonVars = (theme: ButtonOptions<unknown>["theme"] & {}, props: ButtonOptions<unknown>) => {
  const { radius, color, gradient, variant, size, justify, autoContrast } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    gradient,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--button-justify": justify,
      "--button-height": getSize(size, "button-height"),
      "--button-padding-x": getSize(size, "button-padding-x"),
      "--button-fz": size?.includes("compact") ? getFontSize(size.replace("compact-", "")) : getFontSize(size),
      "--button-radius": radius === undefined ? undefined : getRadius(radius),
      "--button-bg": color || variant ? colors.background : undefined,
      "--button-hover": color || variant ? colors.hover : undefined,
      "--button-color": colors.color,
      "--button-bd": color || variant ? colors.border : undefined,
      "--button-hover-color": color || variant ? colors.hoverColor : undefined
    }
  }
}

export const Button = <Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg> = {}) => {
  const props = useProps("Button", null, options)
  const { theme, disabled, loading } = props
  const getStyles = createStyles<ButtonSelector, typeof props>({
    name: "Button",
    classes: ButtonClasses,
    props,
    varsResolver: buttonVars
  })
  const button = getStyles("root", { active: !disabled && !loading })
  // Button renders UnstyledButton with its root class, which prepends the
  // focus class and appends UnstyledButton's own.
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, unstyled: props.unstyled, className: button.className }
  })("root", { focusable: true })
  const rootStyles = { ...button, className: unstyled.className }
  const mod = [{
    disabled,
    loading,
    block: props.fullWidth,
    "with-left-section": props.leftSection !== undefined && props.leftSection !== null && props.leftSection !== false,
    "with-right-section": props.rightSection !== undefined && props.rightSection !== null &&
      props.rightSection !== false
  }, props.mod]
  const boxOptions = { variant: props.variant, size: props.size, mod, box: props, theme }

  const label = styled(h.span, getStyles, "label", { mod: { loading } })
  return label.forward((labelNode) => {
    const content = [
      loading === true &&
      styled(h.span, getStyles, "loader", {
        style: {
          transitionProperty: "transform, opacity",
          WebkitBackfaceVisibility: "hidden",
          transitionDuration: "150ms",
          transitionTimingFunction: "ease",
          transformOrigin: "center",
          opacity: "1",
          transform: `translate(-50%, calc(-50% + ${rem(1)}))`
        }
      }).attr("aria-hidden", "true").children(
        Loader(h, { color: "var(--button-color)", size: "calc(var(--button-height) / 1.8)", theme, ...props.loaderProps })
      ),
      styled(h.span, getStyles, "inner").children(
        props.leftSection !== undefined && props.leftSection !== null && props.leftSection !== false &&
          styled(h.span, getStyles, "section", { mod: { position: "left" } }).children(props.leftSection),
        labelNode,
        props.rightSection !== undefined && props.rightSection !== null && props.rightSection !== false &&
          styled(h.span, getStyles, "section", { mod: { position: "right" } }).children(props.rightSection)
      )
    ]
    if (props.href !== undefined) {
      return applyBox(h.a, rootStyles, boxOptions).attr("href", props.href).children(...content)
    }
    const focusable = disabled === true && props.focusableWhenDisabled === true
    const root = applyBox(h.button, rootStyles, boxOptions)
      .attrs({ type: props.type ?? "button", "aria-disabled": focusable ? "true" : undefined })
      .disabled((disabled === true && !focusable) || loading === true)
      .children(...content)
    // A focusable disabled button keeps its clicks, so it cancels them.
    return focusable
      ? root.on("click", () => undefined, { preventDefault: "always" })
      : !disabled && !loading && props.onPress !== undefined
      ? root.on("click", props.onPress)
      : root
  })
}
