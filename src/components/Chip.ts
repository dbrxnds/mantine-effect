/**
 * Chip — Mantine `Chip` and `ChipGroup` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Chip`. Same DOM (`root > input + label`,
 * a native checkbox, or radio in a single-value group), classes, data
 * attributes and CSS variables; Mantine's CSS reads `:checked`, so the input
 * stays native.
 *
 * The returned builder is the label's text `span`: `.children(...)` lands
 * where Mantine puts `children`.
 *
 *   Chip(h, { checked: model.awesome, onChange: (awesome) => Msg.ToggledAwesome({ awesome }) }).children("Awesome")
 *
 *   ChipGroup(h, {
 *     value: model.size,
 *     onChange: (size) => Msg.PickedSize({ size }),
 *     children: (group) => [
 *       Chip(h, group.item("s")).children("Small"),
 *       Chip(h, group.item("l")).children("Large")
 *     ]
 *   })
 *
 * Declared divergences:
 * - State ownership: the caller owns `checked` (and a group's `value`);
 *   `defaultChecked`/`defaultValue`, `ref` and `rootRef` aren't ported.
 * - Composition: `ChipGroup` (which, as Mantine's, draws no element of its
 *   own) reaches its chips through `children: (group) => …` instead of
 *   React context: `group.item(value)` gives each chip its `value`,
 *   `checked`, `onChange` and input `type` (`multiple: true` takes and sends
 *   a list).
 * - Mantine's bug: Chip leaks `color` and `radius` onto the `<input>` as
 *   attributes; the port only writes their CSS variables.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ChipClasses } from "../core/classes.ts"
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
import { getFontSize, getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { bindCheck, CheckIcon, inlineInputId } from "./Checkbox.ts"

export type ChipVariant = "filled" | "outline" | "light" | (string & {})
export type ChipSelector = "root" | "checkIcon" | "label" | "input" | "iconWrapper"

export interface ChipVarsProps {
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  readonly variant?: ChipVariant | undefined
  /** Theme color key or any CSS color. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
}

export const chipVars = (theme: MantineTheme, { size, radius, variant, color, autoContrast }: ChipVarsProps) => {
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--chip-fz": getFontSize(size),
      "--chip-size": getSize(size, "chip-size"),
      "--chip-radius": radius === undefined ? undefined : getRadius(radius),
      "--chip-checked-padding": getSize(size, "chip-checked-padding"),
      "--chip-padding": getSize(size, "chip-padding"),
      "--chip-icon-size": getSize(size, "chip-icon-size"),
      "--chip-bg": color || variant ? colors.background : undefined,
      "--chip-hover": color || variant ? colors.hover : undefined,
      "--chip-color": color || variant ? colors.color : undefined,
      "--chip-bd": color || variant ? colors.border : undefined,
      "--chip-spacing": getSize(size, "chip-spacing")
    }
  }
}

export interface ChipOptions<Msg> extends ChipVarsProps, BoxProps, StylesApiProps<ChipSelector>, ThemeProps {
  readonly id?: string | undefined
  readonly name?: string | undefined
  readonly value?: string | undefined
  readonly checked?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly readOnly?: boolean | undefined
  /** Attributes on the root (Mantine's `wrapperProps`). */
  readonly wrapperProps?: Readonly<Record<string, string | undefined>> | undefined
  /** `checkbox` (default) or `radio`. */
  readonly type?: "checkbox" | "radio" | undefined
  /** Shown while checked; `null` or `false` shows nothing. Defaults to the check mark. */
  readonly icon?: View.Input<Msg> | undefined
  /** Maps the new checked state to the caller's message. */
  readonly onChange?: ((checked: boolean) => NoInfer<Msg> | undefined) | undefined
}

/** Mantine's `Chip`. Returns the label's text `span`. */
export const Chip = <Msg>(h: Html.H<Msg>, options: ChipOptions<Msg> = {}) => {
  const props = useProps("Chip", { type: "checkbox" } as Partial<ChipOptions<Msg>>, options)
  const getStyles = createStyles<ChipSelector, typeof props>({
    name: "Chip",
    classes: ChipClasses,
    props,
    varsResolver: chipVars
  })
  const id = inlineInputId(h, "Chip", props)
  const checked = props.checked === true
  const input = applyBox(bindCheck(h.input, props.checked, props.onChange, props), getStyles("input"), {
    attrs: {
      type: props.type,
      id,
      disabled: props.disabled ? "" : undefined,
      readonly: props.readOnly ? "" : undefined,
      value: props.value,
      name: props.name
    }
  })
  const checkIcon = getStyles("checkIcon")
  const showIcon = checked && props.icon !== null && props.icon !== false
  return h.span.forward((text) =>
    applyBox(h.div, getStyles("root"), {
      variant: props.variant,
      size: props.size,
      theme: props.theme,
      box: props,
      mod: props.mod,
      attrs: props.wrapperProps
    }).children(
      input,
      applyBox(h.label, getStyles("label", { variant: props.variant || "filled" }), {
        attrs: {
          for: id,
          "data-checked": checked ? "true" : undefined,
          "data-disabled": props.disabled ? "true" : undefined
        }
      }).children(
        showIcon &&
          styled(h.span, getStyles, "iconWrapper").children(
            props.icon === undefined
              ? CheckIcon(h, { className: checkIcon.className, style: checkIcon.style as Html.Style })
              : props.icon
          ),
        text
      )
    )
  )
}

/** What a chip in a group takes from it. */
export interface ChipGroupItem<Msg> {
  readonly value: string
  readonly checked: boolean
  readonly type: "checkbox" | "radio"
  readonly onChange: (checked: boolean) => NoInfer<Msg> | undefined
}

export interface ChipGroupState<Msg> {
  readonly multiple: boolean
  readonly isChipSelected: (value: string) => boolean
  /** The options of the chip at `value`. */
  readonly item: (value: string) => ChipGroupItem<Msg>
}

export type ChipGroupOptions<Msg> =
  | {
    readonly multiple?: false | undefined
    readonly value?: string | null | undefined
    /** Maps the picked value to the caller's message. */
    readonly onChange?: ((value: string) => NoInfer<Msg> | undefined) | undefined
    readonly children?: ((group: ChipGroupState<Msg>) => View.Input<Msg>) | undefined
  }
  | {
    readonly multiple: true
    readonly value?: ReadonlyArray<string> | undefined
    /** Maps the new list of picked values to the caller's message. */
    readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
    readonly children?: ((group: ChipGroupState<Msg>) => View.Input<Msg>) | undefined
  }

/** The group state `ChipGroup` hands its children. */
export const chipGroup = <Msg>(options: ChipGroupOptions<Msg>): ChipGroupState<Msg> => {
  if (options.multiple === true) {
    const value = options.value ?? []
    const onChange = options.onChange
    return {
      multiple: true,
      isChipSelected: (item) => value.includes(item),
      item: (item) => ({
        value: item,
        checked: value.includes(item),
        type: "checkbox",
        onChange: () =>
          onChange === undefined
            ? undefined
            : onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item])
      })
    }
  }
  const value = options.value ?? null
  const onChange = options.onChange
  return {
    multiple: false,
    isChipSelected: (item) => item === value,
    item: (item) => ({
      value: item,
      checked: item === value,
      type: "radio",
      onChange: () => onChange === undefined ? undefined : onChange(item)
    })
  }
}

/**
 * Mantine's `Chip.Group`: no element of its own; returns its children. Its
 * `h` is unused; it takes one so `createMantine` binds its theme (its
 * `defaultProps`) as for every view function.
 */
export const ChipGroup = <Msg>(h: Html.H<Msg>, options: ChipGroupOptions<Msg>): View.Input<Msg> => {
  void h
  const props = useProps("ChipGroup", null, options as ChipGroupOptions<Msg> & ThemeProps)
  return props.children?.(chipGroup(props)) ?? null
}
