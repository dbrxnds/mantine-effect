/**
 * PasswordInput — Mantine `PasswordInput` on Effect UI.
 *
 * Upstream: `@mantine/core/components/PasswordInput`. Same DOM
 * (`InputWrapper` root > `Input` wrapper > `div.input` > `input.innerInput`,
 * with the visibility toggle, a subtle gray `ActionIcon`, in the right
 * section), classes, ids, data attributes and CSS variables.
 *
 * Visibility is a controlled option: `visible` comes in and the toggle sends
 * `onVisibilityChange(!visible)`. Mantine offers exactly this controlled
 * pair, so the caller can hold the state and PORTING.md's "state the caller
 * can't hold" case (which calls for an `Html.component`) doesn't apply. A
 * component would also force every option into a Schema: no `View.Input`
 * label or sections, no `theme`, and a key per instance. So this is a view
 * function like `TextInput`, and a form keeps `visible` next to the value:
 *
 *   PasswordInput(h, {
 *     label: "Password",
 *     value: model.password,
 *     onChange: (password) => Msg.UpdatedPassword({ password }),
 *     visible: model.showPassword,
 *     onVisibilityChange: (visible) => Msg.ToggledPasswordVisibility({ visible })
 *   })
 *
 * The toggle reacts on `mousedown` (cancelled, so the field keeps focus) and
 * on Space, as Mantine's.
 *
 * Declared divergences: no uncontrolled `defaultVisible` (left out, the
 * password is hidden and the toggle still sends `onVisibilityChange`); the
 * toggle's `touchend` handler isn't ported (a tap also fires `mousedown`);
 * `visibilityToggleButtonProps` takes only `aria-label`/`variant`; the toggle
 * is drawn inline with `ActionIcon`'s classes rather than through another
 * family's `ActionIcon` port. Those of `Input.ts` too.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ActionIconClasses, PasswordInputClasses } from "../core/classes.ts"
import { applyBox, createStyles, cx, useProps } from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize } from "../core/units.ts"
import { inlineUnstyledButtonStyles } from "./InlineInput.ts"
import {
  bindField,
  deriveInputId,
  type InputBaseOptions,
  type InputBaseSelector,
  present,
  renderInputFrame,
  resolveInputWrapper,
  textFieldAttrs
} from "./Input.ts"

export type PasswordInputSelector = InputBaseSelector | "innerInput" | "visibilityToggle"

export interface PasswordInputOptions<Msg>
  extends Omit<InputBaseOptions<Msg>, "component" | "type" | "classNames" | "styles" | "attributes" | "vars">
{
  readonly classNames?: Partial<Record<PasswordInputSelector, string>> | undefined
  readonly styles?: Partial<Record<PasswordInputSelector, Html.Style>> | undefined
  readonly attributes?: Partial<Record<PasswordInputSelector, Readonly<Record<string, string | undefined>>>> | undefined
  readonly vars?: ((theme: MantineTheme, props: any) => Partial<Record<PasswordInputSelector, any>>) | undefined
  /** Whether the password shows as text. */
  readonly visible?: boolean | undefined
  /** Maps the visibility the toggle asks for to the caller's message. */
  readonly onVisibilityChange?: ((visible: boolean) => Msg | undefined) | undefined
  /** Replaces the eye icon; gets whether the password is revealed. */
  readonly visibilityToggleIcon?: ((reveal: boolean) => View.Input<Msg>) | undefined
  readonly visibilityToggleButtonProps?: {
    readonly "aria-label"?: string | undefined
    readonly variant?: string | undefined
  } | undefined
}

export const passwordInputVars = (_: MantineTheme, { size }: { readonly size?: unknown }) => ({
  root: {
    "--psi-icon-size": getSize(size, "psi-icon-size"),
    "--psi-button-size": getSize(size, "psi-button-size")
  }
})

const HIDDEN_PATH =
  "M7.5 11C4.80285 11 2.52952 9.62184 1.09622 7.50001C2.52952 5.37816 4.80285 4 7.5 4C10.1971 4 12.4705 5.37816 13.9038 7.50001C12.4705 9.62183 10.1971 11 7.5 11ZM7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C1.65639 10.2936 4.30786 12 7.5 12C10.6921 12 13.3436 10.2936 14.924 7.76501C15.0253 7.60288 15.0253 7.39715 14.924 7.23501C13.3436 4.70638 10.6921 3 7.5 3ZM7.5 9.5C8.60457 9.5 9.5 8.60457 9.5 7.5C9.5 6.39543 8.60457 5.5 7.5 5.5C6.39543 5.5 5.5 6.39543 5.5 7.5C5.5 8.60457 6.39543 9.5 7.5 9.5Z"
const REVEALED_PATH =
  "M13.3536 2.35355C13.5488 2.15829 13.5488 1.84171 13.3536 1.64645C13.1583 1.45118 12.8417 1.45118 12.6464 1.64645L10.6828 3.61012C9.70652 3.21671 8.63759 3 7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C0.902945 9.08812 2.02314 10.1861 3.36061 10.9323L1.64645 12.6464C1.45118 12.8417 1.45118 13.1583 1.64645 13.3536C1.84171 13.5488 2.15829 13.5488 2.35355 13.3536L4.31723 11.3899C5.29348 11.7833 6.36241 12 7.5 12C10.6921 12 13.3436 10.2936 14.924 7.76501C15.0253 7.60288 15.0253 7.39715 14.924 7.23501C14.0971 5.9119 12.9769 4.81391 11.6394 4.06771L13.3536 2.35355ZM9.90428 4.38861C9.15332 4.1361 8.34759 4 7.5 4C4.80285 4 2.52952 5.37816 1.09622 7.50001C1.87284 8.6497 2.89609 9.58106 4.09974 10.1931L9.90428 4.38861ZM5.09572 10.6114L10.9003 4.80685C12.1039 5.41894 13.1272 6.35031 13.9038 7.50001C12.4705 9.62183 10.1971 11 7.5 11C6.65241 11 5.84668 10.8639 5.09572 10.6114Z"

/** Mantine's `PasswordToggleIcon`: an eye, struck through once revealed. */
export const PasswordToggleIcon = <Msg>(h: Html.H<Msg>, reveal: boolean) =>
  h.svg
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .style({ width: "var(--psi-icon-size)", height: "var(--psi-icon-size)" })
    .children(
      h.path.attrs({
        d: reveal ? REVEALED_PATH : HIDDEN_PATH,
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

export const PasswordInput = <Msg>(h: Html.H<Msg>, options: PasswordInputOptions<Msg> = {}) => {
  const props = useProps("PasswordInput", null, options)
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
  const wrapper = resolveInputWrapper(h, { ...props, id }, {
    staticSelector: "PasswordInput",
    idName: "PasswordInput",
    root: { className: root.className, style: root.style as Html.Style }
  })

  // The toggle: Mantine's subtle gray ActionIcon.
  const toggleVariant = props.visibilityToggleButtonProps?.variant ?? "subtle"
  const colors = theme.variantColorResolver({ color: "gray", theme, variant: toggleVariant })
  const toggleClass = getStyles("visibilityToggle")
  const actionIcon = createStyles<"root" | "icon", { theme: MantineTheme; unstyled?: boolean | undefined }>({
    name: "ActionIcon",
    classes: ActionIconClasses,
    props: { theme, unstyled: props.unstyled },
    varsResolver: () => ({
      root: {
        "--ai-radius": props.radius === undefined ? undefined : getRadius(props.radius),
        "--ai-bg": colors.background,
        "--ai-hover": colors.hover,
        "--ai-hover-color": colors.hoverColor,
        "--ai-color": colors.color,
        "--ai-bd": colors.border
      }
    })
  })
  const aiRoot = actionIcon("root", { active: !disabled, className: toggleClass.className })
  const buttonStyles = inlineUnstyledButtonStyles(theme, props.unstyled, {
    className: aiRoot.className,
    style: { ...toggleClass.style, ...aiRoot.style },
    attributes: toggleClass.attributes
  })
  const toggle = props.onVisibilityChange
  const ariaLabel = props.visibilityToggleButtonProps?.["aria-label"]
  const toggleBase = applyBox(h.button, buttonStyles, {
    variant: toggleVariant,
    mod: { disabled },
    attrs: {
      type: "button",
      "aria-hidden": props.visibilityToggleButtonProps === undefined ? "true" : "false",
      "aria-label": ariaLabel,
      "aria-pressed": String(visible),
      tabindex: "-1",
      disabled: disabled ? "" : undefined
    }
  })
  const toggleButton = toggle !== undefined && !disabled
    ? toggleBase
      .on("mousedown", () => toggle(!visible), { preventDefault: "always" })
      .on("keydown", ({ key }) => key === " " ? toggle(!visible) : undefined, { preventDefault: true })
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
      ...textFieldAttrs(props),
      "aria-describedby": wrapper.ctx.describedBy,
      autocomplete: props.autoComplete || "off",
      type: visible ? "text" : "password"
    }
  })

  const frame = renderInputFrame(h, h.div.children(inner), {
    ...props,
    rightSection: props.rightSection ?? visibilityToggle,
    withAria: false,
    required: undefined
  }, {
    staticSelector: "PasswordInput",
    ctx: wrapper.ctx,
    inputClassName: cx(PasswordInputClasses.input, props.classNames?.input)
  })
  return wrapper.render(frame)
}
