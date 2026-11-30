/**
 * PasswordInput — Mantine `PasswordInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/PasswordInput` (Mantine 9). Same DOM
 * (`InputWrapper` root > `Input` wrapper > `div.input` > `input.innerInput`,
 * with the visibility toggle, a subtle gray `ActionIcon`, in the right
 * section), classes, ids, data attributes and CSS variables.
 *
 * Visibility is a controlled option: `visible` comes in and the toggle sends
 * `onVisibilityChange(!visible)`. Mantine offers exactly this controlled
 * pair, and the caller keeps `visible` next to the value:
 *
 *   PasswordInput(h, {
 *     label: "Password",
 *     value: model.password,
 *     onChange: (password) => Msg.UpdatedPassword({ password }),
 *     visible: model.showPassword,
 *     onVisibilityChange: (visible) => Msg.ToggledPasswordVisibility({ visible })
 *   })
 *
 * The toggle reacts on `mousedown` (cancelled, so the field keeps focus; a
 * tap sends one too) and on Space and Enter, as Mantine's. It's out of the
 * tab order unless `visibilityToggleFocusable`.
 *
 * Declared divergences: State ownership (1): no uncontrolled
 * `defaultVisible` (left out, the password is hidden and the toggle still
 * sends `onVisibilityChange`), no `ref`. Those of `Input.ts` too.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ActionIconClasses, PasswordInputClasses } from "../core/classes.ts"
import { applyBox, createStyles, cx } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius } from "../core/units.ts"
import { inlineUnstyledButtonStyles } from "./InlineInput.ts"
import {
  bindField,
  deriveInputId,
  type InputBaseOptions,
  type InputBaseSelector,
  present,
  renderInputFrame,
  resolveInputWrapper,
  textFieldAttrs,
  useInputProps
} from "./Input.ts"

export type PasswordInputSelector = InputBaseSelector | "innerInput" | "visibilityToggle"

/** `visibilityToggleButtonProps`: the toggle `ActionIcon`'s props. */
export interface PasswordInputToggleProps {
  /** Default `"Toggle password visibility"`. */
  readonly "aria-label"?: string | undefined
  /** Default `"subtle"`. */
  readonly variant?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  /** Extra attributes on the button. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
}

export interface PasswordInputOptions<Msg> extends
  Omit<
    InputBaseOptions<Msg>,
    "component" | "children" | "type" | "classNames" | "styles" | "attributes" | "vars"
  >
{
  readonly classNames?: Partial<Record<PasswordInputSelector, string>> | undefined
  readonly styles?: Partial<Record<PasswordInputSelector, Html.Style>> | undefined
  readonly attributes?: Partial<Record<PasswordInputSelector, Readonly<Record<string, string | undefined>>>> | undefined
  readonly vars?: ((theme: MantineTheme, props: any) => Partial<Record<PasswordInputSelector, any>>) | undefined
  /** Whether the password shows as text. */
  readonly visible?: boolean | undefined
  /** Maps the visibility the toggle asks for to the caller's message. */
  readonly onVisibilityChange?: ((visible: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Replaces the eye icon; gets whether the password is revealed. */
  readonly visibilityToggleIcon?: ((reveal: boolean) => View.Input<Msg>) | undefined
  readonly visibilityToggleButtonProps?: PasswordInputToggleProps | undefined
  /** Puts the toggle in the tab order. Default `false`. */
  readonly visibilityToggleFocusable?: boolean | undefined
}

export const passwordInputVars = (_: MantineTheme, { size }: { readonly size?: unknown }) => ({
  root: {
    "--psi-icon-size": getSize(size, "psi-icon-size"),
    "--psi-button-size": getSize(size, "psi-button-size")
  }
})

const strokePath = <Msg>(h: Html.H<Msg>, d: string) =>
  h.path.attrs({
    fill: "none",
    stroke: "currentColor",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "stroke-width": "16",
    d
  })

/** Mantine's `PasswordToggleIcon`: an eye, struck through once revealed. */
export const PasswordToggleIcon = <Msg>(h: Html.H<Msg>, reveal: boolean) =>
  h.svg
    .attrs({ xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 256 256" })
    .style({ width: "var(--psi-icon-size)", height: "var(--psi-icon-size)" })
    .children(
      ...(reveal
        ? [
          h.path.attrs({ fill: "none", d: "M0 0h256v256H0z" }),
          strokePath(h, "M48 40l160 176M154.91 157.6a40 40 0 01-53.82-59.2M135.53 88.71a40 40 0 0132.3 35.53"),
          strokePath(
            h,
            "M208.61 169.1C230.41 149.58 240 128 240 128s-32-72-112-72a126 126 0 00-20.68 1.68M74 68.6C33.23 89.24 16 128 16 128s32 72 112 72a118.05 118.05 0 0054-12.6"
          )
        ]
        : [
          h.path.attrs({ fill: "none", d: "M0 0h256v256H0z" }),
          strokePath(h, "M128 56c-80 0-112 72-112 72s32 72 112 72 112-72 112-72-32-72-112-72z"),
          h.circle.attrs({
            cx: "128",
            cy: "128",
            r: "40",
            fill: "none",
            stroke: "currentColor",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "stroke-width": "16"
          })
        ])
    )

export const PasswordInput = <Msg>(h: Html.H<Msg>, options: PasswordInputOptions<Msg> = {}) => {
  const props = useInputProps(
    "PasswordInput",
    { visibilityToggleFocusable: false, size: "sm" } as Partial<PasswordInputOptions<Msg>>,
    options
  )
  const { theme, disabled } = props
  const visible = props.visible === true
  const getStyles = createStyles<PasswordInputSelector, typeof props>({
    name: "PasswordInput",
    classes: PasswordInputClasses,
    props,
    varsResolver: passwordInputVars
  })
  const id = deriveInputId(h, "PasswordInput", props)
  const root = getStyles("root")
  const wrapper = resolveInputWrapper(h, {
    ...props,
    id,
    labelProps: { ...props.labelProps, htmlFor: id }
  }, {
    staticSelector: "PasswordInput",
    idName: "PasswordInput",
    root: { className: root.className, style: root.style as Html.Style }
  })

  // The toggle: Mantine's subtle gray ActionIcon, drawn with ActionIcon's
  // classes and variables so it can take the field's key and mouse handlers.
  const toggleProps = props.visibilityToggleButtonProps
  const toggleVariant = toggleProps?.variant ?? "subtle"
  const toggleRadius = toggleProps?.radius ?? props.radius
  const colors = theme.variantColorResolver({ color: "gray", theme, variant: toggleVariant })
  const toggleClass = getStyles("visibilityToggle")
  const actionIcon = createStyles<"root" | "icon", { theme: MantineTheme; unstyled?: boolean | undefined }>({
    name: "ActionIcon",
    classes: ActionIconClasses,
    props: { theme, unstyled: props.unstyled },
    varsResolver: () => ({
      root: {
        "--ai-radius": toggleRadius === undefined ? undefined : getRadius(toggleRadius),
        "--ai-bg": colors.background,
        "--ai-hover": colors.hover,
        "--ai-hover-color": colors.hoverColor,
        "--ai-color": colors.color,
        "--ai-bd": colors.border
      }
    })
  })
  const aiRoot = actionIcon("root", { active: !disabled, className: cx(toggleClass.className, toggleProps?.className) })
  const buttonStyles = inlineUnstyledButtonStyles(theme, props.unstyled, {
    className: aiRoot.className,
    style: { ...toggleClass.style, ...aiRoot.style, ...toggleProps?.style } as Record<string, string>,
    attributes: toggleClass.attributes
  })
  const toggle = props.onVisibilityChange
  const toggleBase = applyBox(h.button, buttonStyles, {
    variant: toggleVariant,
    mod: { disabled },
    attrs: {
      type: "button",
      "aria-pressed": String(visible),
      tabindex: props.visibilityToggleFocusable ? "0" : "-1",
      "aria-label": toggleProps?.["aria-label"] ?? "Toggle password visibility",
      disabled: disabled ? "" : undefined,
      ...toggleProps?.attrs
    }
  })
  const toggleButton = toggle !== undefined && !disabled
    ? toggleBase
      .on("mousedown", () => toggle(!visible), { preventDefault: "always" })
      .on("keydown", ({ key }) => key === " " || key === "Enter" ? toggle(!visible) : undefined, {
        preventDefault: true
      })
    : toggleBase
  const icon = props.visibilityToggleIcon ? props.visibilityToggleIcon(visible) : PasswordToggleIcon(h, visible)
  const visibilityToggle = toggleButton.children(
    applyBox(h.span, actionIcon("icon"), { mod: { loading: undefined } }).children(icon)
  )

  const inner = applyBox(bindField(h.input, props), getStyles("innerInput"), {
    attrs: {
      required: props.required ? "" : undefined,
      "data-invalid": present(props.error) ? "true" : undefined,
      "data-with-left-section": present(props.leftSection) ? "true" : undefined,
      disabled: disabled ? "" : undefined,
      id,
      dir: props.dir,
      ...textFieldAttrs(props),
      "aria-describedby": wrapper.ctx.describedBy,
      autocomplete: props.autoComplete || "off",
      type: visible ? "text" : "password"
    }
  })

  const frame = renderInputFrame(h, h.div.children(inner), {
    ...props,
    vars: undefined,
    rightSection: props.rightSection ?? visibilityToggle,
    // Mantine passes `rightSectionPointerEvents || "all"` to Input, whose
    // variables read PasswordInput's own props: only the caller's shows.
    withAria: false,
    required: undefined
  }, {
    staticSelector: "PasswordInput",
    ctx: wrapper.ctx,
    inputClassName: cx(PasswordInputClasses.input, props.classNames?.input)
  })
  return wrapper.render(frame)
}
