/**
 * Input — Mantine `Input`, `InputWrapper`, `InputLabel`, `InputDescription`,
 * `InputError`, `InputPlaceholder` and `InputBase` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Input` and `components/InputBase`.
 * Same DOM (`wrapper > [section] input [section]` inside
 * `root > label description input error`), classes, data attributes, ids
 * and CSS variables, so Mantine's CSS styles it unchanged.
 *
 * Mantine passes the wrapper's ids and offsets to the `Input` inside it
 * through React context. Here `resolveInputWrapper` returns that context as
 * a value (`InputWrapperContext`) and the field is drawn with it
 * (`renderInputFrame`). Every text-like input of this package
 * (`TextInput`, `Textarea`, `PasswordInput`, `NativeSelect`, `NumberInput`,
 * `PinInput`) is built from these two.
 *
 * Values are controlled: `value` comes in as an option and `onChange` maps
 * what the user typed to the caller's message.
 *
 *   TextInput(h, { label: "Email", value: model.email, onChange: (email) => Msg.UpdatedEmail({ email }) })
 *
 * Ids: `id`, else `h.id("mantine-<Component>", name ?? label)` when the label
 * is a string. Two inputs in one component with neither an `id`, a `name` nor
 * a string label share an id, so give one of them.
 *
 * Declared divergences: `InputLabel` doesn't cancel the text selection of a
 * double click (Mantine's `onMouseDown`); `InputClearButton` and the clearable
 * section aren't ported (they render `CloseButton`, another family's port);
 * `inputContainer` gets the field as a view node; the polymorphic
 * `component` of `Input`/`InputBase` is limited to `input` and `textarea`
 * (`NativeSelect` covers `select`); Mantine's `vars` prop is ignored by the
 * wrapper parts of an input, as in Mantine, and by the field too.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { InputClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"

/** Whether a `ReactNode`-like slot renders something: Mantine's `!!node`. */
export const present = (node: unknown): boolean =>
  node !== undefined && node !== null && node !== false && node !== "" && node !== 0

export type InputSize = MantineSize | (string & {}) | number
export type InputVariant = "default" | "filled" | "unstyled" | (string & {})
export type InputSelector = "wrapper" | "input" | "section"
export type InputWrapperSelector = "root" | "label" | "required" | "description" | "error"
/** The selectors of every input built on `InputBase` (`TextInput`, `Textarea`…). */
export type InputBaseSelector = InputSelector | InputWrapperSelector
export type InputWrapperPart = "label" | "input" | "description" | "error"

/** `labelProps`, `descriptionProps`, `errorProps`: what reaches that element. */
export interface InputPartProps {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly id?: string | undefined
  readonly size?: InputSize | undefined
}

/** `leftSectionProps`, `rightSectionProps`. */
export interface InputSectionProps {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

/** Mantine's `InputWrapperContext`: what the wrapper tells the field inside it. */
export interface InputWrapperContext {
  readonly inputId: string
  readonly labelId: string
  readonly describedBy: string | undefined
  readonly offsetTop: boolean
  readonly offsetBottom: boolean
}

// ---------------------------------------------------------------------------
// Input (the field and its sections)
// ---------------------------------------------------------------------------

/** Mantine `Input`'s own props: the frame around the field. */
export interface InputFrameProps<Msg> {
  readonly size?: InputSize | undefined
  readonly radius?: MantineRadius | undefined
  readonly variant?: InputVariant | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  readonly leftSectionWidth?: number | string | undefined
  readonly rightSectionWidth?: number | string | undefined
  readonly leftSectionPointerEvents?: string | undefined
  readonly rightSectionPointerEvents?: string | undefined
  readonly leftSectionProps?: InputSectionProps | undefined
  readonly rightSectionProps?: InputSectionProps | undefined
  /** `true` styles the field as invalid; any other content also shows under it. */
  readonly error?: View.Input<Msg> | boolean | undefined
  readonly disabled?: boolean | undefined
  readonly required?: boolean | undefined
  /** `cursor: pointer` on the field. */
  readonly pointer?: boolean | undefined
  readonly multiline?: boolean | undefined
  /** Writes `required`, `disabled`, `aria-invalid`, `aria-describedby` and `id` on the field. Default `true`. */
  readonly withAria?: boolean | undefined
  /** Default `true`. */
  readonly withErrorStyles?: boolean | undefined
  /** The `size` attribute of the `<input>`. */
  readonly inputSize?: string | undefined
}

/** The controlled value of a text field and what the user does to it. */
export interface InputFieldOptions<Msg> {
  readonly value?: string | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly autoComplete?: string | undefined
  /** Maps the new value to the caller's message, sent on every edit. */
  readonly onChange?: ((value: string) => Msg | undefined) | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
}

export const inputVars = (
  props: InputFrameProps<unknown>,
  ctx: { readonly offsetTop?: boolean | undefined; readonly offsetBottom?: boolean | undefined } = {}
) => ({
  wrapper: {
    "--input-margin-top": ctx.offsetTop ? "calc(var(--mantine-spacing-xs) / 2)" : undefined,
    "--input-margin-bottom": ctx.offsetBottom ? "calc(var(--mantine-spacing-xs) / 2)" : undefined,
    "--input-height": getSize(props.size, "input-height"),
    "--input-fz": getFontSize(props.size),
    "--input-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--input-left-section-width": props.leftSectionWidth !== undefined ? rem(props.leftSectionWidth) : undefined,
    "--input-right-section-width": props.rightSectionWidth !== undefined ? rem(props.rightSectionWidth) : undefined,
    "--input-padding-y": props.multiline ? getSize(props.size, "input-padding-y") : undefined,
    "--input-left-section-pointer-events": props.leftSectionPointerEvents,
    "--input-right-section-pointer-events": props.rightSectionPointerEvents
  }
})

type AnyBuilder = {
  class(...tokens: ReadonlyArray<Html.ClassToken>): any
  style(style: Html.Style): any
  attrs(attributes: any): any
}

type FrameStylesProps<Msg> =
  & InputFrameProps<Msg>
  & StylesApiProps<any>
  & ThemeProps
  & BoxProps
  & { readonly id?: string | undefined; readonly theme: MantineTheme }

/**
 * Draws Mantine's `Input` around `field`: the wrapper `div`, the sections,
 * and the field's classes, `data-*` and ARIA attributes. The field keeps its
 * own value, events and attributes (`fieldAttrs`).
 *
 * `props` is what Mantine's `__stylesApiProps` is (the outer component's
 * props, for `classNames`, `styles` and the variables). `className` and
 * `style` land on the wrapper only when `box` is set (a bare `Input`).
 */
export const renderInputFrame = <Msg, F extends AnyBuilder>(
  h: Html.H<Msg>,
  field: F,
  props: FrameStylesProps<Msg>,
  options: {
    readonly staticSelector?: string | undefined
    readonly ctx?: InputWrapperContext | undefined
    /** A bare `Input`: root `className`, `style`, style props and `mod` go on the wrapper. */
    readonly box?: boolean | undefined
    readonly mod?: Mod | undefined
    /** Attributes on the field, written after the frame's (Mantine's `...rest`). */
    readonly fieldAttrs?: Readonly<Record<string, string | undefined>> | undefined
    /** Overrides `classNames.input` (PasswordInput adds its own class). */
    readonly inputClassName?: string | undefined
    /** Inline style on the field, as Mantine's `__vars` on it. */
    readonly fieldStyle?: Html.Style | undefined
  } = {}
) => {
  const ctx = options.ctx
  const withAria = props.withAria !== false
  const withErrorStyles = props.withErrorStyles !== false
  const variant = props.variant ?? "default"
  const size = props.size ?? "sm"
  // The variables read the outer props (Mantine's `__stylesApiProps`), without Input's defaults.
  const getStyles = createStyles<InputSelector, typeof props>({
    name: ["Input", options.staticSelector ?? ""],
    classes: InputClasses,
    props: {
      ...props,
      className: options.box ? props.className : undefined,
      style: options.box ? props.style : undefined,
      vars: options.box ? props.vars : undefined,
      classNames: options.inputClassName === undefined
        ? props.classNames
        : { ...props.classNames, input: options.inputClassName }
    },
    rootSelector: "wrapper",
    varsResolver: (_, p) => inputVars(p, ctx)
  })
  const error = present(props.error)
  const hasRight = present(props.rightSection)
  const hasLeft = present(props.leftSection)
  const aria: Record<string, string | undefined> = withAria
    ? {
      disabled: props.disabled ? "" : undefined,
      "aria-invalid": String(error),
      "aria-describedby": ctx?.describedBy,
      id: ctx?.inputId ?? props.id
    }
    : {}
  const input = applyBox(field, getStyles("input", { style: options.fieldStyle }), {
    variant,
    mod: { disabled: props.disabled, error: error && withErrorStyles },
    attrs: {
      ...aria,
      required: props.required ? "" : undefined,
      size: props.inputSize,
      ...options.fieldAttrs
    }
  })
  const section = (position: "left" | "right", content: View.Input<Msg>, sectionProps?: InputSectionProps) =>
    applyBox(
      h.div,
      getStyles("section", { className: sectionProps?.className, style: sectionProps?.style }),
      { attrs: { "data-position": position } }
    ).children(content)
  return applyBox(h.div, getStyles("wrapper"), {
    variant,
    size,
    theme: props.theme,
    box: options.box ? props : undefined,
    mod: [{
      error: error && withErrorStyles,
      pointer: props.pointer,
      disabled: props.disabled,
      multiline: props.multiline,
      "data-with-right-section": hasRight,
      "data-with-left-section": hasLeft
    }, options.mod]
  }).children(
    hasLeft && section("left", props.leftSection, props.leftSectionProps),
    input as unknown as View.Input<Msg>,
    hasRight && section("right", props.rightSection, props.rightSectionProps)
  )
}

/** The attributes of a text field Mantine passes through `...rest`. */
export const textFieldAttrs = (options: InputFieldOptions<unknown> & { readonly type?: string | undefined }) => ({
  type: options.type,
  placeholder: options.placeholder,
  name: options.name,
  readonly: options.readOnly ? "" : undefined,
  autocomplete: options.autoComplete
})

/**
 * Binds a field's controlled `value` and its `input` (or `change`, for a
 * `select`) event to the caller's messages. Left off while `disabled`.
 */
export const bindField = <Msg, F>(
  field: F,
  options: InputFieldOptions<Msg> & { readonly disabled?: boolean | undefined },
  event: "input" | "change" = "input"
): F => {
  let out: any = field
  if (options.value !== undefined) out = out.value(options.value)
  if (options.disabled) return out
  const onChange = options.onChange
  if (onChange !== undefined) out = out.on(event, (payload: { readonly value: string }) => onChange(payload.value))
  if (options.onFocus !== undefined) out = out.on("focus", options.onFocus)
  if (options.onBlur !== undefined) out = out.on("blur", options.onBlur)
  return out
}

export interface InputOptions<Msg>
  extends InputFrameProps<Msg>, InputFieldOptions<Msg>, BoxProps, StylesApiProps<InputSelector>, ThemeProps
{
  readonly id?: string | undefined
  readonly type?: string | undefined
  /** `textarea` renders a `<textarea>`, as Mantine's `component="textarea"`. */
  readonly component?: "input" | "textarea" | undefined
}

const inputDefaults: Partial<InputOptions<unknown>> = {
  variant: "default",
  leftSectionPointerEvents: "none",
  rightSectionPointerEvents: "none",
  withAria: true,
  withErrorStyles: true,
  size: "sm"
}

/**
 * Mantine's bare `Input`: the field and its sections, without label,
 * description or error. Returns the wrapper `div`.
 */
export const Input = <Msg>(h: Html.H<Msg>, options: InputOptions<Msg> = {}) => {
  const props = useProps("Input", inputDefaults as Partial<InputOptions<Msg>>, options)
  const field = props.component === "textarea" ? bindField(h.textarea, props) : bindField(h.input, props)
  return renderInputFrame(h, field as AnyBuilder, props, {
    box: true,
    mod: props.mod,
    fieldAttrs: textFieldAttrs({ ...props, type: props.component === "textarea" ? undefined : props.type })
  })
}

// ---------------------------------------------------------------------------
// InputWrapper and its parts
// ---------------------------------------------------------------------------

/** Mantine `InputWrapper`'s own props. */
export interface InputWrapperProps<Msg> {
  readonly label?: View.Input<Msg> | undefined
  readonly description?: View.Input<Msg> | undefined
  /** `true` marks the input invalid without a message. */
  readonly error?: View.Input<Msg> | boolean | undefined
  readonly required?: boolean | undefined
  /** Shows the asterisk regardless of `required`. */
  readonly withAsterisk?: boolean | undefined
  readonly labelElement?: "label" | "div" | undefined
  readonly labelProps?: InputPartProps | undefined
  readonly descriptionProps?: InputPartProps | undefined
  readonly errorProps?: InputPartProps | undefined
  readonly inputWrapperOrder?: ReadonlyArray<InputWrapperPart> | undefined
  /** Wraps the field, as Mantine's `inputContainer`. */
  readonly inputContainer?: ((input: View.Input<Msg>) => View.Input<Msg>) | undefined
  readonly id?: string | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
}

export const inputWrapperVars = (props: { readonly size?: InputSize | undefined }) => ({
  label: {
    "--input-label-size": getFontSize(props.size),
    "--input-asterisk-color": undefined
  },
  error: {
    "--input-error-size": props.size === undefined ? undefined : `calc(${getFontSize(props.size)} - ${rem(2)})`
  },
  description: {
    "--input-description-size": props.size === undefined ? undefined : `calc(${getFontSize(props.size)} - ${rem(2)})`
  }
})

const defaultOrder: ReadonlyArray<InputWrapperPart> = ["label", "description", "input", "error"]

/** Mantine's `getInputOffsets`. */
export const getInputOffsets = (
  order: ReadonlyArray<InputWrapperPart>,
  { hasDescription, hasError }: { readonly hasDescription: boolean; readonly hasError: boolean }
) => {
  const index = order.indexOf("input")
  const above = order.slice(0, index)
  const below = order.slice(index + 1)
  return {
    offsetTop: (hasDescription && above.includes("description")) || (hasError && above.includes("error")),
    offsetBottom: (hasDescription && below.includes("description")) || (hasError && below.includes("error"))
  }
}

/** The id a field derives: `id`, else one from the component's path keyed by `name` or a string label. */
export const deriveInputId = <Msg>(
  h: Html.H<Msg>,
  component: string,
  options: { readonly id?: string | undefined; readonly name?: string | undefined; readonly label?: unknown }
): string =>
  options.id ??
    h.id(`mantine-${component}`, options.name ?? (typeof options.label === "string" ? options.label : undefined))

type WrapperStylesProps<Msg> =
  & InputWrapperProps<Msg>
  & StylesApiProps<any>
  & ThemeProps
  & BoxProps
  & { readonly theme: MantineTheme; readonly name?: string | undefined }

/**
 * Mantine's `InputWrapper`, split in two: the ids and offsets the field needs
 * (`ctx`), and `render(field)`, which draws the root with the label,
 * description, field and error in `inputWrapperOrder`.
 *
 * `props` is the outer component's props: its `className`, `style`, style
 * props and `mod` land on the root. `root` replaces the root's resolved
 * class and style (PasswordInput resolves its own first).
 */
export const resolveInputWrapper = <Msg>(
  h: Html.H<Msg>,
  props: WrapperStylesProps<Msg>,
  options: {
    readonly staticSelector?: string | undefined
    /** The component name in derived ids. */
    readonly idName: string
    readonly root?: { readonly className?: string | undefined; readonly style?: Html.Style | undefined } | undefined
  }
) => {
  const getStyles = createStyles<InputWrapperSelector, typeof props>({
    name: ["InputWrapper", options.staticSelector ?? ""],
    classes: InputClasses,
    props: {
      ...props,
      vars: undefined,
      ...(options.root === undefined ? {} : { className: options.root.className, style: options.root.style })
    },
    varsResolver: (_, p) => inputWrapperVars(p)
  })
  const idBase = deriveInputId(h, options.idName, props)
  const required = typeof props.withAsterisk === "boolean" ? props.withAsterisk : props.required
  const errorId = props.errorProps?.id ?? `${idBase}-error`
  const descriptionId = props.descriptionProps?.id ?? `${idBase}-description`
  const labelId = props.labelProps?.id ?? `${idBase}-label`
  const hasError = present(props.error) && typeof props.error !== "boolean"
  const hasDescription = present(props.description)
  const describedBy = `${hasError ? errorId : ""} ${hasDescription ? descriptionId : ""}`.trim() || undefined
  const order = props.inputWrapperOrder ?? defaultOrder
  const ctx: InputWrapperContext = {
    inputId: idBase,
    labelId,
    describedBy,
    ...getInputOffsets(order, { hasDescription, hasError })
  }
  const shared = { size: props.size, variant: props.variant, getStyles }
  const render = (field: View.Input<Msg>) => {
    const parts = order.map((part) => {
      switch (part) {
        case "label":
          return present(props.label) &&
            renderLabel(h, {
              ...shared,
              labelElement: props.labelElement ?? "label",
              id: labelId,
              htmlFor: idBase,
              required,
              partProps: props.labelProps
            }).children(props.label)
        case "description":
          return hasDescription &&
            renderNote(h, "description", { ...shared, id: descriptionId, partProps: props.descriptionProps })
              .children(props.description)
        case "error":
          return hasError &&
            renderNote(h, "error", { ...shared, id: errorId, partProps: props.errorProps })
              .children(props.error as View.Input<Msg>)
        case "input":
          return props.inputContainer ? props.inputContainer(field) : field
      }
    })
    return applyBox(h.div, getStyles("root"), {
      variant: props.variant,
      size: props.size,
      theme: props.theme,
      box: props,
      mod: [{ error: present(props.error) }, props.mod]
    }).children(...parts)
  }
  return { ctx, getStyles, render }
}

const renderLabel = <Msg>(h: Html.H<Msg>, options: {
  readonly getStyles: GetStyles<InputWrapperSelector>
  readonly labelElement: "label" | "div"
  readonly size?: InputSize | undefined
  readonly variant?: string | undefined
  readonly id?: string | undefined
  readonly htmlFor?: string | undefined
  readonly required?: boolean | undefined
  readonly partProps?: InputPartProps | undefined
  readonly mod?: Mod | undefined
  readonly box?: BoxProps | undefined
  readonly theme?: MantineTheme | undefined
  readonly styles?: ResolvedStyles | undefined
}) => {
  const { getStyles, partProps } = options
  const styles = options.styles ??
    getStyles("label", { className: partProps?.className, style: partProps?.style as Html.Style })
  const asterisk = options.required === true &&
    applyBox(h.span, getStyles("required"), { attrs: { "aria-hidden": "true" } }).children(" *")
  const box = {
    variant: options.variant,
    size: options.size,
    theme: options.theme,
    box: options.box,
    mod: [{ required: options.required }, options.mod],
    attrs: { id: partProps?.id ?? options.id }
  }
  // Mantine puts the asterisk after `children`: `forward` adds it after the caller's.
  return options.labelElement === "div"
    ? applyBox(h.div, styles, box).forward((label) => label.children(asterisk))
    : applyBox(h.label, styles, { ...box, attrs: { for: options.htmlFor, ...box.attrs } })
      .forward((label) => label.children(asterisk))
}

const renderNote = <Msg>(h: Html.H<Msg>, selector: "description" | "error", options: {
  readonly getStyles: GetStyles<InputWrapperSelector>
  readonly size?: InputSize | undefined
  readonly variant?: string | undefined
  readonly id?: string | undefined
  readonly partProps?: InputPartProps | undefined
  readonly box?: BoxProps | undefined
  readonly theme?: MantineTheme | undefined
  readonly styles?: ResolvedStyles | undefined
}) => {
  const { partProps } = options
  const styles = options.styles ??
    options.getStyles(selector, { className: partProps?.className, style: partProps?.style as Html.Style })
  return applyBox(h.p, styles, {
    variant: options.variant,
    size: partProps?.size ?? options.size,
    theme: options.theme,
    box: options.box,
    attrs: { id: partProps?.id ?? options.id }
  })
}

export interface InputWrapperOptions<Msg>
  extends InputWrapperProps<Msg>, BoxProps, StylesApiProps<InputWrapperSelector>, ThemeProps
{
  /** Keys the derived id, as an input's `name` does. */
  readonly name?: string | undefined
  /** The field, placed at `"input"` in `inputWrapperOrder`. */
  readonly children?: View.Input<Msg> | undefined
}

/**
 * Mantine's `Input.Wrapper`: label, description and error around any
 * control, given as `children`. The control should take the wrapper's id
 * (`id`, or derived as `h.id("mantine-InputWrapper", name ?? label)`).
 */
export const InputWrapper = <Msg>(h: Html.H<Msg>, options: InputWrapperOptions<Msg> = {}) => {
  const props = useProps("InputWrapper", { labelElement: "label" } as Partial<InputWrapperOptions<Msg>>, options)
  return resolveInputWrapper(h, props, { idName: "InputWrapper" }).render(props.children)
}

interface StandalonePartOptions<Selector extends string> extends BoxProps, StylesApiProps<Selector>, ThemeProps {
  readonly size?: InputSize | undefined
  readonly variant?: string | undefined
  readonly id?: string | undefined
}

export interface InputLabelOptions extends StandalonePartOptions<"label" | "required"> {
  readonly required?: boolean | undefined
  readonly htmlFor?: string | undefined
  readonly labelElement?: "label" | "div" | undefined
}

/** Mantine's `Input.Label` on its own. `.children(...)` is the label; the asterisk follows. */
export const InputLabel = <Msg>(h: Html.H<Msg>, options: InputLabelOptions = {}) => {
  const props = useProps("InputLabel", { labelElement: "label" } as Partial<InputLabelOptions>, options)
  const getStyles = createStyles<InputWrapperSelector, typeof props>({
    name: "InputWrapper",
    classes: InputClasses,
    props,
    rootSelector: "label",
    varsResolver: (_, p) => ({ label: inputWrapperVars(p).label })
  })
  return renderLabel(h, {
    getStyles,
    labelElement: props.labelElement ?? "label",
    size: props.size,
    variant: props.variant,
    id: props.id,
    htmlFor: props.htmlFor,
    required: props.required,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}

export type InputDescriptionOptions = StandalonePartOptions<"description">
export type InputErrorOptions = StandalonePartOptions<"error">

const standaloneNote = <Msg>(h: Html.H<Msg>, selector: "description" | "error", options: StandalonePartOptions<any>) => {
  const props = useProps(selector === "error" ? "InputError" : "InputDescription", null, options)
  const getStyles = createStyles<InputWrapperSelector, typeof props>({
    name: "InputWrapper",
    classes: InputClasses,
    props,
    rootSelector: selector,
    varsResolver: (_, p) => ({ [selector]: inputWrapperVars(p)[selector] })
  })
  return applyBox(h.p, getStyles(selector), {
    variant: props.variant,
    size: props.size,
    theme: props.theme,
    box: props,
    mod: props.mod,
    attrs: { id: props.id }
  })
}

/** Mantine's `Input.Description` on its own, a `<p>`. */
export const InputDescription = <Msg>(h: Html.H<Msg>, options: InputDescriptionOptions = {}) =>
  standaloneNote(h, "description", options)

/** Mantine's `Input.Error` on its own, a `<p>`. */
export const InputError = <Msg>(h: Html.H<Msg>, options: InputErrorOptions = {}) =>
  standaloneNote(h, "error", options)

export interface InputPlaceholderOptions extends StandalonePartOptions<"placeholder"> {
  readonly error?: boolean | undefined
}

/** Mantine's `Input.Placeholder`: a `<span>` for button-like inputs. */
export const InputPlaceholder = <Msg>(h: Html.H<Msg>, options: InputPlaceholderOptions = {}) => {
  const props = useProps("InputPlaceholder", null, options)
  const getStyles = createStyles<"placeholder", typeof props>({
    name: "InputPlaceholder",
    classes: InputClasses,
    props,
    rootSelector: "placeholder"
  })
  return applyBox(h.span, getStyles("placeholder"), {
    variant: props.variant,
    theme: props.theme,
    box: props,
    mod: [{ error: props.error }, props.mod],
    attrs: { id: props.id }
  })
}

// ---------------------------------------------------------------------------
// InputBase
// ---------------------------------------------------------------------------

export interface InputBaseOptions<Msg>
  extends
    InputFrameProps<Msg>,
    InputWrapperProps<Msg>,
    InputFieldOptions<Msg>,
    BoxProps,
    StylesApiProps<InputBaseSelector>,
    ThemeProps
{
  readonly error?: View.Input<Msg> | boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly id?: string | undefined
  readonly type?: string | undefined
  readonly component?: "input" | "textarea" | undefined
}

/**
 * Mantine's `InputBase` core: `InputWrapper` around `Input`, with the field
 * given. `staticSelector` names the component in static classes and ids.
 */
export const renderInputBase = <Msg, F extends AnyBuilder>(
  h: Html.H<Msg>,
  field: F,
  props: InputBaseOptions<Msg> & { readonly theme: MantineTheme },
  options: {
    readonly staticSelector: string
    readonly mod?: Mod | undefined
    readonly fieldAttrs?: Readonly<Record<string, string | undefined>> | undefined
    readonly root?: { readonly className?: string | undefined; readonly style?: Html.Style | undefined } | undefined
    readonly frame?: Partial<InputFrameProps<Msg>> | undefined
    readonly inputClassName?: string | undefined
    readonly fieldStyle?: Html.Style | undefined
  }
) => {
  const wrapper = resolveInputWrapper(h, props, {
    staticSelector: options.staticSelector,
    idName: options.staticSelector,
    root: options.root
  })
  const frame = renderInputFrame(h, field, { ...props, ...options.frame }, {
    staticSelector: options.staticSelector,
    ctx: wrapper.ctx,
    mod: options.mod,
    fieldAttrs: options.fieldAttrs,
    inputClassName: options.inputClassName,
    fieldStyle: options.fieldStyle
  })
  return { ctx: wrapper.ctx, root: wrapper.render(frame) }
}

const inputBaseDefaults = { withAria: true, size: "sm" } as const

/** Mantine's `InputBase`: an `<input>` (or `<textarea>`) with label, description and error. Returns the root. */
export const InputBase = <Msg>(h: Html.H<Msg>, options: InputBaseOptions<Msg> = {}) => {
  const props = useProps("InputBase", inputBaseDefaults as Partial<InputBaseOptions<Msg>>, options)
  const textarea = props.component === "textarea"
  const field = textarea ? bindField(h.textarea, props) : bindField(h.input, props)
  return renderInputBase(h, field as AnyBuilder, props, {
    staticSelector: "InputBase",
    fieldAttrs: textFieldAttrs({ ...props, type: textarea ? undefined : props.type })
  }).root
}
