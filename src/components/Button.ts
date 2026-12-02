/**
 * Button — Mantine `Button` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Button`. Same DOM
 * (`root > [loader] + inner > [section] label [section]`), classes, data
 * attributes and CSS variables, so Mantine's CSS styles it unchanged.
 *
 * Here: a native `<button>` (Mantine's `UnstyledButton`) whose click sends
 * `onPress`. The `@effect/ui-kit` `Button` isn't used: it writes
 * `data-disabled` while `loading`, which Mantine's CSS reads as disabled.
 * The loader enters and leaves with Mantine's 150ms transition through the
 * headless `Transition` when the button has a `key` (the Transition is a
 * child component, which Effect UI identifies by key). Without one, the
 * loader renders in its settled state, as Mantine's server render does, so
 * any number of keyless buttons can share a parent.
 *
 * Polymorphic, as Mantine's: `component` takes a tag name or a builder
 * (`component: h.a.attr("href", "/docs")`, `component: menu.trigger(h.button)`),
 * `renderRoot` maps the styled root (`(root) => tooltip.trigger(root)`);
 * `href` is a shorthand for an `<a>`.
 *
 * The returned builder is the label: `.children(...)` lands where Mantine
 * puts `children`. Root classes, style and attributes go through the
 * options (`className`, `style`, `attributes.root`, style props).
 *
 *   Button(h, { variant: "light", color: "red", onPress: Msg.ClickedDelete() }).children("Delete")
 *
 * Declared divergences:
 * - Identity is explicit (rule 5): without `key`, no loader animation.
 * - `data-disabled`: Mantine only styles the button and still calls
 *   `onClick` (its docs pair it with `event.preventDefault()`); the port
 *   bakes that pattern in: the click is cancelled and `onPress` isn't sent.
 * - Mantine's bug (rule 6): Mantine leaks `justify` onto the DOM as an
 *   attribute; the port only writes `--button-justify`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ButtonClasses } from "../core/classes.ts"
import type { MantineGradient, MantineTheme } from "../core/theme.ts"
import { getTransitionStyles, type MantineTransitionStyles } from "../core/transitionStyles.ts"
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
import { Transition } from "./Transition.ts"
import {
  type AnyElement,
  type PolymorphicProps,
  renderRootWith,
  unstyledButtonRoot,
  unstyledButtonStyles
} from "./UnstyledButton.ts"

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

export interface ButtonOptions<Msg> extends BoxProps, StylesApiProps<ButtonSelector>, ThemeProps, PolymorphicProps<Msg> {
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
  /**
   * Mantine's `data-disabled`: looks disabled but stays focusable (for a
   * tooltip on a disabled button). Its clicks are cancelled and send nothing.
   */
  readonly "data-disabled"?: boolean | undefined
  /** Shows the loader and disables the button. A boolean mounts the loader's transition. */
  readonly loading?: boolean | undefined
  readonly loaderProps?: LoaderOptions | undefined
  readonly autoContrast?: boolean | undefined
  readonly variant?: ButtonVariant | undefined
  readonly type?: "button" | "submit" | "reset" | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
  /** Renders the root as a link, as Mantine's `component="a" href=…`. */
  readonly href?: string | undefined
  /**
   * Animates the loader: mounts its Transition child under this key. Without
   * one the loader shows in its settled state (no enter/exit animation).
   */
  readonly key?: string | undefined
}

/** Mantine's `loaderTransition`. */
export const buttonLoaderTransition: MantineTransitionStyles = {
  in: { opacity: 1, transform: `translate(-50%, calc(-50% + ${rem(1)}))` },
  out: { opacity: 0, transform: "translate(-50%, -200%)" },
  common: { transformOrigin: "center" },
  transitionProperty: "transform, opacity"
}

export const buttonVars = (theme: MantineTheme, props: ButtonOptions<any>) => {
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

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

/**
 * Mantine's `<Transition mounted={loading}>` around a loader `<span>`,
 * shared by Button and ActionIcon: nothing unless `loading` is a boolean.
 *
 * With a `key`, a keyed `Transition` child runs the 150ms enter and exit.
 * Without one (PORTING rule 5: a repeated view function can't invent an
 * identity), the loader renders in its settled state, as Mantine's server
 * render shows it: the "in" styles while loading, nothing otherwise.
 */
export const loaderTransition = <Msg>(
  h: Html.H<Msg>,
  options: {
    readonly key: string | undefined
    readonly loading: boolean | undefined
    readonly transition: MantineTransitionStyles | string
    readonly loader: (style: Html.Style) => View.Input<Msg>
    /** `theme.respectReducedMotion`: no animation while the user prefers reduced motion, as Mantine's Transition. */
    readonly respectReducedMotion?: boolean | undefined
  }
): View.Input<Msg> => {
  if (typeof options.loading !== "boolean") return undefined
  if (options.key === undefined) {
    return options.loading
      ? options.loader(
        getTransitionStyles({ transition: options.transition, state: "entered", duration: 150, timingFunction: "ease" })
      )
      : undefined
  }
  // Transition's inferred requirements are `unknown` (reported); it needs none.
  return Transition(h, {
    key: options.key,
    props: {
      mounted: options.loading,
      transition: options.transition,
      duration: 150,
      ...(options.respectReducedMotion ? { respectReducedMotion: true } : {})
    },
    view: (transition) => transition.shouldRender ? options.loader(transition.styles) as any : h.text("")
  }) as unknown as View.Child<Msg, never>
}

export const Button = <Msg>(h: Html.H<Msg>, options: ButtonOptions<Msg> = {}) => {
  const props = useProps("Button", null, options)
  const { theme, disabled, loading } = props
  const dataDisabled = props["data-disabled"] === true
  const getStyles = createStyles<ButtonSelector, typeof props>({
    name: "Button",
    classes: ButtonClasses,
    props,
    varsResolver: buttonVars
  })
  // Button renders UnstyledButton with its root class, which prepends the
  // focus class and appends UnstyledButton's own.
  const rootStyles = unstyledButtonStyles(getStyles("root", { active: !disabled && !loading && !dataDisabled }), {
    theme,
    unstyled: props.unstyled
  })
  const mod = [{
    disabled: disabled || dataDisabled,
    loading,
    block: props.fullWidth,
    "with-left-section": present(props.leftSection),
    "with-right-section": present(props.rightSection)
  }, props.mod]

  const label = styled(h.span, getStyles, "label", { mod: { loading } })
  return label.forward((labelNode) => {
    const root = applyBox(
      unstyledButtonRoot(h, {
        component: props.component,
        href: props.href,
        type: props.type,
        disabled: disabled === true || loading === true
      }),
      rootStyles,
      { variant: props.variant, size: props.size, mod, box: props, theme }
    ).children(
      loaderTransition(h, {
        key: props.key,
        loading,
        transition: buttonLoaderTransition,
        respectReducedMotion: theme.respectReducedMotion,
        loader: (style) =>
          styled(h.span, getStyles, "loader", { style }).attr("aria-hidden", "true").children(
            Loader(h, { color: "var(--button-color)", size: "calc(var(--button-height) / 1.8)", theme, ...props.loaderProps })
          )
      }),
      styled(h.span, getStyles, "inner").children(
        present(props.leftSection) &&
          styled(h.span, getStyles, "section", { mod: { position: "left" } }).children(props.leftSection),
        labelNode,
        present(props.rightSection) &&
          styled(h.span, getStyles, "section", { mod: { position: "right" } }).children(props.rightSection)
      )
    )
    const pressable: AnyElement<Msg> = dataDisabled
      ? root.on("click", () => undefined, { preventDefault: "always" })
      : !disabled && !loading && props.onPress !== undefined
      ? root.on("click", props.onPress)
      : root
    return renderRootWith(pressable, props.renderRoot)
  })
}
