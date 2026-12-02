/**
 * Checkbox — Mantine `Checkbox`, `CheckboxGroup`, `CheckboxIndicator`,
 * `CheckboxCard` and `CheckIcon` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Checkbox`. Same DOM (a native
 * `<input type="checkbox">` inside `InlineInput`), classes, data attributes,
 * ids, ARIA and CSS variables; Mantine's CSS reads `:checked`, so the input
 * stays native and controlled with `checked`.
 *
 *   Checkbox(h, { label: "Notify me", checked: model.notify, onChange: (notify) => Msg.ToggledNotify({ notify }) })
 *
 * Groups: Mantine's `CheckboxGroup` reaches its checkboxes through React
 * context. Here the group's `children` is a function of the group:
 * `group.item(value)` gives the options a checkbox (or card) in the group
 * takes (`value`, `checked`, `onChange`, `groupDisabled`, the group's size), and
 * the group's `onChange` gets the new list of values.
 *
 *   CheckboxGroup(h, {
 *     label: "Frameworks",
 *     value: model.picked,
 *     onChange: (picked) => Msg.PickedFrameworks({ picked }),
 *     children: (group) => [
 *       Checkbox(h, { label: "Effect UI", ...group.item("effect") }),
 *       Checkbox(h, { label: "React", ...group.item("react") })
 *     ]
 *   })
 *
 * `indeterminate` is what Mantine does after mount: when the option is
 * given, the `SyncIndeterminate` mount sets the input's `indeterminate`
 * property and `data-indeterminate` (so the server HTML has neither, as
 * Mantine's).
 *
 * Declared divergences:
 * - State ownership: the caller owns `checked` (and a group's `value`);
 *   `defaultChecked`/`defaultValue` and `ref`/`rootRef` aren't ported.
 * - Composition: groups pass their state through `children: (group) => …`
 *   instead of context; `CheckboxCard` takes `checked`/`indeterminate` from
 *   the caller (or `group.item`), and `CheckboxIndicator` takes them from the
 *   caller instead of the card's context. `icon` is a function from
 *   `{ indeterminate, className, style }` to a view, as Mantine's icon
 *   component.
 * - Mantine's bug: CheckboxCard leaks `radius` onto the `<button>`; the port
 *   only writes `--card-radius`.
 */
import { Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import {
  getAutoContrastValue,
  getContrastColor,
  getThemeColor,
  parseThemeColor
} from "../core/color.ts"
import { CheckboxCardClasses, CheckboxClasses, CheckboxIndicatorClasses, InlineInputClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type Mod,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getFontSize, getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import {
  type InlineInputLabelPosition,
  type InlineInputProps,
  type InlineInputSelector,
  type InputsGroupProps,
  inlineUnstyledButtonStyles
} from "./InlineInput.ts"
import { InputDescription, InputError, type InputWrapperSelector, present, resolveInputWrapper } from "./Input.ts"

export type CheckboxVariant = "filled" | "outline" | "light" | (string & {})
export type CheckboxSelector = InlineInputSelector | "inner" | "input" | "icon"

/** What Mantine's icon component gets. */
export interface CheckboxIconProps {
  readonly indeterminate: boolean
  readonly className: string
  readonly style: Html.Style
}

// ---------------------------------------------------------------------------
// Shared by the inline controls (Checkbox, Radio, Switch)
// ---------------------------------------------------------------------------

type StylesProps = StylesApiProps<any> & ThemeProps & BoxProps & { readonly theme: MantineTheme }

/**
 * Mantine 9's `InlineInput` around `control`: the root, the body, the label
 * wrapper with the label, the description (`<id>-description`) and the error
 * (`<id>-error`). `props` is the control's props (`__stylesApiProps`), `root`
 * its resolved root styles.
 */
export const renderInlineControl = <Msg>(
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
  const { props, size, id } = options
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
      ? applyBox(h.label, labelStyles, { attrs: { for: id, "data-disabled": disabled } }).children(options.label)
      : applyBox(h.span, labelStyles, { attrs: { "data-disabled": disabled } }).children(options.label))
  const description = getStyles("description")
  const error = getStyles("error")
  const labelWrapper = applyBox(h.div, getStyles("labelWrapper"), { attrs: { "data-disabled": disabled } }).children(
    label,
    present(options.description) &&
      InputDescription(h, {
        id: `${id}-description`,
        size,
        className: description.className,
        style: description.style as Html.Style
      }).children(options.description),
    present(options.error) && typeof options.error !== "boolean" &&
      InputError(h, { id: `${id}-error`, size, className: error.className, style: error.style as Html.Style })
        .children(options.error as View.Input<Msg>)
  )
  const body = options.bodyElement === "label"
    ? applyBox(h.label, getStyles("body"), { attrs: { for: id } }).children(...control, labelWrapper)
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

/** Mantine's `aria-describedby` of an inline control's input. */
export const inlineDescribedBy = (
  id: string,
  description: unknown,
  error: unknown,
  extra?: string | undefined
): string | undefined =>
  [
    present(description) ? `${id}-description` : undefined,
    present(error) && typeof error !== "boolean" ? `${id}-error` : undefined,
    extra
  ].filter(Boolean).join(" ") || undefined

/**
 * `Input.Wrapper` with `labelElement="div"` around Mantine's
 * `InputsGroupFieldset` (a `div` with `role`, labelled by the label and
 * described by the description and error), then `after` (a group's hidden
 * input).
 */
export const renderGroup = <Msg>(
  h: Html.H<Msg>,
  props: InputsGroupProps<Msg> & StylesProps & { readonly name?: string | undefined },
  options: { readonly staticSelector: string; readonly role: "group" | "radiogroup" },
  children: View.Input<Msg>,
  after?: View.Input<Msg>
) => {
  const wrapper = resolveInputWrapper(h, { ...props, labelElement: "div" }, {
    staticSelector: options.staticSelector,
    idName: options.staticSelector
  })
  const fieldset = h.div.attrs({
    role: options.role,
    "aria-labelledby": wrapper.ctx.labelId,
    "aria-describedby": wrapper.ctx.describedBy
  }).children(children)
  return wrapper.render(after === undefined ? fieldset : [fieldset, after] as unknown as View.Input<Msg>)
}

/** The id of an inline control: `id`, else one keyed by `name`, `value` or a string label. */
export const inlineInputId = <Msg>(
  h: Html.H<Msg>,
  component: string,
  options: { readonly id?: string | undefined; readonly name?: string | undefined; readonly value?: string | undefined; readonly label?: unknown }
): string =>
  options.id ??
    h.id(
      `mantine-${component}`,
      options.name !== undefined && options.value !== undefined
        ? `${options.name}:${options.value}`
        : options.name ?? options.value ?? (typeof options.label === "string" ? options.label : undefined)
    )

/**
 * Binds a native checkbox or radio: its controlled `checked` and its
 * `change` event. A read-only control cancels its click, so the box doesn't
 * toggle (Mantine's `onClick` for an uncontrolled read-only input; a
 * controlled one gets React's restore, which comes to the same).
 */
export const bindCheck = <Msg, F>(
  field: F,
  checked: boolean | undefined,
  onChange: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined,
  options: { readonly disabled?: boolean | undefined; readonly readOnly?: boolean | undefined }
): F => {
  let out: any = field
  if (checked !== undefined) out = out.checked(checked)
  if (options.readOnly) return out.on("click", () => undefined, { preventDefault: "always" })
  if (!options.disabled && onChange !== undefined) {
    out = out.on("change", (payload: { readonly checked: boolean }) => onChange(payload.checked))
  }
  return out
}

/** Mantine's `--*-color`, `--*-bg` and `--*-icon-color` of a checkbox or radio, by variant. */
export const inlineControlColors = (
  theme: MantineTheme,
  props: {
    readonly color?: string | undefined
    readonly iconColor?: string | undefined
    readonly variant?: string | undefined
    readonly autoContrast?: boolean | undefined
  }
) => {
  const { color, iconColor, variant, autoContrast } = props
  const parsed = parseThemeColor({ color: color || theme.primaryColor, theme })
  const outlineColor = parsed.isThemeColor && parsed.shade === undefined
    ? `var(--mantine-color-${parsed.color}-outline)`
    : parsed.color
  const lightColors = variant === "light"
    ? theme.variantColorResolver({ color: color || theme.primaryColor, theme, variant: "light", autoContrast })
    : undefined
  return {
    color: variant === "outline" ? outlineColor : lightColors ? lightColors.color : getThemeColor(color, theme),
    bg: lightColors?.background,
    iconColor: iconColor
      ? getThemeColor(iconColor, theme)
      : lightColors
      ? lightColors.color
      : getAutoContrastValue(autoContrast, theme)
      ? getContrastColor({ color, theme, autoContrast })
      : undefined
  }
}

/**
 * Mantine's effect that writes `indeterminate`: the input's property and
 * `data-indeterminate`, after mount and on each change.
 */
export const SyncIndeterminate = Mount.makeStream(
  "SyncIndeterminate",
  { args: { indeterminate: Schema.Boolean } },
  (node: HTMLInputElement, _args, changes) =>
    Stream.runForEach(changes, ({ indeterminate }) =>
      Effect.sync(() => {
        node.indeterminate = indeterminate
        if (indeterminate) node.setAttribute("data-indeterminate", "true")
        else node.removeAttribute("data-indeterminate")
      })).pipe(Stream.fromEffect, Stream.drain)
)

// ---------------------------------------------------------------------------
// CheckIcon
// ---------------------------------------------------------------------------

export interface CheckIconOptions {
  /** Width and height, in px or any CSS length. */
  readonly size?: number | string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  /** The SVG's `color` attribute (Swatches passes `white` or `black`). */
  readonly color?: string | undefined
}

/** Mantine's `disabled || ctx.isDisabled(value)` of a checkbox or switch in a group. */
export const withGroupDisabled = <P extends { readonly disabled?: boolean | undefined; readonly groupDisabled?: boolean | undefined }>(
  props: P
): P => props.groupDisabled && !props.disabled ? { ...props, disabled: true } : props

/** Mantine's `CheckIcon`: the check mark `svg`. */
export const CheckIcon = <Msg>(h: Html.H<Msg>, options: CheckIconOptions = {}) => {
  const style: Html.Style | undefined = options.size !== undefined
    ? { width: rem(options.size), height: rem(options.size), ...options.style }
    : options.style
  let svg = h.svg.attrs({ viewBox: "0 0 10 7", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" })
  if (style) svg = svg.style(style)
  if (options.className) svg = svg.class(options.className)
  if (options.color !== undefined) svg = svg.attr("color", options.color)
  return svg.children(
    h.path.attrs({
      d: "M4 4.586L1.707 2.293A1 1 0 1 0 .293 3.707l3 3a.997.997 0 0 0 1.414 0l5-5A1 1 0 1 0 8.293.293L4 4.586z",
      fill: "currentColor",
      "fill-rule": "evenodd",
      "clip-rule": "evenodd"
    })
  )
}

/** Mantine's `CheckboxIcon`: the check mark, or a bar when `indeterminate`. */
export const CheckboxIcon = <Msg>(h: Html.H<Msg>, { indeterminate, className, style }: CheckboxIconProps) => {
  if (!indeterminate) return CheckIcon(h, { className, style })
  let svg = h.svg.attrs({ xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 32 6", "aria-hidden": "true" })
  if (className) svg = svg.class(className)
  if (Object.keys(style).length > 0) svg = svg.style(style)
  return svg.children(h.rect.attrs({ width: "32", height: "6", fill: "currentColor", rx: "3" }))
}

const drawIcon = <Msg>(
  h: Html.H<Msg>,
  icon: ((props: CheckboxIconProps) => View.Input<Msg>) | undefined,
  props: CheckboxIconProps
): View.Input<Msg> => icon ? icon(props) : CheckboxIcon(h, props)

// ---------------------------------------------------------------------------
// Checkbox
// ---------------------------------------------------------------------------

interface CheckboxColorProps {
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly iconColor?: string | undefined
  readonly variant?: CheckboxVariant | undefined
  readonly autoContrast?: boolean | undefined
}

const checkboxColorVars = (theme: MantineTheme, props: CheckboxColorProps) => {
  const colors = inlineControlColors(theme, props)
  return {
    "--checkbox-size": getSize(props.size, "checkbox-size"),
    "--checkbox-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--checkbox-color": colors.color,
    "--checkbox-bg": colors.bg,
    "--checkbox-icon-color": colors.iconColor
  }
}

export const checkboxVars = (theme: MantineTheme, props: CheckboxColorProps) => ({
  root: checkboxColorVars(theme, props)
})

export interface CheckboxOptions<Msg>
  extends CheckboxColorProps, InlineInputProps<Msg>, BoxProps, StylesApiProps<CheckboxSelector>, ThemeProps
{
  readonly id?: string | undefined
  readonly name?: string | undefined
  /** The input's `value`, and the checkbox's key in a group. */
  readonly value?: string | undefined
  readonly checked?: boolean | undefined
  readonly indeterminate?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** Styles the input red while `error` is set. Default `true`. */
  readonly withErrorStyles?: boolean | undefined
  readonly inert?: boolean | undefined
  readonly "aria-describedby"?: string | undefined
  /** Attributes on the root (Mantine's `wrapperProps`). */
  readonly wrapperProps?: Readonly<Record<string, string | undefined>> | undefined
  readonly icon?: ((props: CheckboxIconProps) => View.Input<Msg>) | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Set by `group.item`: the group's size, used when `size` isn't given. */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
  /** Set by `group.item`: Mantine's `isDisabled` (the group is disabled, or `maxSelectedValues` is reached). */
  readonly groupDisabled?: boolean | undefined
}

const checkboxDefaults: Partial<CheckboxOptions<unknown>> = {
  labelPosition: "right",
  withErrorStyles: true,
  variant: "filled",
  radius: "sm"
}

/** Mantine's `Checkbox`. Returns the root. */
export const Checkbox = <Msg>(h: Html.H<Msg>, options: CheckboxOptions<Msg> = {}) => {
  const props = withGroupDisabled(useProps("Checkbox", checkboxDefaults as Partial<CheckboxOptions<Msg>>, options))
  const getStyles = createStyles<CheckboxSelector, typeof props>({
    name: "Checkbox",
    classes: CheckboxClasses,
    props,
    varsResolver: checkboxVars
  })
  const id = inlineInputId(h, "Checkbox", props)
  const indeterminate = props.indeterminate === true
  const iconStyles = getStyles("icon")
  const inert = props.inert ? "" : undefined
  const input = applyBox(
    props.indeterminate === undefined
      ? bindCheck(h.input, props.checked, props.onChange, props)
      : bindCheck(h.input, props.checked, props.onChange, props).onMount(SyncIndeterminate({ indeterminate })),
    getStyles("input", { focusable: true, variant: props.variant }),
    {
      mod: { error: present(props.error), "with-error-styles": props.withErrorStyles },
      attrs: {
        id,
        value: props.value,
        name: props.name,
        "aria-describedby": inlineDescribedBy(id, props.description, props.error, props["aria-describedby"]),
        disabled: props.disabled ? "" : undefined,
        inert,
        type: "checkbox",
        readonly: props.readOnly ? "" : undefined
      }
    }
  )
  const inner = applyBox(h.div, getStyles("inner"), { mod: { "data-label-position": props.labelPosition } })
    .children(
      input,
      drawIcon(h, props.icon, { indeterminate, className: iconStyles.className, style: iconStyles.style as Html.Style })
    )
  return renderInlineControl(h, [inner], {
    staticSelector: "Checkbox",
    props,
    root: getStyles("root"),
    id,
    size: props.size ?? props.groupSize,
    labelPosition: props.labelPosition,
    label: props.label,
    description: props.description,
    error: props.error,
    disabled: props.disabled,
    variant: props.variant,
    mod: props.mod,
    attrs: { "data-checked": props.checked ? "true" : undefined, inert, ...props.wrapperProps }
  })
}

// ---------------------------------------------------------------------------
// CheckboxGroup
// ---------------------------------------------------------------------------

/** What a checkbox, switch or card in a group takes from it. */
export interface GroupItem<Msg> {
  readonly value: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => NoInfer<Msg> | undefined
  /**
   * Mantine's `isDisabled(value)`: a checkbox or switch is disabled when its
   * own `disabled` or this is set. A card ignores it, as Mantine's card only
   * reads its own `disabled` (the group still refuses a change past
   * `maxSelectedValues`).
   */
  readonly groupDisabled?: boolean | undefined
  /** The group's size: sizes the label, as Mantine's group context does (the control keeps its own `size`). */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** A multi-value group as its items see it: Mantine's `CheckboxGroupContext`. */
export interface MultiGroup<Msg> {
  readonly value: ReadonlyArray<string>
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Mantine's `isDisabled`: the group is disabled, or the item would pass `maxSelectedValues`. */
  readonly isDisabled: (value: string) => boolean
  /** The options of the item at `value`: whether it's checked, and the group's `onChange` with it toggled. */
  readonly item: (value: string) => GroupItem<Msg>
}

export const multiGroup = <Msg>(options: {
  readonly value?: ReadonlyArray<string> | undefined
  readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  readonly maxSelectedValues?: number | undefined
}): MultiGroup<Msg> => {
  const value = options.value ?? []
  const { onChange, maxSelectedValues } = options
  const isDisabled = (item: string) => {
    if (options.disabled) return true
    if (!maxSelectedValues) return false
    return !value.includes(item) && value.length >= maxSelectedValues
  }
  return {
    value,
    size: options.size,
    isDisabled,
    item: (item) => {
      const selected = value.includes(item)
      return {
        value: item,
        checked: selected,
        onChange: () => {
          if (options.readOnly || onChange === undefined) return undefined
          if (!selected && maxSelectedValues && value.length >= maxSelectedValues) return undefined
          return onChange(selected ? value.filter((v) => v !== item) : [...value, item])
        },
        ...(isDisabled(item) ? { groupDisabled: true } : {}),
        ...(options.size !== undefined ? { groupSize: options.size } : {})
      }
    }
  }
}

export interface CheckboxGroupOptions<Msg>
  extends InputsGroupProps<Msg>, BoxProps, StylesApiProps<InputWrapperSelector>, ThemeProps
{
  readonly value?: ReadonlyArray<string> | undefined
  /** Maps the new list of checked values to the caller's message. */
  readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
  readonly readOnly?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** The hidden input's `name`. */
  readonly name?: string | undefined
  /** Joins the values in the hidden input. Default `,`. */
  readonly hiddenInputValuesSeparator?: string | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** Disables the unchecked items once this many are checked. */
  readonly maxSelectedValues?: number | undefined
  /** The checkboxes, given the group (`group.item(value)`). */
  readonly children?: ((group: MultiGroup<Msg>) => View.Input<Msg>) | undefined
}

/** Mantine's `CheckboxGroup` and `SwitchGroup`: the wrapper, the fieldset and the hidden input. */
export const renderMultiGroup = <Msg>(
  h: Html.H<Msg>,
  staticSelector: string,
  props: CheckboxGroupOptions<Msg> & { readonly theme: MantineTheme }
) => {
  const group = multiGroup<Msg>(props)
  const {
    name,
    hiddenInputValuesSeparator,
    hiddenInputProps,
    maxSelectedValues: _max,
    disabled: _disabled,
    readOnly: _readOnly,
    ...wrapperProps
  } = props
  const hidden = h.input.attrs({
    type: "hidden",
    name,
    value: group.value.join(hiddenInputValuesSeparator ?? ","),
    ...hiddenInputProps
  })
  return renderGroup(h, wrapperProps, { staticSelector, role: "group" }, props.children?.(group), hidden)
}

/** Mantine's `Checkbox.Group`. Returns the root. */
export const CheckboxGroup = <Msg>(h: Html.H<Msg>, options: CheckboxGroupOptions<Msg> = {}) =>
  renderMultiGroup(
    h,
    "CheckboxGroup",
    useProps("CheckboxGroup", { hiddenInputValuesSeparator: "," } as Partial<CheckboxGroupOptions<Msg>>, options)
  )

// ---------------------------------------------------------------------------
// CheckboxIndicator
// ---------------------------------------------------------------------------

export type CheckboxIndicatorSelector = "indicator" | "icon"

export interface CheckboxIndicatorOptions<Msg>
  extends CheckboxColorProps, BoxProps, StylesApiProps<CheckboxIndicatorSelector>, ThemeProps
{
  readonly checked?: boolean | undefined
  readonly indeterminate?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly icon?: ((props: CheckboxIconProps) => View.Input<Msg>) | undefined
}

/** Mantine's `Checkbox.Indicator`: a checkbox's look without an input, for cards. Returns the root. */
export const CheckboxIndicator = <Msg>(h: Html.H<Msg>, options: CheckboxIndicatorOptions<Msg> = {}) => {
  const props = useProps(
    "CheckboxIndicator",
    { variant: "filled", radius: "sm" } as Partial<CheckboxIndicatorOptions<Msg>>,
    options
  )
  const getStyles = createStyles<CheckboxIndicatorSelector, typeof props>({
    name: "CheckboxIndicator",
    classes: CheckboxIndicatorClasses,
    props,
    rootSelector: "indicator",
    varsResolver: (theme, p) => ({ indicator: checkboxColorVars(theme, p) })
  })
  const checked = props.checked === true || props.indeterminate === true
  const icon = getStyles("icon")
  return applyBox(h.div, getStyles("indicator", { variant: props.variant }), {
    variant: props.variant,
    size: props.size,
    theme: props.theme,
    box: props,
    mod: [{ checked, disabled: props.disabled }, props.mod]
  }).children(
    drawIcon(h, props.icon, {
      indeterminate: props.indeterminate === true,
      className: icon.className,
      style: icon.style as Html.Style
    })
  )
}

// ---------------------------------------------------------------------------
// CheckboxCard
// ---------------------------------------------------------------------------

export interface CheckboxCardOptions<Msg> extends BoxProps, StylesApiProps<"card">, ThemeProps {
  readonly checked?: boolean | undefined
  /** Shows `aria-checked="mixed"` and `data-indeterminate`. */
  readonly indeterminate?: boolean | undefined
  readonly value?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** Default `true`. */
  readonly withBorder?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Ignored: lets `group.item(value)` spread in. */
  readonly groupSize?: unknown
  /** Ignored, as Mantine's card ignores the group's `isDisabled`. */
  readonly groupDisabled?: unknown
}

/**
 * Mantine's `Checkbox.Card`: a `role="checkbox"` button. `.children(...)`
 * lands in it; put a `CheckboxIndicator` with the same `checked` inside.
 */
export const CheckboxCard = <Msg>(h: Html.H<Msg>, options: CheckboxCardOptions<Msg> = {}) => {
  const props = useProps("CheckboxCard", { withBorder: true } as Partial<CheckboxCardOptions<Msg>>, options)
  const getStyles = createStyles<"card", typeof props>({
    name: "CheckboxCard",
    classes: CheckboxCardClasses,
    props,
    rootSelector: "card",
    varsResolver: (_, p) => ({ card: { "--card-radius": getRadius(p.radius) } })
  })
  const checked = props.checked === true
  const root = applyBox(h.button, inlineUnstyledButtonStyles(props.theme, props.unstyled, getStyles("card")), {
    theme: props.theme,
    box: props,
    mod: [{ "with-border": props.withBorder, checked, indeterminate: props.indeterminate }, props.mod],
    attrs: {
      type: "button",
      role: "checkbox",
      "aria-checked": props.indeterminate ? "mixed" : String(checked)
    }
  }).disabled(props.disabled === true)
  const onChange = props.onChange
  return props.disabled || onChange === undefined ? root : root.on("click", () => onChange(!checked))
}
