/**
 * InlineInput — Mantine's internal `InlineInput` (`utils/InlineInput`) and the
 * pieces its controls share: the `role="group"` fieldset of a group, the
 * group wrapper, and `UnstyledButton`'s root for the cards.
 *
 * Upstream: `@mantine/core/utils/InlineInput`. Same DOM
 * (`root > body > [control] labelWrapper > label description error`),
 * classes and CSS variables. `Checkbox`, `Radio` and `Switch` draw their
 * control and hand it to `renderInlineInput`.
 *
 * Not a public Mantine component: exported for the ports in this package.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { InlineInputClasses, UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type Mod,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getSize } from "../core/units.ts"
import { InputDescription, InputError, type InputWrapperProps, present, resolveInputWrapper } from "./Input.ts"

export type InlineInputSelector = "root" | "body" | "labelWrapper" | "label" | "description" | "error"
export type InlineInputLabelPosition = "left" | "right"

/** The options every inline control (`Checkbox`, `Radio`, `Switch`) shares. */
export interface InlineInputProps<Msg> {
  readonly label?: View.Input<Msg> | undefined
  readonly description?: View.Input<Msg> | undefined
  /** `true` styles the control as invalid; any other content also shows under the label. */
  readonly error?: View.Input<Msg> | boolean | undefined
  readonly labelPosition?: InlineInputLabelPosition | undefined
}

type StylesProps = StylesApiProps<any> & ThemeProps & BoxProps & { readonly theme: MantineTheme }

/**
 * Draws Mantine's `InlineInput` around `control`. `props` is the control's
 * props (Mantine's `__stylesApiProps`), `root` its resolved root styles.
 */
export const renderInlineInput = <Msg>(
  h: Html.H<Msg>,
  control: ReadonlyArray<View.Input<Msg>>,
  options: {
    readonly staticSelector: string
    readonly props: StylesProps
    readonly root: ResolvedStyles
    readonly id: string
    readonly size?: string | number | undefined
    readonly labelPosition?: InlineInputLabelPosition | undefined
    readonly label?: View.Input<Msg> | undefined
    readonly description?: View.Input<Msg> | undefined
    readonly error?: View.Input<Msg> | boolean | undefined
    readonly disabled?: boolean | undefined
    readonly bodyElement?: "div" | "label" | undefined
    readonly labelElement?: "label" | "span" | undefined
    readonly variant?: string | undefined
    readonly mod?: Mod | undefined
    readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  }
) => {
  const { props, size } = options
  const getStyles = createStyles<InlineInputSelector, StylesProps>({
    name: options.staticSelector,
    classes: InlineInputClasses,
    props: { ...props, className: options.root.className, style: options.root.style as Html.Style, vars: undefined }
  })
  const labelElement = options.labelElement ?? "label"
  const disabled = options.disabled ? "true" : undefined
  const labelStyles = getStyles("label")
  const label = present(options.label) &&
    (labelElement === "label"
      ? applyBox(h.label, labelStyles, { attrs: { for: options.id, "data-disabled": disabled } })
        .children(options.label)
      : applyBox(h.span, labelStyles, { attrs: { "data-disabled": disabled } }).children(options.label))
  const description = getStyles("description")
  const error = getStyles("error")
  const labelWrapper = applyBox(h.div, getStyles("labelWrapper"), { attrs: { "data-disabled": disabled } }).children(
    label,
    present(options.description) &&
      InputDescription(h, { size, className: description.className, style: description.style as Html.Style })
        .children(options.description),
    present(options.error) && typeof options.error !== "boolean" &&
      InputError(h, { size, className: error.className, style: error.style as Html.Style })
        .children(options.error as View.Input<Msg>)
  )
  const body = options.bodyElement === "label"
    ? applyBox(h.label, getStyles("body"), { attrs: { for: options.id } }).children(...control, labelWrapper)
    : applyBox(h.div, getStyles("body")).children(...control, labelWrapper)
  return applyBox(
    h.div,
    getStyles("root", { style: { "--label-fz": getFontSize(size), "--label-lh": getSize(size, "label-lh") } }),
    {
      variant: options.variant,
      size,
      theme: props.theme,
      box: props,
      mod: [{ "label-position": options.labelPosition ?? "left" }, options.mod],
      attrs: options.attrs
    }
  ).children(body)
}

/** What a group wrapper (`CheckboxGroup`, `RadioGroup`, `SwitchGroup`) takes. */
export interface InputsGroupProps<Msg> extends Omit<InputWrapperProps<Msg>, "labelElement" | "inputContainer"> {}

/**
 * `Input.Wrapper` with `labelElement="div"` around Mantine's
 * `InputsGroupFieldset`: a `div` with `role`, labelled by the label and
 * described by the description and error.
 */
export const renderInputsGroup = <Msg>(
  h: Html.H<Msg>,
  props: InputsGroupProps<Msg> & StylesProps & { readonly name?: string | undefined },
  options: { readonly staticSelector: string; readonly role: "group" | "radiogroup" },
  children: View.Input<Msg>
) => {
  const wrapper = resolveInputWrapper(h, { ...props, labelElement: "div" }, {
    staticSelector: options.staticSelector,
    idName: options.staticSelector
  })
  return wrapper.render(
    h.div.attrs({
      role: options.role,
      "aria-labelledby": wrapper.ctx.labelId,
      "aria-describedby": wrapper.ctx.describedBy
    }).children(children)
  )
}

/** `UnstyledButton`'s root around a component's resolved styles (CheckboxCard, RadioCard). */
export const inlineUnstyledButtonStyles = (
  theme: MantineTheme,
  unstyled: boolean | undefined,
  styles: ResolvedStyles
): ResolvedStyles => {
  const button = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, unstyled, className: styles.className, style: styles.style as Html.Style }
  })("root", { focusable: true })
  return { ...button, attributes: styles.attributes }
}
