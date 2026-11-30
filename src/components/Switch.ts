/**
 * Switch — Mantine `Switch` and `SwitchGroup` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Switch`. Same DOM (a native
 * `<input type="checkbox" role="switch">` and its track inside
 * `InlineInput`, with a `<label>` body), classes, data attributes and CSS
 * variables; Mantine's CSS reads `:checked`, so the input stays native.
 *
 *   Switch(h, { label: "Dark mode", checked: model.dark, onChange: (dark) => Msg.ToggledDarkMode({ dark }) })
 *
 *   SwitchGroup(h, {
 *     label: "Notifications",
 *     value: model.channels,
 *     onChange: (channels) => Msg.PickedChannels({ channels }),
 *     children: (group) => [
 *       Switch(h, { label: "Email", ...group.item("email") }),
 *       Switch(h, { label: "SMS", ...group.item("sms") })
 *     ]
 *   })
 *
 * Declared divergences: groups pass their state through
 * `children: (group) => …` instead of React context (see `Checkbox.ts`);
 * Mantine's uncontrolled `defaultChecked` isn't offered (the caller owns
 * `checked`); no `rootRef`, `wrapperProps` or `inert`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { getThemeColor } from "../core/color.ts"
import { SwitchClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { bindCheck, inlineInputId, type MultiGroup, multiGroup } from "./Checkbox.ts"
import {
  type InlineInputProps,
  type InlineInputSelector,
  type InputsGroupProps,
  renderInlineInput,
  renderInputsGroup
} from "./InlineInput.ts"
import { type InputWrapperSelector, present } from "./Input.ts"

export type SwitchSelector = InlineInputSelector | "track" | "trackLabel" | "thumb" | "input"

export const switchVars = (
  theme: MantineTheme,
  props: {
    readonly radius?: MantineRadius | undefined
    readonly color?: string | undefined
    readonly size?: MantineSize | (string & {}) | number | undefined
  }
) => ({
  root: {
    "--switch-radius": props.radius === undefined ? undefined : getRadius(props.radius),
    "--switch-height": getSize(props.size, "switch-height"),
    "--switch-width": getSize(props.size, "switch-width"),
    "--switch-thumb-size": getSize(props.size, "switch-thumb-size"),
    "--switch-label-font-size": getSize(props.size, "switch-label-font-size"),
    "--switch-track-label-padding": getSize(props.size, "switch-track-label-padding"),
    "--switch-color": props.color ? getThemeColor(props.color, theme) : undefined
  }
})

export interface SwitchOptions<Msg> extends InlineInputProps<Msg>, BoxProps, StylesApiProps<SwitchSelector>, ThemeProps {
  readonly id?: string | undefined
  readonly name?: string | undefined
  readonly value?: string | undefined
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Theme color key or any CSS color of the checked track. */
  readonly color?: string | undefined
  readonly variant?: string | undefined
  /** Inside the track while checked. */
  readonly onLabel?: View.Input<Msg> | undefined
  /** Inside the track while unchecked. */
  readonly offLabel?: View.Input<Msg> | undefined
  /** Inside the thumb. */
  readonly thumbIcon?: View.Input<Msg> | undefined
  /** Default `true`. */
  readonly withThumbIndicator?: boolean | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => Msg | undefined) | undefined
  /** Set by `group.item`: the group's size, used when `size` isn't given. */
  readonly groupSize?: MantineSize | (string & {}) | number | undefined
}

/** Mantine's `Switch`. Returns the root. */
export const Switch = <Msg>(h: Html.H<Msg>, options: SwitchOptions<Msg> = {}) => {
  const props = useProps(
    "Switch",
    { labelPosition: "right", withThumbIndicator: true } as Partial<SwitchOptions<Msg>>,
    options
  )
  const getStyles = createStyles<SwitchSelector, typeof props>({
    name: "Switch",
    classes: SwitchClasses,
    props,
    varsResolver: switchVars
  })
  const id = inlineInputId(h, "Switch", props)
  const checked = props.checked === true
  const dataChecked = props.checked === undefined ? undefined : String(props.checked)
  const input = applyBox(bindCheck(h.input, props.checked, props.onChange, props.disabled === true), getStyles("input"), {
    attrs: {
      value: props.value,
      name: props.name,
      disabled: props.disabled ? "" : undefined,
      "data-checked": dataChecked,
      id,
      type: "checkbox",
      role: "switch"
    }
  })
  const error = typeof props.error === "string" ? props.error : present(props.error)
  const track = styled(h.span, getStyles, "track", {
    mod: {
      error,
      "label-position": props.labelPosition,
      "without-labels": !present(props.onLabel) && !present(props.offLabel)
    },
    attrs: { "aria-hidden": "true" }
  }).children(
    styled(h.span, getStyles, "thumb", {
      mod: { "reduce-motion": true, "with-thumb-indicator": props.withThumbIndicator && !present(props.thumbIcon) }
    }).children(props.thumbIcon),
    styled(h.span, getStyles, "trackLabel").children(checked ? props.onLabel : props.offLabel)
  )
  return renderInlineInput(h, [input, track], {
    staticSelector: "Switch",
    props,
    root: getStyles("root"),
    id,
    size: props.size ?? props.groupSize,
    labelPosition: props.labelPosition,
    label: props.label,
    description: props.description,
    error: props.error,
    disabled: props.disabled,
    bodyElement: "label",
    labelElement: "span",
    variant: props.variant,
    mod: props.mod,
    attrs: { "data-checked": dataChecked }
  })
}

export interface SwitchGroupOptions<Msg>
  extends InputsGroupProps<Msg>, BoxProps, StylesApiProps<InputWrapperSelector>, ThemeProps
{
  readonly value?: ReadonlyArray<string> | undefined
  /** Maps the new list of checked values to the caller's message. */
  readonly onChange?: ((value: ReadonlyArray<string>) => Msg | undefined) | undefined
  readonly readOnly?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly name?: string | undefined
  /** The switches, given the group (`group.item(value)`). */
  readonly children?: ((group: MultiGroup<Msg>) => View.Input<Msg>) | undefined
}

/** Mantine's `Switch.Group`. Returns the root. */
export const SwitchGroup = <Msg>(h: Html.H<Msg>, options: SwitchGroupOptions<Msg> = {}) => {
  const props = useProps("SwitchGroup", null, options)
  return renderInputsGroup(
    h,
    props,
    { staticSelector: "SwitchGroup", role: "group" },
    props.children?.(multiGroup<Msg>(props))
  )
}
