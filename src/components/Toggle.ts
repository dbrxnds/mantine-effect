/**
 * Toggle — Mantine `Toggle` on Effect UI: a two-state button.
 *
 * Upstream: `@mantine/core/components/Toggle`. Same DOM (one `<button
 * type="button">`), classes, data attributes (`data-active`,
 * `data-disabled`, `data-auto-width`, `data-variant`, `data-size`), ARIA
 * (`aria-pressed`, `aria-disabled`) and CSS variables. The caller owns
 * `active`; a press asks for the other state with `onChange(!active)`
 * (Mantine's `onActiveChange`), or sends `onPress` when there's no
 * `onChange`. The returned builder is the root: `.children(...)`
 * lands in it.
 *
 *   Toggle(h, { active: model.bold, onChange: (bold) => Msg.ToggledBold({ bold }), "aria-label": "Bold" })
 *     .children("B")
 *
 * Polymorphic: `component` takes a tag name or a builder and `renderRoot`
 * maps the styled root (see `UnstyledButton`'s polymorphic helpers).
 *
 * Declared divergences:
 * - State ownership (rule 1): `active` is controlled; Mantine's uncontrolled
 *   `defaultActive` isn't ported, and `onActiveChange` is `onChange`.
 */
import type { Html } from "@effect/ui/html"
import { ToggleClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import {
  type PolymorphicProps,
  polymorphicRoot,
  polymorphicTag,
  renderRootWith
} from "./UnstyledButton.ts"

export type ToggleSelector = "root"

export type ToggleVariant = "filled" | "light" | "outline" | "subtle" | "default" | (string & {})

export interface ToggleOptions<Msg> extends BoxProps, StylesApiProps<ToggleSelector>, ThemeProps, PolymorphicProps<Msg> {
  /** Whether the toggle is on. The caller owns it. */
  readonly active?: boolean | undefined
  /** The message a press sends, with the state asked for. */
  readonly onChange?: ((active: boolean) => NoInfer<Msg> | undefined) | undefined
  /** The message a press sends without `onChange`, as Mantine's `onClick`. */
  readonly onPress?: NoInfer<Msg> | undefined
  readonly disabled?: boolean | undefined
  /** `xs`…`xl`, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Width from the content instead of a square. */
  readonly autoWidth?: boolean | undefined
  /** Theme color key or any CSS color of the active state. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
  /** Defaults to `"filled"`. */
  readonly variant?: ToggleVariant | undefined
  readonly tabIndex?: number | undefined
  readonly "aria-label"?: string | undefined
}

const defaultProps: Partial<ToggleOptions<unknown>> = { variant: "filled" }

export const toggleVars = (theme: MantineTheme, props: ToggleOptions<any>) => {
  const { size, radius, color, variant, autoContrast } = props
  const activeColors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--toggle-size": size !== undefined ? getSize(size, "toggle-size") : undefined,
      "--toggle-radius": radius !== undefined ? getRadius(radius) : undefined,
      "--toggle-active-bg": color || variant ? activeColors.background : undefined,
      "--toggle-active-hover": color || variant ? activeColors.hover : undefined,
      "--toggle-active-color": color || variant ? activeColors.color : undefined
    }
  }
}

/** The toggle's builder: any element, with no requirements of its own. */
export type ToggleElement<Msg> = Html.Element<Msg, never, any, any, any>

export const Toggle = <Msg>(h: Html.H<Msg>, options: ToggleOptions<Msg> = {}): ToggleElement<Msg> => {
  const props = useProps("Toggle", defaultProps as Partial<ToggleOptions<Msg>>, options)
  const active = props.active === true
  const disabled = props.disabled === true
  const getStyles = createStyles<ToggleSelector, typeof props>({
    name: "Toggle",
    classes: ToggleClasses,
    props,
    varsResolver: toggleVars
  })
  const tag = polymorphicTag(props.component, "button")
  const root = applyBox(polymorphicRoot(h, props.component, "button"), getStyles("root", { focusable: true }), {
    variant: props.variant,
    size: props.size,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: {
      type: tag === "button" ? "button" : undefined,
      "aria-label": props["aria-label"],
      "data-active": active ? "true" : undefined,
      "data-disabled": disabled ? "true" : undefined,
      "data-auto-width": props.autoWidth ? "true" : undefined,
      disabled: disabled ? "" : undefined,
      "aria-disabled": disabled ? "true" : undefined,
      "aria-pressed": String(active),
      tabindex: disabled ? "-1" : props.tabIndex === undefined ? undefined : String(props.tabIndex)
    }
  })
  const message = disabled ? undefined : props.onChange !== undefined ? props.onChange(!active) : props.onPress
  const pressable = disabled
    ? root.on("click", () => undefined, { preventDefault: "always" })
    : message !== undefined
    ? root.on("click", message)
    : root
  return renderRootWith(pressable, props.renderRoot) as ToggleElement<Msg>
}
