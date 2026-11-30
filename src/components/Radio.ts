/**
 * Radio — Mantine `Radio`, `RadioGroup`, `RadioIndicator` and `RadioCard`
 * on Effect UI.
 *
 * Upstream: `@mantine/core/components/Radio`. Same DOM (a native
 * `<input type="radio">` inside `InlineInput`), classes, data attributes and
 * CSS variables; Mantine's CSS reads `:checked`, so the input stays native.
 *
 *   RadioGroup(h, {
 *     label: "Plan",
 *     value: model.plan,
 *     onChange: (plan) => Msg.PickedPlan({ plan }),
 *     children: (group) => [
 *       Radio(h, { label: "Free", ...group.item("free") }),
 *       Radio(h, { label: "Pro", ...group.item("pro") })
 *     ]
 *   })
 *
 * A radio alone takes `checked` and `onChange(checked)`; the browser only
 * sends `change` when a radio becomes checked.
 *
 * Declared divergences:
 * - Groups pass their state through `children: (group) => …` instead of
 *   React context (see `Checkbox.ts`). The group's `name` is `name`, else
 *   derived from its path as `h.id("mantine-RadioGroup", label)`.
 * - `RadioCard` doesn't move focus between cards with the arrow keys
 *   (Mantine queries the document for its siblings); each card is a button
 *   that sends the group's `onChange` on click. `RadioIndicator` takes
 *   `checked` from the caller instead of the card's context.
 * - `icon` is a function from `{ className, style }` to a view.
 * - No `rootRef` or `wrapperProps`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getAutoContrastValue, getContrastColor, getThemeColor, parseThemeColor } from "../core/color.ts"
import { RadioCardClasses, RadioClasses, RadioIndicatorClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { bindCheck, inlineInputId } from "./Checkbox.ts"
import {
  type InlineInputProps,
  type InlineInputSelector,
  type InputsGroupProps,
  renderInlineInput,
  renderInputsGroup,
  inlineUnstyledButtonStyles
} from "./InlineInput.ts"
import { deriveInputId, type InputWrapperSelector, present } from "./Input.ts"

export type RadioVariant = "filled" | "outline" | (string & {})
export type RadioSelector = InlineInputSelector | "inner" | "radio" | "icon"

export interface RadioIconProps {
  readonly className: string
  readonly style: Html.Style
}

/** Mantine's `RadioIcon`: the dot. */
const RadioIcon = <Msg>(h: Html.H<Msg>, { className, style }: RadioIconProps) => {
  let svg = h.svg.attrs({ xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 5 5", "aria-hidden": "true" })
  if (className) svg = svg.class(className)
  if (Object.keys(style).length > 0) svg = svg.style(style)
  return svg.children(h.circle.attrs({ cx: "2.5", cy: "2.5", r: "2.5", fill: "currentColor" }))
}

interface RadioColorProps {
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly iconColor?: string | undefined
  readonly variant?: RadioVariant | undefined
  readonly autoContrast?: boolean | undefined
}

const radioColorVars = (theme: MantineTheme, props: RadioColorProps) => {
  const parsed = parseThemeColor({ color: props.color || theme.primaryColor, theme })
  const outlineColor = parsed.isThemeColor && parsed.shade === undefined
    ? `var(--mantine-color-${parsed.color}-outline)`
    : parsed.color
  return {
    "--radio-size": getSize(props.size, "radio-size"),
    "--radio-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--radio-color": props.variant === "outline" ? outlineColor : getThemeColor(props.color, theme),
    "--radio-icon-color": props.iconColor
      ? getThemeColor(props.iconColor, theme)
      : getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined,
    "--radio-icon-size": getSize(props.size, "radio-icon-size")
  }
}

export const radioVars = (theme: MantineTheme, props: RadioColorProps) => ({ root: radioColorVars(theme, props) })

const drawIcon = <Msg>(
  h: Html.H<Msg>,
  icon: ((props: RadioIconProps) => View.Input<Msg>) | undefined,
  props: RadioIconProps
): View.Input<Msg> => icon ? icon(props) : RadioIcon(h, props)

// ---------------------------------------------------------------------------
// Radio
// ---------------------------------------------------------------------------

export interface RadioOptions<Msg>
  extends RadioColorProps, InlineInputProps<Msg>, BoxProps, StylesApiProps<RadioSelector>, ThemeProps
{
  readonly id?: string | undefined
  readonly name?: string | undefined
  readonly value?: string | undefined
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly icon?: ((props: RadioIconProps) => View.Input<Msg>) | undefined
  /** Maps the new checked state to the caller's message (a radio only reports becoming checked). */
  readonly onChange?: ((checked: boolean) => Msg | undefined) | undefined
  /** Set by `group.item`: the group's size, used when `size` isn't given. */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** Mantine's `Radio`. Returns the root. */
export const Radio = <Msg>(h: Html.H<Msg>, options: RadioOptions<Msg> = {}) => {
  const props = useProps("Radio", { labelPosition: "right" } as Partial<RadioOptions<Msg>>, options)
  const getStyles = createStyles<RadioSelector, typeof props>({
    name: "Radio",
    classes: RadioClasses,
    props,
    varsResolver: radioVars
  })
  const id = inlineInputId(h, "Radio", props)
  const icon = getStyles("icon")
  const radio = applyBox(
    bindCheck(h.input, props.checked, props.onChange, props.disabled === true),
    getStyles("radio", { focusable: true, variant: props.variant }),
    {
      mod: { error: present(props.error) },
      attrs: {
        value: props.value,
        name: props.name,
        disabled: props.disabled ? "" : undefined,
        id,
        type: "radio"
      }
    }
  )
  const inner = applyBox(h.div, getStyles("inner"), { mod: { "label-position": props.labelPosition } }).children(
    radio,
    drawIcon(h, props.icon, { className: icon.className, style: icon.style as Html.Style })
  )
  return renderInlineInput(h, [inner], {
    staticSelector: "Radio",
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
// RadioGroup
// ---------------------------------------------------------------------------

/** What a radio or card in a group takes from it. */
export interface RadioGroupItem<Msg> {
  readonly value: string
  readonly name: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => Msg | undefined
  readonly disabled?: boolean | undefined
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** A single-value group as its items see it: Mantine's `RadioGroupContext`. */
export interface RadioGroupState<Msg> {
  readonly value: string | null
  readonly name: string
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly disabled?: boolean | undefined
  /** The options of the radio at `value`: its name, whether it's checked, and the group's `onChange` with it. */
  readonly item: (value: string) => RadioGroupItem<Msg>
}

export interface RadioGroupOptions<Msg>
  extends InputsGroupProps<Msg>, BoxProps, StylesApiProps<InputWrapperSelector>, ThemeProps
{
  readonly value?: string | null | undefined
  /** Maps the picked value to the caller's message. */
  readonly onChange?: ((value: string) => Msg | undefined) | undefined
  /** The radios' `name`. Derived from the group's path when left out. */
  readonly name?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** The radios, given the group (`group.item(value)`). */
  readonly children?: ((group: RadioGroupState<Msg>) => View.Input<Msg>) | undefined
}

/** Mantine's `Radio.Group`: a `role="radiogroup"` with label, description and error. Returns the root. */
export const RadioGroup = <Msg>(h: Html.H<Msg>, options: RadioGroupOptions<Msg> = {}) => {
  const props = useProps("RadioGroup", null, options)
  const name = props.name ?? deriveInputId(h, "RadioGroup", { id: undefined, label: props.label })
  const value = props.value ?? null
  const onChange = props.onChange
  const group: RadioGroupState<Msg> = {
    value,
    name,
    size: props.size,
    disabled: props.disabled,
    item: (item) => ({
      value: item,
      name,
      checked: value === item,
      onChange: () => props.readOnly || onChange === undefined ? undefined : onChange(item),
      ...(props.disabled !== undefined ? { disabled: props.disabled } : {}),
      ...(props.size !== undefined ? { groupSize: props.size } : {})
    })
  }
  const { name: _, ...wrapperProps } = props
  return renderInputsGroup(h, wrapperProps, { staticSelector: "RadioGroup", role: "radiogroup" }, props.children?.(group))
}

// ---------------------------------------------------------------------------
// RadioIndicator
// ---------------------------------------------------------------------------

export type RadioIndicatorSelector = "indicator" | "icon"

export interface RadioIndicatorOptions<Msg>
  extends RadioColorProps, BoxProps, StylesApiProps<RadioIndicatorSelector>, ThemeProps
{
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly icon?: ((props: RadioIconProps) => View.Input<Msg>) | undefined
}

/** Mantine's `Radio.Indicator`: a radio's look without an input, for cards. Returns the root. */
export const RadioIndicator = <Msg>(h: Html.H<Msg>, options: RadioIndicatorOptions<Msg> = {}) => {
  const props = useProps("RadioIndicator", null, options)
  const getStyles = createStyles<RadioIndicatorSelector, typeof props>({
    name: "RadioIndicator",
    classes: RadioIndicatorClasses,
    props,
    rootSelector: "indicator",
    varsResolver: (theme, p) => ({ indicator: radioColorVars(theme, p) })
  })
  const icon = getStyles("icon")
  return applyBox(h.div, getStyles("indicator", { variant: props.variant }), {
    variant: props.variant,
    size: props.size,
    theme: props.theme,
    box: props,
    mod: [{ checked: props.checked === true, disabled: props.disabled }, props.mod]
  }).children(drawIcon(h, props.icon, { className: icon.className, style: icon.style as Html.Style }))
}

// ---------------------------------------------------------------------------
// RadioCard
// ---------------------------------------------------------------------------

export interface RadioCardOptions<Msg> extends BoxProps, StylesApiProps<"card">, ThemeProps {
  readonly checked?: boolean | undefined
  readonly value?: string | undefined
  readonly name?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** Default `true`. */
  readonly withBorder?: boolean | undefined
  readonly disabled?: boolean | undefined
  /** Sent on click (Mantine's group `onChange(value)` through `group.item`). */
  readonly onChange?: ((checked: boolean) => Msg | undefined) | undefined
  /** Ignored: lets `group.item(value)` spread in. */
  readonly groupSize?: unknown
}

/**
 * Mantine's `Radio.Card`: a `role="radio"` button. `.children(...)` lands in
 * it; put a `RadioIndicator` with the same `checked` inside.
 */
export const RadioCard = <Msg>(h: Html.H<Msg>, options: RadioCardOptions<Msg> = {}) => {
  const props = useProps("RadioCard", { withBorder: true } as Partial<RadioCardOptions<Msg>>, options)
  const getStyles = createStyles<"card", typeof props>({
    name: "RadioCard",
    classes: RadioCardClasses,
    props,
    rootSelector: "card",
    varsResolver: (_, p) => ({ card: { "--card-radius": getRadius(p.radius) } })
  })
  const checked = props.checked === true
  const root = applyBox(h.button, inlineUnstyledButtonStyles(props.theme, props.unstyled, getStyles("card")), {
    theme: props.theme,
    box: props,
    mod: [{ "with-border": props.withBorder, checked }, props.mod],
    attrs: { type: "button", role: "radio", "aria-checked": String(checked), name: props.name }
  }).disabled(props.disabled === true)
  const onChange = props.onChange
  return props.disabled || onChange === undefined ? root : root.on("click", () => onChange(true))
}
