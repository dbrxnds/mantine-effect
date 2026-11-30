/**
 * Checkbox — Mantine `Checkbox`, `CheckboxGroup`, `CheckboxIndicator`,
 * `CheckboxCard` and `CheckIcon` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Checkbox`. Same DOM (a native
 * `<input type="checkbox">` inside `InlineInput`), classes, data attributes
 * and CSS variables; Mantine's CSS reads `:checked`, so the input stays
 * native and controlled with `checked`.
 *
 *   Checkbox(h, { label: "Notify me", checked: model.notify, onChange: (notify) => Msg.ToggledNotify({ notify }) })
 *
 * Groups: Mantine's `CheckboxGroup` reaches its checkboxes through React
 * context. There's no context here, so the group's `children` is a function
 * of the group: `group.item(value)` gives the options a checkbox (or card) in
 * the group takes (`value`, `checked`, `onChange`, `disabled`, `size`), and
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
 * Declared divergences:
 * - Groups pass their state through `children: (group) => …` instead of
 *   context; `CheckboxCard` and `CheckboxIndicator` take `checked` from the
 *   caller (or `group.item`) instead of the card's context.
 * - `indeterminate`: Mantine writes `data-indeterminate` and the DOM
 *   property in an effect after mount, so its server HTML has neither. The
 *   port writes `data-indeterminate="true"` in the markup and sets the
 *   `indeterminate` property (not rendered on the server).
 * - `icon` is a function from `{ indeterminate, className, style }` to a
 *   view, as Mantine's icon component.
 * - No `rootRef`, `wrapperProps` or `inert`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import {
  getAutoContrastValue,
  getContrastColor,
  getThemeColor,
  parseThemeColor
} from "../core/color.ts"
import { CheckboxCardClasses, CheckboxClasses, CheckboxIndicatorClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize, rem } from "../core/units.ts"
import {
  type InlineInputProps,
  type InlineInputSelector,
  type InputsGroupProps,
  renderInlineInput,
  renderInputsGroup,
  inlineUnstyledButtonStyles
} from "./InlineInput.ts"
import type { InputWrapperSelector } from "./Input.ts"

export type CheckboxVariant = "filled" | "outline" | (string & {})
export type CheckboxSelector = InlineInputSelector | "inner" | "input" | "icon"

/** What Mantine's icon component gets. */
export interface CheckboxIconProps {
  readonly indeterminate: boolean
  readonly className: string
  readonly style: Html.Style
}

// ---------------------------------------------------------------------------
// CheckIcon
// ---------------------------------------------------------------------------

export interface CheckIconOptions {
  /** Width and height, in px or any CSS length. */
  readonly size?: number | string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
}

/** Mantine's `CheckIcon`: the check mark `svg`. */
export const CheckIcon = <Msg>(h: Html.H<Msg>, options: CheckIconOptions = {}) => {
  const style: Html.Style | undefined = options.size !== undefined
    ? { width: rem(options.size), height: rem(options.size), ...options.style }
    : options.style
  let svg = h.svg.attrs({ viewBox: "0 0 10 7", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" })
  if (options.className) svg = svg.class(options.className)
  if (style) svg = svg.style(style)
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
const CheckboxIcon = <Msg>(h: Html.H<Msg>, { indeterminate, className, style }: CheckboxIconProps) => {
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
  const parsed = parseThemeColor({ color: props.color || theme.primaryColor, theme })
  const outlineColor = parsed.isThemeColor && parsed.shade === undefined
    ? `var(--mantine-color-${parsed.color}-outline)`
    : parsed.color
  return {
    "--checkbox-size": getSize(props.size, "checkbox-size"),
    "--checkbox-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--checkbox-color": props.variant === "outline" ? outlineColor : getThemeColor(props.color, theme),
    "--checkbox-icon-color": props.iconColor
      ? getThemeColor(props.iconColor, theme)
      : getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined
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
  readonly icon?: ((props: CheckboxIconProps) => View.Input<Msg>) | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => Msg | undefined) | undefined
  /** Set by `group.item`: the group's size, used when `size` isn't given. */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

const checkboxDefaults: Partial<CheckboxOptions<unknown>> = { labelPosition: "right", variant: "filled" }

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

/** Binds a native checkbox or radio: its controlled `checked` and its `change` event. */
export const bindCheck = <Msg, F>(
  field: F,
  checked: boolean | undefined,
  onChange: ((checked: boolean) => Msg | undefined) | undefined,
  inert: boolean
): F => {
  let out: any = field
  if (checked !== undefined) out = out.checked(checked)
  if (!inert && onChange !== undefined) {
    out = out.on("change", (payload: { readonly checked: boolean }) => onChange(payload.checked))
  }
  return out
}

/** Mantine's `Checkbox`. Returns the root. */
export const Checkbox = <Msg>(h: Html.H<Msg>, options: CheckboxOptions<Msg> = {}) => {
  const props = useProps("Checkbox", checkboxDefaults as Partial<CheckboxOptions<Msg>>, options)
  const getStyles = createStyles<CheckboxSelector, typeof props>({
    name: "Checkbox",
    classes: CheckboxClasses,
    props,
    varsResolver: checkboxVars
  })
  const id = inlineInputId(h, "Checkbox", props)
  const indeterminate = props.indeterminate === true
  const iconStyles = getStyles("icon")
  const input = applyBox(
    bindCheck(h.input, props.checked, props.onChange, props.disabled === true || props.readOnly === true)
      .prop("indeterminate", indeterminate),
    getStyles("input", { focusable: true, variant: props.variant }),
    {
      mod: { error: props.error !== undefined && props.error !== null && props.error !== false && props.error !== "" },
      attrs: {
        id,
        value: props.value,
        name: props.name,
        readonly: props.readOnly ? "" : undefined,
        disabled: props.disabled ? "" : undefined,
        "data-indeterminate": indeterminate ? "true" : undefined,
        type: "checkbox"
      }
    }
  )
  const inner = applyBox(h.div, getStyles("inner"), { mod: { "data-label-position": props.labelPosition } })
    .children(
      input,
      drawIcon(h, props.icon, {
        indeterminate,
        className: iconStyles.className,
        style: iconStyles.style as Html.Style
      })
    )
  return renderInlineInput(h, [inner], {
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
    attrs: { "data-checked": props.checked ? "true" : undefined }
  })
}

// ---------------------------------------------------------------------------
// CheckboxGroup
// ---------------------------------------------------------------------------

/** What a checkbox, switch or card in a group takes from it. */
export interface GroupItem<Msg> {
  readonly value: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => Msg | undefined
  readonly disabled?: boolean | undefined
  /** The group's size: sizes the label, as Mantine's group context does (the control keeps its own `size`). */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** A multi-value group as its items see it: Mantine's `CheckboxGroupContext`. */
export interface MultiGroup<Msg> {
  readonly value: ReadonlyArray<string>
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
  /** The options of the item at `value`: whether it's checked, and the group's `onChange` with it toggled. */
  readonly item: (value: string) => GroupItem<Msg>
}

export const multiGroup = <Msg>(options: {
  readonly value?: ReadonlyArray<string> | undefined
  readonly onChange?: ((value: ReadonlyArray<string>) => Msg | undefined) | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
}): MultiGroup<Msg> => {
  const value = options.value ?? []
  const onChange = options.onChange
  return {
    value,
    size: options.size,
    disabled: options.disabled,
    item: (item) => {
      const out: GroupItem<Msg> = {
        value: item,
        checked: value.includes(item),
        onChange: () =>
          options.readOnly || onChange === undefined
            ? undefined
            : onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item])
      }
      return {
        ...out,
        ...(options.disabled !== undefined ? { disabled: options.disabled } : {}),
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
  readonly onChange?: ((value: ReadonlyArray<string>) => Msg | undefined) | undefined
  readonly readOnly?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly name?: string | undefined
  /** The checkboxes, given the group (`group.item(value)`). */
  readonly children?: ((group: MultiGroup<Msg>) => View.Input<Msg>) | undefined
}

/** Mantine's `Checkbox.Group`. Returns the root. */
export const CheckboxGroup = <Msg>(h: Html.H<Msg>, options: CheckboxGroupOptions<Msg> = {}) => {
  const props = useProps("CheckboxGroup", null, options)
  const group = multiGroup<Msg>(props)
  return renderInputsGroup(h, props, { staticSelector: "CheckboxGroup", role: "group" }, props.children?.(group))
}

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
  const props = useProps("CheckboxIndicator", { variant: "filled" } as Partial<CheckboxIndicatorOptions<Msg>>, options)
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
  readonly value?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** Default `true`. */
  readonly withBorder?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => Msg | undefined) | undefined
  /** Ignored: lets `group.item(value)` spread in. */
  readonly groupSize?: unknown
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
    mod: [{ "with-border": props.withBorder, checked }, props.mod],
    attrs: { type: "button", role: "checkbox", "aria-checked": String(checked) }
  }).disabled(props.disabled === true)
  const onChange = props.onChange
  return props.disabled || onChange === undefined ? root : root.on("click", () => onChange(!checked))
}
